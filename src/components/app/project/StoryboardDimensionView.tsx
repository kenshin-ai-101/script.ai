"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Settings2 } from "lucide-react";
import type { Descendant } from "slate";

import { StoryboardBoard } from "@/components/app/project/storyboard/StoryboardBoard";
import { StoryboardShotTable } from "@/components/app/project/storyboard/StoryboardShotTable";
import { useSceneBoardData } from "@/components/app/project/scenes/use-scene-board-data";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { ProjectSegmentedControl } from "@/components/app/project/ProjectSegmentedControl";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { replaceSceneSelectedInUrl } from "@/lib/scene-selected-url";
import type { LoroShot } from "@/lib/laper-loro";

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
  const { dict } = useDictionary();
  const sb = dict.app.project.storyboard;
  const board = sb.board;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<StoryboardViewMode>("board");

  const {
    projectDoc,
    episodeId,
    selectedSceneId,
    selectedShotId,
    selectScene,
    selectShot,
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

  const handleSelectShot = useCallback(
    (sceneId: string, shotId: string) => {
      const idx = sceneNodeIndex(plateValue, sceneId);
      selectScene(idx, sceneId);
      selectShot(shotId);
      syncSceneUrl(sceneId);
    },
    [plateValue, selectScene, selectShot, syncSceneUrl],
  );

  const addShotForScene = useCallback(
    async (sceneId: string) => {
      if (!projectDoc) return;
      try {
        const shot = projectDoc.addShot(episodeId, { sceneId });
        handleSelectShot(sceneId, shot.id);
        await persist();
      } catch {
        /* no scene */
      }
    },
    [projectDoc, episodeId, persist, handleSelectShot],
  );

  const duplicateShotsForScene = useCallback(
    async (sceneId: string) => {
      if (!projectDoc) return;
      const sceneShots = shotsBySceneId.get(sceneId) ?? [];
      if (sceneShots.length === 0) return;
      for (const shot of sceneShots) {
        projectDoc.addShot(episodeId, {
          sceneId,
          shotNumber: shot.shotNumber
            ? `${shot.shotNumber}-copy`
            : undefined,
          size: shot.size,
          angle: shot.angle,
          movement: shot.movement,
          lens: shot.lens,
          duration: shot.duration,
          description: shot.description,
          storyboardImage: shot.storyboardImage,
        });
      }
      await persist();
    },
    [projectDoc, episodeId, persist, shotsBySceneId],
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
          labels={{
            autoStoryboard: board.autoStoryboard,
            addShot: sb.add,
            duplicateShots: board.duplicateShots,
          }}
          onSelectScene={handleSelectScene}
          onSelectShot={handleSelectShot}
          onAddShot={(sceneId) => void addShotForScene(sceneId)}
          onDuplicateShots={(sceneId) => void duplicateShotsForScene(sceneId)}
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
          onSelectShot={handleSelectShot}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      )}
    </div>
  );
}
