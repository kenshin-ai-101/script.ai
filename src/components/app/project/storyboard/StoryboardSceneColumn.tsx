"use client";

import { forwardRef } from "react";
import { Clapperboard, Plus, ScrollText, Wand2 } from "lucide-react";

import { StoryboardShotCard } from "@/components/app/project/storyboard/StoryboardShotCard";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import { sceneStoryboardColumnTitle } from "@/lib/scene-board-labels";
import type { LoroShot } from "@/lib/laper-loro";

export const STORYBOARD_COLUMN_WIDTH = 236;

type StoryboardSceneColumnProps = {
  item: SceneBoardItem;
  shots: LoroShot[];
  selectedSceneId: string | null;
  selectedShotId: string | null;
  labels: {
    autoStoryboard: string;
    addShot: string;
    viewSceneScript: string;
  };
  onSelectScene: () => void;
  onSelectShot: (shotId: string) => void;
  onAddShot: () => void;
  onViewSceneScript: () => void;
  onAutoStoryboard: () => void;
};

export const StoryboardSceneColumn = forwardRef<
  HTMLDivElement,
  StoryboardSceneColumnProps
>(function StoryboardSceneColumn(
  {
    item,
    shots,
    selectedSceneId,
    selectedShotId,
    labels,
    onSelectScene,
    onSelectShot,
    onAddShot,
    onViewSceneScript,
    onAutoStoryboard,
  },
  ref,
) {
  const selected = selectedSceneId === item.scene.id;
  const title = sceneStoryboardColumnTitle(item.scene, item.index);

  return (
    <div
      ref={ref}
      className={[
        "flex shrink-0 flex-col rounded-xl border bg-[#f9fafb]",
        selected
          ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/15"
          : "border-[#e5e7eb]",
      ].join(" ")}
      style={{ width: STORYBOARD_COLUMN_WIDTH }}
    >
      <div className="flex h-9 items-center gap-1.5 border-b border-[#e5e7eb] px-2.5">
        <button
          type="button"
          onClick={onSelectScene}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <Clapperboard
            className="h-4 w-4 shrink-0 text-[#6b7280]"
            strokeWidth={1.5}
          />
          <span className="min-w-0 truncate text-xs font-medium leading-none text-[#171a19]">
            {title}
          </span>
        </button>
        <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-xs tabular-nums leading-none text-[#6b7280] shadow-sm ring-1 ring-[#e5e7eb]">
          {shots.length}
        </span>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            title={labels.viewSceneScript}
            onClick={onViewSceneScript}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#6b7280] hover:bg-white hover:text-[#171a19]"
          >
            <ScrollText className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            title={labels.addShot}
            onClick={onAddShot}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#6b7280] hover:bg-white hover:text-[#171a19]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="px-3 py-2">
        <button
          type="button"
          onClick={onAutoStoryboard}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white text-xs font-medium text-[#374151] transition-colors hover:bg-[#f4f6f5]"
        >
          <Wand2 className="h-3.5 w-3.5 text-[#6b7280]" strokeWidth={1.75} />
          {labels.autoStoryboard}
        </button>
      </div>

      <div className="flex min-h-[120px] flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
        {shots.map((shot, shotIndex) => (
          <StoryboardShotCard
            key={shot.id}
            shot={shot}
            sceneIndex={item.index}
            shotIndex={shotIndex}
            selected={selectedShotId === shot.id}
            onSelect={() => onSelectShot(shot.id)}
          />
        ))}
      </div>
    </div>
  );
});
