"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlignHorizontalSpaceAround,
  Clapperboard,
  Table2,
} from "lucide-react";
import type { Descendant } from "slate";

import { SceneBoardCanvas } from "@/components/app/project/scenes/SceneBoardCanvas";
import { SceneEditSheet } from "@/components/app/project/scenes/SceneEditSheet";
import { SceneTableView } from "@/components/app/project/scenes/SceneTableView";
import { useSceneBoardData } from "@/components/app/project/scenes/use-scene-board-data";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { autoLayoutScenePositions } from "@/lib/scene-board-layout";
import type { LoroScene } from "@/lib/laper-loro";

type ScenesViewMode = "cards" | "table";

function SceneViewModeTabs({
  value,
  onChange,
  labels,
}: {
  value: ScenesViewMode;
  onChange: (value: ScenesViewMode) => void;
  labels: { cards: string; table: string; aria: string };
}) {
  const options = [
    { value: "cards" as const, label: labels.cards, icon: Clapperboard },
    { value: "table" as const, label: labels.table, icon: Table2 },
  ];

  return (
    <div
      className="inline-flex h-8 items-center rounded-lg border border-[#dfe6e2] bg-[#f3f6f4] p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      role="tablist"
      aria-label={labels.aria}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={[
              "inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium transition-colors",
              selected
                ? "bg-white text-[#111817] shadow-[0_1px_3px_rgba(15,23,42,0.12)]"
                : "text-[#89928e] hover:text-[#39433f]",
            ].join(" ")}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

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

/** Scenes dimension — production-style scene board (场次板). */
export function ScenesDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project.scenes;
  const b = p.board;
  const {
    projectDoc,
    episodeId,
    plateValue,
    selectedSceneId,
    selectScene,
    persist,
    docRevision,
  } = useProjectScript();

  const [viewMode, setViewMode] = useState<ScenesViewMode>("cards");
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);

  const { scenes, items, metrics } = useSceneBoardData({
    projectDoc,
    episodeId,
    plateValue,
    timeLabels: p.timeOfDay,
    docRevision,
  });

  const characters = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc]);

  const editingScene =
    scenes.find((s) => s.id === editingSceneId) ?? null;

  const updateScene = useCallback(
    async (scene: LoroScene, patch: Partial<LoroScene>) => {
      if (!projectDoc) return;
      projectDoc.upsertScene(episodeId, { ...scene, ...patch });
      await persist();
    },
    [projectDoc, episodeId, persist],
  );

  const tidyLayout = useCallback(async () => {
    if (!projectDoc || scenes.length === 0) return;
    const laid = autoLayoutScenePositions(scenes);
    for (const scene of laid) {
      projectDoc.upsertScene(episodeId, scene);
    }
    await persist();
  }, [projectDoc, episodeId, scenes, persist]);

  const moveScene = useCallback(
    async (sceneId: string, x: number, y: number) => {
      const scene = scenes.find((item) => item.id === sceneId);
      if (!scene) return;
      await updateScene(scene, { x, y });
    },
    [scenes, updateScene],
  );

  const cardLabels = {
    noDescription: b.noDescription,
    generateScript: b.generateScript,
    edit: b.edit,
    videoGen: b.videoGen,
    peopleUnit: b.peopleUnit,
    dialogueUnit: b.dialogueUnit,
  };

  const tableColumns = {
    index: b.colIndex,
    title: b.colTitle,
    cast: b.colCast,
    count: b.colDuration,
    lines: b.colScript,
    display: b.display,
  };

  const handleSelect = (sceneId: string, nodeIndex: number) => {
    selectScene(nodeIndex, sceneId);
    setEditingSceneId(null);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="relative flex h-12 shrink-0 items-center border-b border-[#e1e7e4] px-5">
        <h3 className="m-0 inline-flex items-center gap-2 text-[13px] font-normal leading-none text-[#111817]">
          {b.title}
          <span className="inline-flex h-6 min-w-5 items-center justify-center rounded bg-[#f4f6f5] px-1.5 text-[13px] tabular-nums text-[#171a19]">
            {scenes.length}
          </span>
        </h3>
        <div className="absolute left-1/2 -translate-x-1/2">
          <SceneViewModeTabs
            value={viewMode}
            onChange={setViewMode}
            labels={{
              cards: b.viewCards,
              table: b.viewTable,
              aria: b.viewModeLabel,
            }}
          />
        </div>
        {viewMode === "cards" ? (
          <button
            type="button"
            onClick={() => void tidyLayout()}
            disabled={scenes.length === 0}
            className="ml-auto inline-flex h-7 items-center gap-1.5 overflow-hidden rounded-full border border-[#1d503c]/30 bg-[#1d503c]/90 px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-[#184331] disabled:opacity-50"
          >
            <AlignHorizontalSpaceAround className="h-3.5 w-3.5" strokeWidth={2} />
            {b.tidy}
          </button>
        ) : (
          <span className="ml-auto h-7 w-[72px]" aria-hidden />
        )}
      </div>

      {scenes.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
          <p className="text-sm text-muted-foreground">{dict.app.project.emptyScenes}</p>
        </div>
      ) : viewMode === "cards" ? (
        <SceneBoardCanvas
          items={items}
          selectedSceneId={selectedSceneId}
          labels={cardLabels}
          onSelectScene={handleSelect}
          onEditScene={setEditingSceneId}
          onMoveScene={moveScene}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      ) : (
        <SceneTableView
          items={items}
          selectedSceneId={selectedSceneId}
          columns={tableColumns}
          onSelect={handleSelect}
          sceneNodeIndex={(id) => sceneNodeIndex(plateValue, id)}
        />
      )}

      {editingScene ? (
        <SceneEditSheet
          key={editingScene.id}
          scene={editingScene}
          sceneNumber={Math.max(
            0,
            items.findIndex((i) => i.scene.id === editingScene.id),
          ) + 1}
          metric={metrics?.sceneMetricsById[editingScene.id]}
          characters={characters}
          labels={{
            title: b.editSheetTitle,
            subtitle: b.editSheetSubtitle,
            close: b.close,
            statScene: b.statScene,
            statPages: b.statPages,
            statCharacters: b.statCharacters,
            statDialogues: b.statDialogues,
            content: b.contentSection,
            sceneDescription: b.sceneDescription,
            artRequirements: b.artRequirements,
            sceneDescriptionPlaceholder: b.sceneDescriptionPlaceholder,
            artRequirementsPlaceholder: b.artRequirementsPlaceholder,
            save: b.save,
          }}
          onClose={() => setEditingSceneId(null)}
          onSave={(patch) => updateScene(editingScene, patch)}
        />
      ) : null}
    </div>
  );
}
