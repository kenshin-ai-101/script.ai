"use client";

import { Pencil } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import {
  beatCardWidth,
  beatColor,
  beatDurationMinutes,
} from "@/lib/beat-board-layout";
import { formatBeatDurationBadge } from "@/lib/beat-board-labels";

type BeatTimelineCardProps = {
  beat: LoroBeat;
  index: number;
  selected: boolean;
  dragging?: boolean;
  editLabel: string;
  onSelect: () => void;
  onEdit: () => void;
};

/** Narrow timeline column card — production beats arrangement strip. */
export function BeatTimelineCard({
  beat,
  index,
  selected,
  dragging = false,
  editLabel,
  onSelect,
  onEdit,
}: BeatTimelineCardProps) {
  const color = beatColor(beat, index);
  const duration = beatDurationMinutes(beat);
  const title = beat.name?.trim() || "—";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={[
        "flex h-full min-h-[132px] flex-col overflow-hidden rounded-xl border border-[#e4e8e6] bg-[#fcfdfc]",
        "shadow-[0_2px_4px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.05)] transition-shadow",
        dragging
          ? "shadow-[0_10px_24px_rgba(15,23,42,0.14)] ring-2 ring-[#1f5a42]/20"
          : "",
        selected ? "ring-2 ring-[#1f5a42]/25" : "",
      ].join(" ")}
      style={{ width: beatCardWidth(beat) }}
    >
      <div className="h-2 shrink-0" style={{ backgroundColor: color }} />
      <div className="flex min-h-0 flex-1 flex-col px-2.5 pb-2 pt-2.5">
        <h4 className="line-clamp-3 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#171a19]">
          {title}
        </h4>
        <div className="mt-auto flex items-center justify-between gap-1 pt-2">
          <span className="inline-flex h-5 items-center rounded-full border border-[#e4e8e6] bg-[#f4f6f5] px-2 text-[10px] tabular-nums text-[#6b7370]">
            {formatBeatDurationBadge(duration)}
          </span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-[#39433f] transition-colors hover:bg-[#f4f6f5]"
          >
            <Pencil className="h-3 w-3" strokeWidth={1.8} />
            {editLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
