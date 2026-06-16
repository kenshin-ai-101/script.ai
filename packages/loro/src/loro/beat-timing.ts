import type { LoroBeat } from "./schema";

export const MIN_BEAT_DURATION_MINUTES = 0.5;

export function roundBeatMinute(value: number): number {
  return Math.round(value * 10) / 10;
}

export function beatSpanMinutes(beat: LoroBeat): number {
  const span = (beat.endTime ?? 0) - (beat.startTime ?? 0);
  return Math.max(0, span);
}

export function beatDurationMinutes(beat: LoroBeat): number {
  return Math.max(MIN_BEAT_DURATION_MINUTES, roundBeatMinute(beatSpanMinutes(beat)));
}

/** True when beat ranges are contiguous in list order (touching or gapped, never overlapping). */
export function beatsHaveAdjacentOverlap(beats: LoroBeat[]): boolean {
  for (let i = 1; i < beats.length; i++) {
    const prevEnd = beats[i - 1]?.endTime ?? 0;
    const start = beats[i]?.startTime ?? 0;
    if (start < prevEnd - 1e-6) return true;
  }
  return false;
}

/**
 * Pack beats in list order so each start is at or after the previous end.
 * Preserves intentional gaps when a beat's requested start is later than the cursor.
 */
export function normalizeBeatTiming(beats: LoroBeat[]): LoroBeat[] {
  let cursor = 0;

  return beats.map((beat) => {
    const duration = beatDurationMinutes(beat);
    const requestedStart = Math.max(0, beat.startTime ?? 0);
    const startTime = roundBeatMinute(Math.max(requestedStart, cursor));
    const endTime = roundBeatMinute(startTime + duration);
    cursor = endTime;
    return { ...beat, startTime, endTime };
  });
}
