"use client";

import { forwardRef, type ReactNode } from "react";
import { Captions, FileText, Loader2, Plus, Sparkles } from "lucide-react";

import { StoryboardShotCard } from "@/components/app/project/storyboard/StoryboardShotCard";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import { sceneStoryboardColumnTitle } from "@/lib/scene-board-labels";
import type { LoroShot } from "@/lib/laper-loro";

export const STORYBOARD_COLUMN_WIDTH = 324;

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
  isAddingShot?: boolean;
  onSelectScene: () => void;
  onSelectShot: (shotId: string) => void;
  onAddShot: () => void;
  onViewSceneScript: () => void;
  onAutoStoryboard: () => void;
};

function ColumnIconButton({
  title,
  onClick,
  disabled,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export const StoryboardSceneColumn = forwardRef<
  HTMLDivElement,
  StoryboardSceneColumnProps
>(function StoryboardSceneColumn(
  {
    item,
    shots,
    selectedShotId,
    labels,
    isAddingShot = false,
    onSelectScene,
    onSelectShot,
    onAddShot,
    onViewSceneScript,
    onAutoStoryboard,
  },
  ref,
) {
  const title = sceneStoryboardColumnTitle(item.scene, item.index);

  return (
    <div
      ref={ref}
      className="flex h-full min-h-0 shrink-0 flex-col rounded-lg bg-muted/40 p-3"
      style={{ width: STORYBOARD_COLUMN_WIDTH, minWidth: STORYBOARD_COLUMN_WIDTH }}
    >
      <div
        className="mb-2 flex shrink-0 items-center justify-between"
        style={{ minHeight: 32 }}
      >
        <button
          type="button"
          onClick={onSelectScene}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <Captions
            className="h-4 w-4 shrink-0 text-muted-foreground"
            strokeWidth={2}
            aria-hidden
          />
          <span
            className="min-w-0 truncate font-mono text-sm font-semibold tracking-wide text-foreground"
            title={title}
          >
            {title}
          </span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            · {shots.length}
          </span>
        </button>
        <div className="flex shrink-0 items-center">
          <ColumnIconButton
            title={labels.viewSceneScript}
            onClick={onViewSceneScript}
          >
            <FileText className="h-4 w-4" strokeWidth={2.25} />
          </ColumnIconButton>
          <ColumnIconButton
            title={labels.addShot}
            disabled={isAddingShot}
            onClick={onAddShot}
          >
            {isAddingShot ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} />
            ) : (
              <Plus className="h-4 w-4" strokeWidth={2.25} />
            )}
          </ColumnIconButton>
        </div>
      </div>

      <button
        type="button"
        onClick={onAutoStoryboard}
        className="mb-3 inline-flex h-7 w-full shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
        <span className="truncate">{labels.autoStoryboard}</span>
      </button>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden">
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
