import type { LoroBeat } from "@laper/loro";

export type ReplanBeatTimingStrategy = "equal" | "proportional";

const MIN_BEAT_DURATION = 0.5;

function roundBeatMinute(value: number): number {
  return Math.round(value * 10) / 10;
}

function beatDuration(beat: LoroBeat): number {
  const span = (beat.endTime ?? 0) - (beat.startTime ?? 0);
  return Math.max(MIN_BEAT_DURATION, roundBeatMinute(span));
}

/** Preserve order and durations while shifting beats forward so ranges never overlap. */
export function normalizeBeatTiming(beats: LoroBeat[]): LoroBeat[] {
  let cursor = 0;

  return beats.map((beat) => {
    const requestedStart = Math.max(0, beat.startTime ?? 0);
    const startTime = roundBeatMinute(Math.max(requestedStart, cursor));
    const endTime = roundBeatMinute(startTime + beatDuration(beat));
    cursor = endTime;
    return { ...beat, startTime, endTime };
  });
}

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
    const endTime = roundBeatMinute(cursor + duration);
    cursor += duration;
    return { ...beat, startTime, endTime };
  });
}
