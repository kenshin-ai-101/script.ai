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
import { extractSceneScriptText } from "@/lib/scene-script-text";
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
  const modals = dict.app.modals;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<StoryboardViewMode>("board");
  const [editingShotId, setEditingShotId] = useState<string | null>(null);
  const [sceneScriptSceneId, setSceneScriptSceneId] = useState<string | null>(
    null,
  );

  const {
    projectDoc,
    episodeId,
    selectedSceneId,
    selectedShotId,
    selectScene,
    selectShot,
    deleteShot,
    persist,
    plateValue,
  } = useProjectScript();

  const { scenes, items } = useSceneBoardData({
    projectDoc,
    episodeId,
    plateValue,
    timeLabels: dict.app.project.scenes.timeOfDay,
  });

  const shots = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listShots(episodeId);
  }, [projectDoc, episodeId, plateValue]);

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

  const tableRows = useMemo(() => {
    const rows: {
      shot: LoroShot;
      item: (typeof items)[number];
      shotIndex: number;
    }[] = [];
    for (const item of items) {
      const sceneShots = shotsBySceneId.get(item.scene.id) ?? [];
      sceneShots.forEach((shot, shotIndex) => {
        rows.push({ shot, item, shotIndex });
      });
    }
    return rows;
  }, [items, shotsBySceneId]);

  const editingContext = useMemo(() => {
    if (!editingShotId) return null;
    for (const row of tableRows) {
      if (row.shot.id === editingShotId) return row;
    }
    return null;
  }, [editingShotId, tableRows]);

  const sceneScriptContext = useMemo(() => {
    if (!sceneScriptSceneId) return null;
    const item = itemBySceneId.get(sceneScriptSceneId);
    if (!item) return null;
    return {
      item,
      title: sceneStoryboardColumnTitle(item.scene, item.index),
      text: extractSceneScriptText(plateValue, sceneScriptSceneId),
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
      if (!projectDoc) return;
      try {
        const shot = projectDoc.addShot(episodeId, { sceneId });
        handleOpenShot(sceneId, shot.id);
        await persist();
      } catch {
        /* no scene */
      }
    },
    [projectDoc, episodeId, persist, handleOpenShot],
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

  const handleSaveShot = useCallback(
    async (values: ShotFormValues) => {
      if (!projectDoc || !editingContext) return;
      const { shot } = editingContext;
      const duration = values.duration
        ? Number.parseFloat(values.duration)
        : undefined;
      projectDoc.upsertShot(episodeId, {
        ...shot,
        size: values.size || undefined,
        angle: values.angle || undefined,
        movement: values.movement || undefined,
        lens: values.lens || undefined,
        duration: Number.isFinite(duration) ? duration : undefined,
        description: values.description || undefined,
        storyboardImage: values.storyboardImage || undefined,
      });
      await persist();
      setEditingShotId(null);
    },
    [projectDoc, episodeId, editingContext, persist],
  );

  const handleDeleteShot = useCallback(async () => {
    if (!editingShotId) return;
    await deleteShot(editingShotId);
    setEditingShotId(null);
  }, [editingShotId, deleteShot]);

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
          rows={tableRows}
          selectedShotId={selectedShotId}
          columns={{
            shotId: board.colShotId,
            scene: board.colScene,
            summary: board.colSummary,
            size: sb.size,
            movement: sb.movement,
            duration: sb.duration,
          }}
          shotSizeLabels={sb.shotSize}
          shotMovementLabels={sb.shotMovement}
          onSelectShot={handleOpenShot}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      )}

      {sceneScriptContext ? (
        <SceneScriptSheet
          sceneTitle={sceneScriptContext.title}
          scriptText={sceneScriptContext.text}
          labels={{
            title: board.sceneScriptTitle,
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
          labels={{
            title: board.shotSettingsTitle,
            close: modals.close,
            shotNumber: sb.shotNumber,
            size: sb.size,
            angle: sb.angle,
            movement: sb.movement,
            lens: sb.lens,
            duration: sb.duration,
            description: sb.description,
            imageUrl: sb.imageUrl,
            save: board.saveShot,
            delete: sb.delete,
            shotSize: sb.shotSize,
            shotMovement: sb.shotMovement,
          }}
          onClose={() => setEditingShotId(null)}
          onSave={handleSaveShot}
          onDelete={() => void handleDeleteShot()}
        />
      ) : null}
    </div>
  );
}
