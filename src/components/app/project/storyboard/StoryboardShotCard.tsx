"use client";

import { Captions } from "lucide-react";

import { SHOT_SIZE, type LoroShot } from "@/lib/laper-loro";
import { formatStoryboardShotId } from "@/lib/storyboard-labels";

export const STORYBOARD_SHOT_CARD_HEIGHT = 169;

export const DEFAULT_STORYBOARD_SHOT_VISIBLE_COLUMNS = [
  "label",
  "image",
  "size",
  "angle",
  "description",
] as const;

type StoryboardShotCardProps = {
  shot: LoroShot;
  sceneIndex: number;
  shotIndex: number;
  selected: boolean;
  visibleColumns?: readonly string[];
  onSelect: () => void;
};

const shotCardClassName =
  "relative flex w-full shrink-0 cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-background text-left shadow-sm transition-[background-color,box-shadow] duration-200 hover:bg-accent hover:shadow-md";

const shotCardStyle = { height: STORYBOARD_SHOT_CARD_HEIGHT } as const;

function ShotLabelBadge({ shotLabel }: { shotLabel: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 self-start rounded-lg bg-accent px-2 py-1">
      <Captions
        className="h-3.5 w-3.5 shrink-0 text-chart-4"
        strokeWidth={2}
        aria-hidden
      />
      <span className="font-[Montserrat] text-sm font-medium text-foreground">
        {shotLabel}
      </span>
    </div>
  );
}

export function StoryboardShotCard({
  shot,
  sceneIndex,
  shotIndex,
  selected,
  visibleColumns = DEFAULT_STORYBOARD_SHOT_VISIBLE_COLUMNS,
  onSelect,
}: StoryboardShotCardProps) {
  const shotLabel = formatStoryboardShotId(sceneIndex, shotIndex);
  const storyboardImage = shot.storyboardImage?.trim();
  const showImage =
    visibleColumns.includes("image") && Boolean(storyboardImage);
  const showSize = visibleColumns.includes("size");
  const showAngle = visibleColumns.includes("angle");
  const showMovement = visibleColumns.includes("movement");
  const showLens = visibleColumns.includes("lens");
  const showDuration = visibleColumns.includes("duration");
  const showDescription = visibleColumns.includes("description");

  const size = shot.size?.trim() || SHOT_SIZE.MS;
  const angle = shot.angle?.trim();
  const movement = shot.movement?.trim();
  const lens = shot.lens?.trim();
  const duration = shot.duration;
  const description = shot.description?.trim();
  const showMetaRow = showMovement || showLens || showDuration;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={shotCardClassName}
      style={shotCardStyle}
    >
      {showImage && storyboardImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={storyboardImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/20"
            aria-hidden
          />
        </>
      ) : null}

      <div className="relative flex h-full flex-col gap-1.5 p-4">
        <ShotLabelBadge shotLabel={shotLabel} />

        {(showSize || showAngle) && (
          <div>
            {showSize ? (
              <span className="text-sm font-medium text-foreground">{size}</span>
            ) : null}
            {showAngle && angle ? (
              <span className="ml-2 text-sm text-muted-foreground">{angle}</span>
            ) : null}
          </div>
        )}

        {showMetaRow ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {showMovement && movement ? <span>{movement}</span> : null}
            {showLens && lens ? <span>{lens}mm</span> : null}
            {showDuration && duration != null ? <span>{duration}s</span> : null}
          </div>
        ) : null}

        {showDescription && description ? (
          <div className="min-h-0 flex-1 overflow-hidden">
            <p className="line-clamp-2 text-xs text-foreground/80">
              {description}
            </p>
          </div>
        ) : null}
      </div>
    </button>
  );
}
