"use client";

import { useCallback, useMemo, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Settings2 } from "lucide-react";
import type { Descendant } from "slate";

import { StoryboardBoard } from "@/components/app/project/storyboard/StoryboardBoard";
import { SceneScriptSheet } from "@/components/app/project/storyboard/SceneScriptSheet";
import {
  ShotEditSheet,
  type ShotFormValues,
} from "@/components/app/project/storyboard/ShotEditSheet";
import { StoryboardShotTable } from "@/components/app/project/storyboard/StoryboardShotTable";
import { useSceneBoardData } from "@/components/app/project/scenes/use-scene-board-data";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { ProjectSegmentedControl } from "@/components/app/project/ProjectSegmentedControl";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { isLocale, type Locale } from "@/i18n/config";
import type { LoroShot } from "@/lib/laper-loro";
import { localePath } from "@/lib/paths";
import { projectScriptPath } from "@/lib/project-routes";
import { extractSceneScriptNodes } from "@/lib/scene-script-text";
import { sceneStoryboardColumnTitle } from "@/lib/scene-board-labels";
import { replaceSceneSelectedInUrl } from "@/lib/scene-selected-url";

type StoryboardViewMode = "board" | "table";

function sceneNodeIndex(nodes: Descendant[] | null, sceneId: string) {
  if (!nodes) return 0;
  const idx = nodes.findIndex(
    (n) =>
      "type" in n &&
      n.type === "scene_heading" &&
      (n as { sceneId?: string }).sceneId === sceneId,
  );
  return idx >= 0 ? idx : 0;
}

/** Production storyboard dimension — horizontal board columns per scene. */
export function StoryboardDimensionView() {
  const params = useParams();
  const router = useRouter();
  const projectId = String(params.id ?? "");
  const localeParam = String(params.locale ?? "en");
  const locale: Locale = isLocale(localeParam) ? localeParam : "en";
  const { dict } = useDictionary();
  const sb = dict.app.project.storyboard;
  const board = sb.board;
  const studio = sb.studio;
  const modals = dict.app.modals;
  const sketchPadLabels = dict.common.ui.sketchPad;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<StoryboardViewMode>("board");
  const [editingShotId, setEditingShotId] = useState<string | null>(null);
  const [addingSceneId, setAddingSceneId] = useState<string | null>(null);
  /** Bumps on in-memory storyboard writes so the board updates before persist(). */
  const [boardRevision, setBoardRevision] = useState(0);
  const [sceneScriptSceneId, setSceneScriptSceneId] = useState<string | null>(
    null,
  );

  const touchBoard = useCallback(() => {
    setBoardRevision((revision) => revision + 1);
  }, []);

  const {
    projectDoc,
    episodeId,
    selectedSceneId,
    selectedShotId,
    selectScene,
    selectShot,
    persist,
    plateValue,
    docRevision,
    scriptFormat,
  } = useProjectScript();

  const { scenes, items } = useSceneBoardData({
    projectDoc,
    episodeId,
    plateValue,
    docRevision,
    timeLabels: dict.app.project.scenes.timeOfDay,
  });

  const shots = useMemo(() => {
    if (!projectDoc) return [];
    void docRevision;
    void boardRevision;
    return projectDoc.listShots(episodeId);
  }, [projectDoc, episodeId, docRevision, boardRevision]);

  const shotsBySceneId = useMemo(() => {
    const map = new Map<string, LoroShot[]>();
    for (const shot of shots) {
      const list = map.get(shot.sceneId) ?? [];
      list.push(shot);
      map.set(shot.sceneId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return map;
  }, [shots]);

  const itemBySceneId = useMemo(() => {
    const map = new Map<string, (typeof items)[number]>();
    for (const item of items) map.set(item.scene.id, item);
    return map;
  }, [items]);

  const renumberSceneShots = useCallback(
    (sceneId: string, sceneIndex: number, ordered: LoroShot[]) => {
      if (!projectDoc) return;
      ordered.forEach((entry, index) => {
        const scenePart = String(sceneIndex + 1).padStart(2, "0");
        const shotPart = String(index + 1).padStart(2, "0");
        projectDoc.upsertShot(episodeId, {
          ...entry,
          order: index,
          shotNumber: `${scenePart}-${shotPart}`,
        });
      });
    },
    [projectDoc, episodeId],
  );

  const tableSections = useMemo(() => {
    return items.map((item) => ({
      item,
      shots: shotsBySceneId.get(item.scene.id) ?? [],
    }));
  }, [items, shotsBySceneId]);

  const editingContext = useMemo(() => {
    if (!editingShotId) return null;
    const shot = shots.find((entry) => entry.id === editingShotId);
    if (!shot) return null;
    const item = itemBySceneId.get(shot.sceneId);
    if (!item) return null;
    const sceneShots = shotsBySceneId.get(shot.sceneId) ?? [];
    const shotIndex = sceneShots.findIndex((entry) => entry.id === editingShotId);
    return {
      shot,
      item,
      shotIndex: shotIndex >= 0 ? shotIndex : 0,
    };
  }, [editingShotId, shots, itemBySceneId, shotsBySceneId]);

  const editingSceneShots = useMemo(() => {
    if (!editingContext) return [];
    return shotsBySceneId.get(editingContext.shot.sceneId) ?? [];
  }, [editingContext, shotsBySceneId]);

  const editingNavIndex = useMemo(() => {
    if (!editingShotId) return -1;
    return editingSceneShots.findIndex((s) => s.id === editingShotId);
  }, [editingShotId, editingSceneShots]);

  const sceneScriptContext = useMemo(() => {
    if (!sceneScriptSceneId) return null;
    const item = itemBySceneId.get(sceneScriptSceneId);
    if (!item) return null;
    return {
      item,
      title: sceneStoryboardColumnTitle(item.scene, item.index),
      nodes: extractSceneScriptNodes(plateValue, sceneScriptSceneId),
    };
  }, [sceneScriptSceneId, itemBySceneId, plateValue]);

  const syncSceneUrl = useCallback(
    (sceneId: string) => {
      replaceSceneSelectedInUrl(pathname, searchParams, sceneId);
    },
    [pathname, searchParams],
  );

  const handleSelectScene = useCallback(
    (sceneId: string, nodeIndex: number) => {
      selectScene(nodeIndex, sceneId);
      syncSceneUrl(sceneId);
      const sceneShots = shotsBySceneId.get(sceneId) ?? [];
      if (sceneShots.length > 0) {
        const stillSelected = sceneShots.some((s) => s.id === selectedShotId);
        if (!stillSelected) selectShot(sceneShots[0].id);
      }
    },
    [selectScene, syncSceneUrl, shotsBySceneId, selectedShotId, selectShot],
  );

  const handleOpenShot = useCallback(
    (sceneId: string, shotId: string) => {
      const idx = sceneNodeIndex(plateValue, sceneId);
      selectScene(idx, sceneId);
      selectShot(shotId);
      syncSceneUrl(sceneId);
      setEditingShotId(shotId);
    },
    [plateValue, selectScene, selectShot, syncSceneUrl],
  );

  const addShotForScene = useCallback(
    async (sceneId: string) => {
      if (!projectDoc || addingSceneId) return;
      const item = itemBySceneId.get(sceneId);
      if (!item) return;

      setAddingSceneId(sceneId);
      try {
        const newShot = projectDoc.addShot(episodeId, { sceneId });
        const sceneShots = projectDoc
          .listShots(episodeId)
          .filter((entry) => entry.sceneId === sceneId)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        renumberSceneShots(sceneId, item.index, sceneShots);
        touchBoard();
        handleOpenShot(sceneId, newShot.id);
        await persist();
      } catch {
        /* no scene */
      } finally {
        setAddingSceneId(null);
      }
    },
    [
      projectDoc,
      episodeId,
      addingSceneId,
      itemBySceneId,
      renumberSceneShots,
      touchBoard,
      handleOpenShot,
      persist,
    ],
  );

  const handleViewSceneScript = useCallback(
    (sceneId: string) => {
      const idx = sceneNodeIndex(plateValue, sceneId);
      selectScene(idx, sceneId);
      syncSceneUrl(sceneId);
      setSceneScriptSceneId(sceneId);
    },
    [plateValue, selectScene, syncSceneUrl],
  );

  const handleOpenInScript = useCallback(() => {
    if (!sceneScriptSceneId) return;
    const idx = sceneNodeIndex(plateValue, sceneScriptSceneId);
    selectScene(idx, sceneScriptSceneId);
    setSceneScriptSceneId(null);
    router.push(
      localePath(locale, projectScriptPath(projectId, episodeId)),
    );
  }, [
    sceneScriptSceneId,
    plateValue,
    selectScene,
    router,
    locale,
    projectId,
    episodeId,
  ]);

  const handlePatchShot = useCallback(
    async (values: Partial<ShotFormValues>) => {
      if (!projectDoc || !editingContext) return;
      const { shot } = editingContext;
      const duration = values.duration
        ? Number.parseFloat(values.duration)
        : shot.duration;
      projectDoc.upsertShot(episodeId, {
        ...shot,
        ...(values.size !== undefined ? { size: values.size || undefined } : {}),
        ...(values.angle !== undefined ? { angle: values.angle || undefined } : {}),
        ...(values.movement !== undefined
          ? { movement: values.movement || undefined }
          : {}),
        ...(values.lens !== undefined ? { lens: values.lens || undefined } : {}),
        ...(values.duration !== undefined
          ? {
              duration: Number.isFinite(duration) ? duration : undefined,
            }
          : {}),
        ...(values.description !== undefined
          ? { description: values.description || undefined }
          : {}),
        ...(values.storyboardImage !== undefined
          ? { storyboardImage: values.storyboardImage || undefined }
          : {}),
        ...(values.sketchPathsJson !== undefined
          ? { sketchPathsJson: values.sketchPathsJson || undefined }
          : {}),
      });
      await persist();
    },
    [projectDoc, episodeId, editingContext, persist],
  );

  const insertShotRelative = useCallback(
    async (before: boolean) => {
      if (!projectDoc || !editingContext) return;
      const { shot, item } = editingContext;
      const sceneId = shot.sceneId;
      const sceneShots = [...(shotsBySceneId.get(sceneId) ?? [])].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0),
      );
      const idx = sceneShots.findIndex((entry) => entry.id === shot.id);
      if (idx < 0) return;
      const insertAt = before ? idx : idx + 1;

      const newShot = projectDoc.addShot(episodeId, { sceneId });
      const withoutNew = sceneShots.filter((entry) => entry.id !== newShot.id);
      const reordered = [...withoutNew];
      reordered.splice(insertAt, 0, newShot);
      renumberSceneShots(sceneId, item.index, reordered);
      touchBoard();
      await persist();
      handleOpenShot(sceneId, newShot.id);
    },
    [
      projectDoc,
      editingContext,
      shotsBySceneId,
      episodeId,
      renumberSceneShots,
      touchBoard,
      persist,
      handleOpenShot,
    ],
  );

  const viewOptions = [
    { value: "board" as const, label: board.viewBoard },
    { value: "table" as const, label: board.viewTable },
  ];

  if (!projectDoc) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar
        title={
          <span className="inline-flex items-center gap-2">
            {dict.app.project.dimensions.storyboard}
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
              {shots.length}
            </span>
          </span>
        }
        center={
          <ProjectSegmentedControl
            value={viewMode}
            options={viewOptions}
            onChange={setViewMode}
            ariaLabel={board.viewModeLabel}
          />
        }
        actions={
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={board.displayOptions}
          >
            <Settings2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            {board.displayOptions}
          </button>
        }
      />

      {scenes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <p className="text-sm text-muted-foreground">{sb.needScenes}</p>
        </div>
      ) : viewMode === "board" ? (
        <StoryboardBoard
          items={items}
          shotsBySceneId={shotsBySceneId}
          selectedSceneId={selectedSceneId}
          selectedShotId={selectedShotId}
          addingSceneId={addingSceneId}
          labels={{
            autoStoryboard: board.autoStoryboard,
            addShot: sb.add,
            viewSceneScript: board.viewSceneScript,
          }}
          onSelectScene={handleSelectScene}
          onSelectShot={handleOpenShot}
          onAddShot={(sceneId) => void addShotForScene(sceneId)}
          onViewSceneScript={handleViewSceneScript}
          onAutoStoryboard={() => {
            /* production auto-storyboard — not wired locally yet */
          }}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      ) : (
        <StoryboardShotTable
          sections={tableSections}
          selectedShotId={selectedShotId}
          columns={{
            thumbnail: board.colSummary,
            shotNumber: board.colShotId,
            size: sb.size,
            angle: sb.angle,
            movement: sb.movement,
            lens: sb.lens,
            duration: sb.duration,
            description: sb.description,
            display: board.displayOptions,
          }}
          labels={{
            emptyScene: sb.empty,
            durationUnit: board.durationUnit,
            expandScene: board.expandScene,
            collapseScene: board.collapseScene,
          }}
          shotSizeLabels={sb.shotSize}
          shotAngleLabels={sb.shotAngle}
          shotMovementLabels={sb.shotMovement}
          onSelectShot={handleOpenShot}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      )}

      {sceneScriptContext ? (
        <SceneScriptSheet
          sceneTitle={sceneScriptContext.title}
          scriptNodes={sceneScriptContext.nodes}
          scriptFormat={scriptFormat}
          labels={{
            title: board.sceneScriptTitle,
            description: board.sceneScriptDescription,
            close: modals.close,
            empty: board.sceneScriptEmpty,
            openInScript: board.openInScript,
          }}
          onClose={() => setSceneScriptSceneId(null)}
          onOpenInScript={handleOpenInScript}
        />
      ) : null}

      {editingContext ? (
        <ShotEditSheet
          shot={editingContext.shot}
          sceneIndex={editingContext.item.index}
          shotIndex={editingContext.shotIndex}
          sceneSlug={sceneStoryboardColumnTitle(
            editingContext.item.scene,
            editingContext.item.index,
          )}
          sceneShots={editingSceneShots}
          labels={{
            close: modals.close,
            untitledScene: studio.untitledScene,
            prevShot: studio.prevShot,
            nextShot: studio.nextShot,
            sketchBoard: studio.sketchBoard,
            technical: studio.technical,
            generateStoryboard: studio.generateStoryboard,
            scriptSnippet: studio.scriptSnippet,
            shotParams: studio.shotParams,
            insertBefore: studio.insertBefore,
            insertAfter: studio.insertAfter,
            promptPlaceholder: studio.promptPlaceholder,
            size: sb.size,
            angle: sb.angle,
            movement: sb.movement,
            lens: sb.lens,
            shotSize: sb.shotSize,
            shotAngle: sb.shotAngle,
            shotMovement: sb.shotMovement,
            sketchPad: sketchPadLabels,
          }}
          onClose={() => setEditingShotId(null)}
          onPatch={handlePatchShot}
          onPrev={() => {
            const prev = editingSceneShots[editingNavIndex - 1];
            if (prev) handleOpenShot(prev.sceneId, prev.id);
          }}
          onNext={() => {
            const next = editingSceneShots[editingNavIndex + 1];
            if (next) handleOpenShot(next.sceneId, next.id);
          }}
          onInsertBefore={() => void insertShotRelative(true)}
          onInsertAfter={() => void insertShotRelative(false)}
          onOpenScript={() =>
            setSceneScriptSceneId(editingContext.shot.sceneId)
          }
          onSelectShotIndex={(index) => {
            const target = editingSceneShots[index];
            if (target) handleOpenShot(target.sceneId, target.id);
          }}
          onGenerateStoryboard={() => {
            /* production AI generate — not wired locally yet */
          }}
        />
      ) : null}
    </div>
  );
}
