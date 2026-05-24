"use client";

import { Eye, LayoutGrid } from "lucide-react";

import type { LoroShot } from "@/lib/laper-loro";
import { formatStoryboardShotId } from "@/lib/storyboard-labels";

type StoryboardShotCardProps = {
  shot: LoroShot;
  sceneIndex: number;
  shotIndex: number;
  selected: boolean;
  onSelect: () => void;
};

export function StoryboardShotCard({
  shot,
  sceneIndex,
  shotIndex,
  selected,
  onSelect,
}: StoryboardShotCardProps) {
  const shotId = formatStoryboardShotId(sceneIndex, shotIndex, shot);
  const size = shot.size?.trim();
  const description = shot.description?.trim();
  const hasImage = Boolean(shot.storyboardImage?.trim());

  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "w-full rounded-lg border bg-white px-3 py-2.5 text-left transition-shadow",
        "shadow-[0_1px_3px_rgba(0,0,0,0.06)]",
        selected
          ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/20"
          : "border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)]",
      ].join(" ")}
    >
      <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
        <LayoutGrid
          className="h-4 w-4 shrink-0 text-[#8a928f]"
          strokeWidth={1.5}
        />
        <span className="shrink-0 text-sm font-medium tabular-nums text-[#171a19]">
          {shotId}
        </span>
        {size || description ? (
          <span className="flex min-w-0 items-center gap-1 truncate text-xs text-[#6b7280]">
            {size ? <span className="shrink-0">{size}</span> : null}
            {size && description ? (
              <Eye
                className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]"
                strokeWidth={1.75}
                aria-hidden
              />
            ) : null}
            {description ? (
              <span className="truncate">{description}</span>
            ) : null}
          </span>
        ) : (
          <span className="truncate text-xs text-[#6b7280]">—</span>
        )}
      </div>
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={shot.storyboardImage}
          alt=""
          className="mt-2 max-h-24 w-full rounded-md object-cover"
        />
      ) : null}
    </button>
  );
}
