"use client";

import { GripVertical } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import { beatColor } from "@/lib/beat-board-layout";

type ProjectBeatListItemProps = {
  beat: LoroBeat;
  index: number;
  selected: boolean;
  unnamedLabel: string;
  dragLabel: string;
  onClick: () => void;
};

/** Production sidebar beat row — drag handle, color dot, index, title. */
export function ProjectBeatListItem({
  beat,
  index,
  selected,
  unnamedLabel,
  dragLabel,
  onClick,
}: ProjectBeatListItemProps) {
  const title = beat.name?.trim() || unnamedLabel;
  const color = beatColor(beat, index);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        "group flex w-full items-center gap-1.5 rounded-lg border px-2 py-[6px] text-left shadow-sm transition-colors",
        selected
          ? "border-[#cfd8d3] bg-[#fcfdfc] text-[#171a19]"
          : "border-[#e4e8e6]/90 bg-[#fcfdfc] text-[#6b7370] hover:border-[#cfd8d3] hover:text-[#171a19]",
      ].join(" ")}
    >
      <span
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[#b0bab5]"
        aria-label={dragLabel}
      >
        <GripVertical className="h-3.5 w-3.5" strokeWidth={1.8} />
      </span>
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="shrink-0 text-[13px] tabular-nums text-[#89928e]">
        {index + 1}
      </span>
      <span className="min-w-0 truncate text-[13px]">{title}</span>
    </button>
  );
}
