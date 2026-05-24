"use client";

import {
  BEAT_TIMELINE_PADDING,
  BEAT_TIMELINE_PX_PER_MIN,
  timelineTickMinutes,
} from "@/lib/beat-board-layout";
import { formatBeatMinuteTick } from "@/lib/beat-board-labels";

type BeatTimelineRulerProps = {
  totalMinutes: number;
  className?: string;
};

/** Horizontal minute scale matching production beats arrangement strip. */
export function BeatTimelineRuler({
  totalMinutes,
  className = "",
}: BeatTimelineRulerProps) {
  const ticks = timelineTickMinutes(totalMinutes);
  const width =
    BEAT_TIMELINE_PADDING * 2 + totalMinutes * BEAT_TIMELINE_PX_PER_MIN;

  return (
    <div
      className={["relative h-7 shrink-0 border-b border-[#e1e7e4]/80", className].join(
        " ",
      )}
      style={{ width, minWidth: "100%" }}
    >
      {ticks.map((minute) => {
        const left = BEAT_TIMELINE_PADDING + minute * BEAT_TIMELINE_PX_PER_MIN;
        return (
          <span
            key={minute}
            className="absolute top-0 -translate-x-1/2 text-[11px] tabular-nums leading-7 text-[#89928e]"
            style={{ left }}
          >
            {formatBeatMinuteTick(minute)}
          </span>
        );
      })}
    </div>
  );
}
