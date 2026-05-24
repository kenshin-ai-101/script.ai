import type { LoroBeat } from "@/lib/laper-loro";
import { clampBeatTimelineDurationMinutes } from "@/lib/beat-timeline-ruler";

export const BEAT_CARD_MIN_WIDTH = 92;
/** Production D(1) — 30px per minute at zoom 1. */
export const BEAT_TIMELINE_PX_PER_MIN = 30;
export const BEAT_TIMELINE_PADDING = 0;
/** Default timeline span when beats are short or absent (production se() fallback). */
export const BEAT_TIMELINE_DEFAULT_MINUTES = 120;
/** Maximum timeline span — 2 hours, matching production projectDuration. */
export const BEAT_TIMELINE_MAX_MINUTES = 120;
export const BEAT_ARRANGEMENT_STRIP_HEIGHT = 168;
export const BEAT_RULER_HEIGHT = 40;
export const BEAT_CANVAS_MIN_HEIGHT = 360;

/** Production beat header palette (cycles when beat.color is unset). */
export const BEAT_PALETTE = [
  "#1f5a42",
  "#c9a227",
  "#2d4a72",
  "#c45c26",
  "#3a7ca5",
  "#8b4049",
  "#6b7370",
  "#6b4c35",
  "#526c4b",
  "#7c5c8a",
  "#4a6fa5",
  "#9a6b4f",
] as const;

export function beatColor(beat: LoroBeat, index: number): string {
  const c = beat.color?.trim();
  if (c && /^#[0-9a-f]{6}$/i.test(c)) return c;
  return BEAT_PALETTE[index % BEAT_PALETTE.length]!;
}

export function beatDurationMinutes(beat: LoroBeat): number {
  const span = (beat.endTime ?? 0) - (beat.startTime ?? 0);
  return Math.max(0.5, span);
}

export function clampBeatTimelineSpanMinutes(minutes: number): number {
  if (minutes <= 0) return BEAT_TIMELINE_DEFAULT_MINUTES;
  return Math.min(
    BEAT_TIMELINE_MAX_MINUTES,
    Math.max(BEAT_TIMELINE_DEFAULT_MINUTES, Math.ceil(minutes)),
  );
}

export function beatTimelineEndMinutes(beats: LoroBeat[]): number {
  if (beats.length === 0) return BEAT_TIMELINE_DEFAULT_MINUTES;
  const maxEnd = Math.max(...beats.map((b) => b.endTime ?? 0));
  return clampBeatTimelineSpanMinutes(maxEnd);
}

export function beatCardWidth(beat: LoroBeat, zoom = 1): number {
  return Math.max(
    BEAT_CARD_MIN_WIDTH,
    Math.round(beatDurationMinutes(beat) * BEAT_TIMELINE_PX_PER_MIN * zoom),
  );
}

export function beatCardLeft(beat: LoroBeat, zoom = 1): number {
  return (
    BEAT_TIMELINE_PADDING + (beat.startTime ?? 0) * BEAT_TIMELINE_PX_PER_MIN * zoom
  );
}

export function beatCardLeftAtMinutes(minutes: number, zoom = 1): number {
  return BEAT_TIMELINE_PADDING + minutes * BEAT_TIMELINE_PX_PER_MIN * zoom;
}

export type BeatArrangementSlot = {
  beat: LoroBeat;
  layoutStart: number;
};

/** Pack beats in list order — no overlap on the arrangement strip. */
export function beatsArrangementSlots(beats: LoroBeat[]): BeatArrangementSlot[] {
  let cursor = 0;
  return beats.map((beat) => {
    const layoutStart = cursor;
    cursor += beatDurationMinutes(beat);
    return { beat, layoutStart };
  });
}

/** Timeline always spans 2h — production uses project.meta.projectDuration (default 120). */
export function arrangementTimelineEndMinutes(_beats: LoroBeat[]): number {
  return BEAT_TIMELINE_MAX_MINUTES;
}

/** Zero-padded outline index — production uses 01, 02, … */
export function formatBeatOutlineIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export function beatTimelineWidth(totalMinutes: number, zoom = 1): number {
  return (
    BEAT_TIMELINE_PADDING * 2 +
    clampBeatTimelineDurationMinutes(totalMinutes) * BEAT_TIMELINE_PX_PER_MIN * zoom
  );
}
