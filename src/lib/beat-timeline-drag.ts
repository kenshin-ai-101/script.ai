import { BEAT_TIMELINE_PX_PER_MIN } from "@/lib/beat-board-layout";

/** Snap timeline drag to half-minute increments (production feel). */
export function snapBeatTimelineMinutes(minutes: number): number {
  return Math.max(0, Math.round(minutes * 2) / 2);
}

/** Snap a relative drag delta while preserving direction. */
export function snapBeatTimelineDeltaMinutes(minutes: number): number {
  return Math.round(minutes * 2) / 2;
}

export function beatStartFromDragDelta(
  originStartMinutes: number,
  deltaPx: number,
): number {
  const deltaMinutes = deltaPx / BEAT_TIMELINE_PX_PER_MIN;
  return snapBeatTimelineMinutes(originStartMinutes + deltaMinutes);
}
