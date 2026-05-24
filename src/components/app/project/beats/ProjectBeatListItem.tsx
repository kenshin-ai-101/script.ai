"use client";

import { GripVertical } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import { beatColor } from "@/lib/beat-board-layout";

type ProjectBeatListItemProps = {
  beat: LoroBeat;
  index: number;
  selected: boolean;
  dragging?: boolean;
  unnamedLabel: string;
  dragLabel: string;
  onClick: () => void;
  onGripPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void;
};

/** Production sidebar beat row — drag handle, color dot, index, title. */
export function ProjectBeatListItem({
  beat,
  index,
  selected,
  dragging = false,
  unnamedLabel,
  dragLabel,
  onClick,
  onGripPointerDown,
}: ProjectBeatListItemProps) {
  const title = beat.name?.trim() || unnamedLabel;
  const color = beatColor(beat, index);

  return (
    <div
      data-beat-row-id={beat.id}
      className={[
        "group flex w-full items-center gap-1.5 rounded-lg border px-2 py-[6px] text-left shadow-sm transition-colors",
        selected
          ? "border-[#cfd8d3] bg-[#fcfdfc] text-[#171a19]"
          : "border-[#e4e8e6]/90 bg-[#fcfdfc] text-[#6b7370] hover:border-[#cfd8d3] hover:text-[#171a19]",
        dragging ? "opacity-70" : "",
      ].join(" ")}
    >
      <button
        type="button"
        aria-label={dragLabel}
        onPointerDown={onGripPointerDown}
        className="inline-flex h-5 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-[#b0bab5] active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="shrink-0 text-[13px] tabular-nums text-[#89928e]">
          {index + 1}
        </span>
        <span className="min-w-0 truncate text-[13px]">{title}</span>
      </button>
    </div>
  );
}
