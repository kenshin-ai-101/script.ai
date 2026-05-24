"use client";

import { Pencil } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import type { BeatResizeEdge } from "@/lib/beat-timing";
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
  resizing?: boolean;
  resizingEdge?: BeatResizeEdge | null;
  editLabel: string;
  onEdit: () => void;
  onDragStart: (event: React.PointerEvent<HTMLElement>) => void;
  onResizeStart: (
    edge: BeatResizeEdge,
    event: React.PointerEvent<HTMLElement>,
  ) => void;
};

/** Narrow timeline column card — production beats arrangement strip. */
export function BeatTimelineCard({
  beat,
  index,
  selected,
  dragging = false,
  resizing = false,
  resizingEdge = null,
  editLabel,
  onEdit,
  onDragStart,
  onResizeStart,
}: BeatTimelineCardProps) {
  const color = beatColor(beat, index);
  const duration = beatDurationMinutes(beat);
  const title = beat.name?.trim() || "—";

  return (
    <article
      className={[
        "relative flex h-full min-h-[132px] flex-col overflow-hidden rounded-xl border border-[#e4e8e6] bg-[#fcfdfc]",
        "shadow-[0_2px_4px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.05)] transition-shadow",
        selected ? "ring-2 ring-[#1f5a42]/25" : "",
        dragging ? "opacity-90 shadow-md" : "",
        resizing ? "shadow-md ring-1 ring-[#1f5a42]/20" : "",
      ].join(" ")}
      style={{ width: beatCardWidth(beat) }}
    >
      <button
        type="button"
        aria-label="Resize start"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onResizeStart("left", event);
        }}
        className={[
          "absolute bottom-0 left-0 top-0 z-20 w-3 touch-none rounded-l-xl",
          "cursor-ew-resize hover:bg-[#1f5a42]/10 active:bg-[#1f5a42]/15",
          resizing && resizingEdge === "left" ? "bg-[#1f5a42]/15" : "",
        ].join(" ")}
      />
      <button
        type="button"
        aria-label="Resize end"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onResizeStart("right", event);
        }}
        className={[
          "absolute bottom-0 right-0 top-0 z-20 w-3 touch-none rounded-r-xl",
          "cursor-ew-resize hover:bg-[#1f5a42]/10 active:bg-[#1f5a42]/15",
          resizing && resizingEdge === "right" ? "bg-[#1f5a42]/15" : "",
        ].join(" ")}
      />

      <div
        onPointerDown={onDragStart}
        className={[
          "flex min-h-0 flex-1 flex-col touch-none select-none",
          dragging ? "cursor-grabbing" : "cursor-grab",
        ].join(" ")}
      >
        <div className="h-2 shrink-0" style={{ backgroundColor: color }} />
        <div className="flex min-h-0 flex-1 flex-col px-2.5 pb-2 pt-2.5">
          <h4 className="line-clamp-2 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#171a19]">
            {title}
          </h4>
          <div className="mt-auto flex flex-nowrap items-center justify-between gap-1 pt-2">
            <span className="inline-flex h-5 shrink-0 items-center rounded-full border border-[#e4e8e6] bg-[#f4f6f5] px-2 text-[10px] tabular-nums text-[#6b7370]">
              {formatBeatDurationBadge(duration)}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[11px] font-medium text-[#39433f] transition-colors hover:bg-[#f4f6f5]"
            >
              <Pencil className="h-3 w-3 shrink-0" strokeWidth={1.8} />
              {editLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
