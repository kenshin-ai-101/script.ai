import type { LoroBeat } from "@/lib/laper-loro";
import { normalizeBeatTiming } from "@/lib/laper-loro";
import {
  BEAT_TIMELINE_MAX_MINUTES,
  beatDurationMinutes,
} from "@/lib/beat-board-layout";
import {
  snapBeatTimelineDeltaMinutes,
  snapBeatTimelineMinutes,
} from "@/lib/beat-timeline-drag";

export type ReplanBeatTimingStrategy = "equal" | "proportional";

export { normalizeBeatTiming };

const MIN_BEAT_DURATION = 0.5;

export function currentBeatTimelineDurationMinutes(beats: LoroBeat[]): number {
  if (beats.length === 0) return 1;
  return Math.max(
    1,
    beats.reduce((total, beat) => total + beatDurationMinutes(beat), 0),
  );
}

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
    currentBeatTimelineDurationMinutes(beats);
  return replanBeatTiming(
    ordered,
    Math.min(runtime, BEAT_TIMELINE_MAX_MINUTES),
    strategy,
  );
}

/** Reassign startTime/endTime (minutes) for ordered beats within total runtime. */
export function replanBeatTiming(
  beats: LoroBeat[],
  totalMinutes: number,
  strategy: ReplanBeatTimingStrategy = "proportional",
): LoroBeat[] {
  const n = beats.length;
  if (n === 0) return [];
  const total = Math.max(
    1,
    Math.min(totalMinutes, BEAT_TIMELINE_MAX_MINUTES),
  );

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
    cursor = endTime;
    return { ...beat, startTime, endTime };
  });
}

/** Pack beats contiguously using explicit per-beat durations (minutes). */
export function repackBeatsWithDurations(
  beats: LoroBeat[],
  durations: number[],
  snap = true,
): LoroBeat[] {
  let cursor = 0;
  return beats.map((beat, index) => {
    const raw = durations[index] ?? MIN_BEAT_DURATION;
    const duration = Math.max(
      MIN_BEAT_DURATION,
      snap ? snapBeatTimelineMinutes(raw) : raw,
    );
    const startTime = snap
      ? Math.round(cursor * 10) / 10
      : Math.round(cursor * 100) / 100;
    const endTime = snap
      ? Math.round((cursor + duration) * 10) / 10
      : Math.round((cursor + duration) * 100) / 100;
    cursor = endTime;
    return { ...beat, startTime, endTime };
  });
}

export type BeatResizeEdge = "left" | "right";

export type ResizeBeatFromDragOptions = {
  /** Snap to 0.5-minute steps (default true — use false for live drag preview). */
  snap?: boolean;
};

function transferDurationBetween(
  durations: number[],
  fromIndex: number,
  toIndex: number,
  amount: number,
): number {
  if (amount <= 0) return 0;
  const maxTransfer = Math.min(
    amount,
    durations[fromIndex]! - MIN_BEAT_DURATION,
  );
  if (maxTransfer <= 0) return 0;
  durations[fromIndex]! -= maxTransfer;
  durations[toIndex]! += maxTransfer;
  return maxTransfer;
}

/** Apply cumulative horizontal drag (minutes) to resize one beat on the arrangement strip. */
export function resizeBeatFromDrag(
  beats: LoroBeat[],
  beatId: string,
  edge: BeatResizeEdge,
  deltaMinutesRaw: number,
  options: ResizeBeatFromDragOptions = {},
): LoroBeat[] {
  const snap = options.snap ?? true;
  const index = beats.findIndex((beat) => beat.id === beatId);
  if (index < 0) return beats;

  const delta = snap
    ? snapBeatTimelineDeltaMinutes(deltaMinutesRaw)
    : deltaMinutesRaw;
  if (Math.abs(delta) < (snap ? 0.25 : 0.001)) return beats;

  const durations = beats.map((beat) => beatDurationMinutes(beat));

  if (edge === "right") {
    if (index < beats.length - 1) {
      if (delta > 0) {
        transferDurationBetween(durations, index + 1, index, delta);
      } else {
        transferDurationBetween(durations, index, index + 1, -delta);
      }
    } else {
      durations[index] = Math.max(MIN_BEAT_DURATION, durations[index]! + delta);
    }
  } else if (index === 0) {
    durations[0] = Math.max(MIN_BEAT_DURATION, durations[0]! - delta);
  } else if (delta > 0) {
    transferDurationBetween(durations, index, index - 1, delta);
  } else {
    transferDurationBetween(durations, index - 1, index, -delta);
  }

  return repackBeatsWithDurations(beats, durations, snap);
}
