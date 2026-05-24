"use client";

import { BarChart3, Clock, Pencil } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import {
  beatColor,
  beatDurationMinutes,
} from "@/lib/beat-board-layout";
import {
  formatBeatDurationBadge,
  formatBeatTimeRange,
} from "@/lib/beat-board-labels";

type BeatCardProps = {
  beat: LoroBeat;
  index: number;
  selected: boolean;
  badgeLabel: string;
  editLabel: string;
  onSelect: () => void;
  onEdit: () => void;
};

/** Grid beat card — production "Beats" tab / marketing demo style. */
export function BeatCard({
  beat,
  index,
  selected,
  badgeLabel,
  editLabel,
  onSelect,
  onEdit,
}: BeatCardProps) {
  const color = beatColor(beat, index);
  const duration = beatDurationMinutes(beat);
  const title = beat.name?.trim() || "—";
  const description = beat.description?.trim() || "";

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
        "flex w-full max-w-[280px] flex-col overflow-hidden rounded-2xl border border-[#e4e8e6] bg-[#fcfdfc]",
        "shadow-[0_2px_4px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.05)] transition-shadow",
        selected ? "ring-2 ring-[#1f5a42]/25" : "",
      ].join(" ")}
    >
      <div className="px-3 pb-2 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#e4e8e6] bg-[#f4f6f5] px-2 py-0.5 text-[10px] text-[#6b7370]">
            <BarChart3 className="h-3 w-3" />
            {badgeLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#e4e8e6] bg-[#f4f6f5] px-2 py-0.5 text-[10px] tabular-nums text-[#6b7370]">
            <Clock className="h-3 w-3" />
            {formatBeatDurationBadge(duration)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#e4e8e6] bg-[#f4f6f5] px-2 py-0.5 text-[10px] tabular-nums text-[#6b7370]">
            <Clock className="h-3 w-3" />
            {formatBeatTimeRange(beat.startTime ?? 0, beat.endTime ?? 0)}
          </span>
        </div>
      </div>
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
      <div className="px-3 pb-2 pt-2">
        <h4 className="line-clamp-1 text-sm font-semibold leading-tight text-[#171a19]">
          {title}
        </h4>
      </div>
      <div className="px-3 pb-3">
        <p className="line-clamp-4 text-xs leading-relaxed text-[#6b7370]">
          {description || "—"}
        </p>
      </div>
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="flex w-full items-center justify-center gap-1 rounded-md bg-[#f4f6f5] py-2 text-xs font-medium text-[#171a19] transition-colors hover:bg-[#e8ece9]"
        >
          <Pencil className="h-3.5 w-3.5" />
          {editLabel}
        </button>
      </div>
    </article>
  );
}
