import type { LoroBeat } from "@laper/loro";

export type ReplanBeatTimingStrategy = "equal" | "proportional";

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
    const duration = Math.max(0.5, Math.round(share * 10) / 10);
    const startTime = Math.round(cursor * 10) / 10;
    const endTime = Math.round((cursor + duration) * 10) / 10;
    cursor += duration;
    return { ...beat, startTime, endTime };
  });
}
