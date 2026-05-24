/** Production VirtualRuler tick candidates (laper.ai index-C1iejRaC.js). */
export const BEAT_RULER_INTERVAL_CANDIDATES = [
  1, 2, 5, 10, 15, 30, 60, 120, 300, 600,
] as const;

export type BeatRulerSpec = {
  majorInterval: number;
  minorInterval: number;
  showHourLabel: boolean;
};

export function beatTimelinePxPerMinute(zoom = 1): number {
  return 30 * zoom;
}

export function beatTimelineMinutesToPx(minutes: number, zoom = 1): number {
  return minutes * beatTimelinePxPerMinute(zoom);
}

/** Resolve major/minor tick spacing for the current zoom (production Re()). */
export function resolveBeatRulerSpec(zoom = 1): BeatRulerSpec {
  const pxPerMinute = beatTimelinePxPerMinute(zoom);
  const targetMajorMinutes = 120 / pxPerMinute;

  let majorInterval =
    BEAT_RULER_INTERVAL_CANDIDATES[BEAT_RULER_INTERVAL_CANDIDATES.length - 1]!;
  for (const candidate of BEAT_RULER_INTERVAL_CANDIDATES) {
    if (candidate >= targetMajorMinutes && candidate * pxPerMinute >= 80) {
      majorInterval = candidate;
      break;
    }
  }

  const fifth = majorInterval / 5;
  const half = majorInterval / 2;
  const minorInterval =
    Number.isInteger(fifth) && fifth >= 1
      ? fifth
      : half >= 1
        ? half
        : majorInterval;

  return {
    majorInterval,
    minorInterval,
    showHourLabel: majorInterval >= 60,
  };
}

export function beatRulerMajorTicks(
  startMinute: number,
  endMinute: number,
  spec: BeatRulerSpec,
): number[] {
  if (endMinute < startMinute) return [];
  const step = spec.majorInterval;
  const ticks: number[] = [];
  for (let minute = Math.ceil(startMinute / step) * step; minute <= endMinute; minute += step) {
    ticks.push(minute);
  }
  return ticks;
}

export function beatRulerMinorTicks(
  startMinute: number,
  endMinute: number,
  spec: BeatRulerSpec,
): number[] {
  if (endMinute < startMinute || spec.minorInterval >= spec.majorInterval) return [];
  const step = spec.minorInterval;
  const ticks: number[] = [];
  for (let minute = Math.ceil(startMinute / step) * step; minute <= endMinute; minute += step) {
    if (minute % spec.majorInterval !== 0) ticks.push(minute);
  }
  return ticks;
}

/** Clamp timeline duration — production se(), max 2 hours for beats. */
export function clampBeatTimelineDurationMinutes(minutes: number): number {
  const value = typeof minutes === "number" ? minutes : Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return 120;
  return Math.max(1, Math.min(value, 120));
}

/** Visible minute range for virtualized ruler ticks (production viewport culling). */
export function beatRulerVisibleMinuteRange(
  durationMinutes: number,
  viewportX: number,
  containerWidth: number,
  zoom = 1,
  overscanPx = 400,
): { start: number; end: number } {
  const duration = clampBeatTimelineDurationMinutes(durationMinutes);
  const pxPerMinute = beatTimelinePxPerMinute(zoom);
  const start = Math.max(0, (-viewportX - overscanPx) / pxPerMinute);
  const end = Math.min(duration, (containerWidth - viewportX + overscanPx) / pxPerMinute);
  return { start, end };
}
