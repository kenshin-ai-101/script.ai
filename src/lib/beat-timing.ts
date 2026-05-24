import type { LoroBeat } from "@/lib/laper-loro";
import { beatDurationMinutes } from "@/lib/beat-board-layout";
import { snapBeatTimelineMinutes } from "@/lib/beat-timeline-drag";

export type ReplanBeatTimingStrategy = "equal" | "proportional";

const MIN_BEAT_DURATION = 0.5;

/** Default timing when appending a beat (not shown in the modal). */
export function timingForNewBeat(beats: LoroBeat[]): {
  startTime: number;
  endTime: number;
} {
  const last = beats[beats.length - 1];
  const start = last?.endTime ?? 0;
  return { startTime: start, endTime: start + 5 };
}

export function swapBeatOrderIds(beatIds: string[], beatId: string): string[] {
  const index = beatIds.indexOf(beatId);
  if (index < 0 || index >= beatIds.length - 1) return beatIds;
  const next = [...beatIds];
  [next[index], next[index + 1]] = [next[index + 1]!, next[index]!];
  return next;
}

export function reorderBeatIds(
  beatIds: string[],
  activeId: string,
  overId: string,
): string[] {
  const from = beatIds.indexOf(activeId);
  const to = beatIds.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return beatIds;
  const next = [...beatIds];
  next.splice(from, 1);
  next.splice(to, 0, activeId);
  return next;
}

/** Reorder beats then re-pack contiguous start/end times. */
export function replanBeatOrderTiming(
  beats: LoroBeat[],
  orderedIds: string[],
  totalMinutes?: number,
  strategy: ReplanBeatTimingStrategy = "proportional",
): LoroBeat[] {
  const byId = new Map(beats.map((beat) => [beat.id, beat]));
  const ordered = orderedIds
    .map((id) => byId.get(id))
    .filter((beat): beat is LoroBeat => !!beat);
  const runtime =
    totalMinutes ??
    Math.max(...beats.map((beat) => beat.endTime ?? 0), 20);
  return replanBeatTiming(ordered, runtime, strategy);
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
      strategy === "equal" ? total / n : (weights[i]! / weightSum) * total;
    const duration = Math.max(0.5, Math.round(share * 10) / 10);
    const startTime = Math.round(cursor * 10) / 10;
    const endTime = Math.round((cursor + duration) * 10) / 10;
    cursor += duration;
    return { ...beat, startTime, endTime };
  });
}

/** Pack beats contiguously using explicit per-beat durations (minutes). */
export function repackBeatsWithDurations(
  beats: LoroBeat[],
  durations: number[],
): LoroBeat[] {
  let cursor = 0;
  return beats.map((beat, index) => {
    const duration = Math.max(
      MIN_BEAT_DURATION,
      snapBeatTimelineMinutes(durations[index] ?? MIN_BEAT_DURATION),
    );
    const startTime = Math.round(cursor * 10) / 10;
    const endTime = Math.round((cursor + duration) * 10) / 10;
    cursor += duration;
    return { ...beat, startTime, endTime };
  });
}

export type BeatResizeEdge = "left" | "right";

/** Apply cumulative horizontal drag (minutes) to resize one beat on the arrangement strip. */
export function resizeBeatFromDrag(
  beats: LoroBeat[],
  beatId: string,
  edge: BeatResizeEdge,
  deltaMinutesRaw: number,
): LoroBeat[] {
  const index = beats.findIndex((beat) => beat.id === beatId);
  if (index < 0) return beats;

  const delta = snapBeatTimelineMinutes(deltaMinutesRaw);
  if (delta === 0) return beats;

  const durations = beats.map((beat) => beatDurationMinutes(beat));

  if (edge === "right") {
    const next = durations[index]! + delta;
    if (next < MIN_BEAT_DURATION) return beats;
    durations[index] = next;
  } else if (index === 0) {
    const next = durations[0]! - delta;
    if (next < MIN_BEAT_DURATION) return beats;
    durations[0] = next;
  } else if (delta > 0) {
    const transfer = Math.min(delta, durations[index]! - MIN_BEAT_DURATION);
    if (transfer <= 0) return beats;
    durations[index]! -= transfer;
    durations[index - 1]! += transfer;
  } else {
    const transfer = Math.min(
      -delta,
      durations[index - 1]! - MIN_BEAT_DURATION,
    );
    if (transfer <= 0) return beats;
    durations[index]! += transfer;
    durations[index - 1]! -= transfer;
  }

  return repackBeatsWithDurations(beats, durations);
}
