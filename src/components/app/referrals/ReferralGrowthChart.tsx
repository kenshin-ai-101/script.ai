"use client";

import { useMemo } from "react";

import type { InviteeRecord } from "@laper/api-client";

import { buildCumulativeSeries, formatChartTickLabel } from "./referrals-utils";

type ReferralGrowthChartProps = {
  invitees: InviteeRecord[];
  rangeDays: number;
  locale: "zh" | "en";
  width?: number;
  height?: number;
};

function smoothPath(points: [number, number][]): string {
  if (points.length < 2) return "";
  const segments = [`M ${points[0][0]},${points[0][1]}`];
  for (let i = 0; i < points.length - 1; i++) {
    const prev = points[i - 1] ?? points[i];
    const current = points[i];
    const next = points[i + 1];
    const after = points[i + 2] ?? next;
    const cp1x = current[0] + (next[0] - prev[0]) / 6;
    const cp1y = current[1] + (next[1] - prev[1]) / 6;
    const cp2x = next[0] - (after[0] - current[0]) / 6;
    const cp2y = next[1] - (after[1] - current[1]) / 6;
    segments.push(
      `C ${cp1x},${cp1y} ${cp2x},${cp2y} ${next[0]},${next[1]}`,
    );
  }
  return segments.join(" ");
}

export function ReferralGrowthChart({
  invitees,
  rangeDays,
  locale,
  width = 1220,
  height = 280,
}: ReferralGrowthChartProps) {
  const series = useMemo(
    () => buildCumulativeSeries(invitees, rangeDays),
    [invitees, rangeDays],
  );

  const { path, areaPath, xTicks, yTicks } = useMemo(() => {
    const padLeft = 12;
    const padRight = 32;
    const padTop = 16;
    const padBottom = 28;
    const chartWidth = width - padLeft - padRight;
    const chartHeight = height - padTop - padBottom;
    const maxValue = Math.max(4, ...series);
    const stepX = rangeDays > 1 ? chartWidth / (rangeDays - 1) : 0;

    const points: [number, number][] = series.map((value, index) => [
      padLeft + index * stepX,
      padTop + chartHeight - (value / maxValue) * chartHeight,
    ]);

    const line = smoothPath(points);
    const area = line
      ? `${line} L ${padLeft + (rangeDays - 1) * stepX},${padTop + chartHeight} L ${padLeft},${padTop + chartHeight} Z`
      : "";

    const tickCount = Math.min(8, rangeDays);
    const xTickDenom = tickCount - 1;
    const xTicks = Array.from({ length: tickCount }, (_, index) => {
      const dayIndex =
        xTickDenom <= 0
          ? 0
          : Math.round((index / xTickDenom) * (rangeDays - 1));
      return {
        x: padLeft + dayIndex * stepX,
        label: formatChartTickLabel(rangeDays - 1 - dayIndex, locale),
      };
    });

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
      const value = Math.round(ratio * maxValue);
      return {
        y: padTop + chartHeight - (value / maxValue) * chartHeight,
        label: String(value),
      };
    });

    return { path: line, areaPath: area, xTicks, yTicks };
  }, [height, locale, rangeDays, series, width]);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-[280px] w-full text-primary"
      >
        <defs>
          <linearGradient id="referral-sparkline-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {areaPath ? (
          <path d={areaPath} fill="url(#referral-sparkline-area)" />
        ) : null}
        {path ? (
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {yTicks.map((tick, index) => (
          <text
            key={`y-${index}`}
            x={width - 4}
            y={tick.y + 3}
            fill="currentColor"
            className="text-muted-foreground"
            fontSize="11"
            textAnchor="end"
          >
            {tick.label}
          </text>
        ))}
        {xTicks.map((tick, index) => (
          <text
            key={`x-${index}`}
            x={tick.x}
            y={height - 6}
            fill="currentColor"
            className="text-muted-foreground"
            fontSize="11"
            textAnchor="middle"
          >
            {tick.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
