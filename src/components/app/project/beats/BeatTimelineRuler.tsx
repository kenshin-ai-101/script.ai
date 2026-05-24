"use client";

import { useMemo } from "react";

import { formatBeatRulerLabel } from "@/lib/beat-board-labels";
import { BEAT_RULER_HEIGHT } from "@/lib/beat-board-layout";
import {
  beatRulerMajorTicks,
  beatRulerMinorTicks,
  beatRulerVisibleMinuteRange,
  beatTimelineMinutesToPx,
  clampBeatTimelineDurationMinutes,
  resolveBeatRulerSpec,
} from "@/lib/beat-timeline-ruler";

type BeatTimelineRulerProps = {
  durationMinutes: number;
  zoom?: number;
  viewportX?: number;
  containerWidth?: number;
  className?: string;
};

/** Production VirtualRuler — SVG major/minor ticks, 1-minute minors at zoom 1. */
export function BeatTimelineRuler({
  durationMinutes,
  zoom = 1,
  viewportX = 0,
  containerWidth = 1600,
  className = "",
}: BeatTimelineRulerProps) {
  const duration = clampBeatTimelineDurationMinutes(durationMinutes);
  const spec = useMemo(() => resolveBeatRulerSpec(zoom), [zoom]);
  const { majors, minors, showLabels, widthPx } = useMemo(() => {
    const { start, end } = beatRulerVisibleMinuteRange(
      duration,
      viewportX,
      containerWidth,
      zoom,
    );
    return {
      majors: beatRulerMajorTicks(start, end, spec),
      minors: beatRulerMinorTicks(start, end, spec),
      showLabels: spec.majorInterval * beatTimelineMinutesToPx(1, zoom) >= 28,
      widthPx: beatTimelineMinutesToPx(duration, zoom),
    };
  }, [containerWidth, duration, spec, viewportX, zoom]);

  return (
    <div
      className={[
        "relative shrink-0 overflow-hidden border-b border-border bg-background pointer-events-none select-none",
        className,
      ].join(" ")}
      style={{ height: BEAT_RULER_HEIGHT }}
      aria-hidden
    >
      <svg
        className="block"
        style={{
          width: widthPx,
          height: BEAT_RULER_HEIGHT,
          transform: `translateX(${viewportX}px)`,
          transformOrigin: "top left",
        }}
      >
        <line
          x1={-4}
          y1={39.5}
          x2={widthPx + 4}
          y2={39.5}
          stroke="var(--border)"
          strokeOpacity={0.6}
          strokeWidth={1}
        />
        {minors.map((minute) => {
          const x = beatTimelineMinutesToPx(minute, zoom);
          return (
            <line
              key={`minor-${minute}`}
              x1={x}
              y1={35}
              x2={x}
              y2={39}
              stroke="var(--muted-foreground)"
              strokeOpacity={0.25}
              strokeWidth={1}
            />
          );
        })}
        {majors.map((minute) => {
          const x = beatTimelineMinutesToPx(minute, zoom);
          return (
            <g key={`major-${minute}`}>
              <line
                x1={x}
                y1={30}
                x2={x}
                y2={39}
                stroke="var(--muted-foreground)"
                strokeOpacity={0.55}
                strokeWidth={1}
              />
              {showLabels ? (
                <text
                  x={x + 4}
                  y={26}
                  fill="var(--muted-foreground)"
                  fillOpacity={0.7}
                  fontSize={10}
                  fontFamily="var(--font-mono, ui-monospace, monospace)"
                >
                  {formatBeatRulerLabel(minute, spec.showHourLabel)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
