"use client";

import { LayoutGrid } from "lucide-react";

import type { LoroShot } from "@/lib/laper-loro";
import {
  formatStoryboardShotId,
  storyboardShotSummary,
} from "@/lib/storyboard-labels";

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
  const summary = storyboardShotSummary(shot);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "w-full rounded-lg border bg-white p-3 text-left transition-shadow",
        "shadow-[0_1px_3px_rgba(0,0,0,0.06)]",
        selected
          ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/20"
          : "border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)]",
      ].join(" ")}
    >
      <div className="flex items-center gap-2 text-[#171a19]">
        <LayoutGrid className="h-4 w-4 shrink-0 text-[#8a928f]" strokeWidth={1.5} />
        <span className="text-sm font-medium tabular-nums">{shotId}</span>
      </div>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#6b7280]">
        {summary}
      </p>
      {shot.storyboardImage ? (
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
