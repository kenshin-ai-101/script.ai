export {
  MIN_BEAT_DURATION_MINUTES as MIN_BEAT_DURATION,
  beatDurationMinutes,
  normalizeBeatTiming,
  roundBeatMinute,
} from "@laper/loro";

export type { LoroBeat } from "@laper/loro";

export type ReplanBeatTimingStrategy = "equal" | "proportional";

import type { LoroBeat } from "@laper/loro";
import {
  MIN_BEAT_DURATION_MINUTES,
  normalizeBeatTiming,
  roundBeatMinute,
} from "@laper/loro";

const MIN_BEAT_DURATION = MIN_BEAT_DURATION_MINUTES;

/** Reassign startTime/endTime (minutes) for ordered beats within total runtime. */
export function replanBeatTiming(
  beats: LoroBeat[],
  totalMinutes: number,
  strategy: ReplanBeatTimingStrategy = "proportional",
): LoroBeat[] {
  const n = beats.length;
  if (n === 0) return [];
  const total = Math.max(1, totalMinutes);

  const weights = beats.map((b) => {
    const span = Math.max(0, (b.endTime ?? 0) - (b.startTime ?? 0));
    if (span > 0) return span;
    const desc = (b.description ?? "").trim().length;
    return desc > 0 ? desc : 1;
  });

  const weightSum = weights.reduce((a, w) => a + w, 0) || n;
  let cursor = 0;

  return beats.map((beat, i) => {
    const share =
      strategy === "equal"
        ? total / n
        : (weights[i]! / weightSum) * total;
    const duration = Math.max(MIN_BEAT_DURATION, roundBeatMinute(share));
    const startTime = roundBeatMinute(cursor);
    const endTime = roundBeatMinute(startTime + duration);
    cursor = endTime;
    return { ...beat, startTime, endTime };
  });
}

/** Normalize after replan so rounding never leaves adjacent overlap. */
export function replanBeatTimingNormalized(
  beats: LoroBeat[],
  totalMinutes: number,
  strategy: ReplanBeatTimingStrategy = "proportional",
): LoroBeat[] {
  return normalizeBeatTiming(replanBeatTiming(beats, totalMinutes, strategy));
}
