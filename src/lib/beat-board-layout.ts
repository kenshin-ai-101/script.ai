import type { LoroBeat } from "@/lib/laper-loro";

export const BEAT_CARD_MIN_WIDTH = 92;
export const BEAT_TIMELINE_PX_PER_MIN = 26;
export const BEAT_TIMELINE_PADDING = 40;
export const BEAT_ARRANGEMENT_STRIP_HEIGHT = 168;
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

export function beatTimelineEndMinutes(beats: LoroBeat[]): number {
  if (beats.length === 0) return 20;
  const maxEnd = Math.max(...beats.map((b) => b.endTime ?? 0));
  const rounded = Math.ceil(maxEnd / 5) * 5;
  return Math.max(20, rounded + 5);
}

export function beatCardWidth(beat: LoroBeat): number {
  return Math.max(
    BEAT_CARD_MIN_WIDTH,
    Math.round(beatDurationMinutes(beat) * BEAT_TIMELINE_PX_PER_MIN),
  );
}

export function beatCardLeft(beat: LoroBeat): number {
  return BEAT_TIMELINE_PADDING + (beat.startTime ?? 0) * BEAT_TIMELINE_PX_PER_MIN;
}

export function beatCardLeftAtMinutes(minutes: number): number {
  return BEAT_TIMELINE_PADDING + minutes * BEAT_TIMELINE_PX_PER_MIN;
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

export function arrangementTimelineEndMinutes(beats: LoroBeat[]): number {
  const slots = beatsArrangementSlots(beats);
  if (slots.length === 0) return 20;
  const last = slots[slots.length - 1]!;
  const end = last.layoutStart + beatDurationMinutes(last.beat);
  const rounded = Math.ceil(end / 5) * 5;
  return Math.max(20, rounded + 5);
}

/** Zero-padded outline index — production uses 01, 02, … */
export function formatBeatOutlineIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export function beatTimelineWidth(totalMinutes: number): number {
  return BEAT_TIMELINE_PADDING * 2 + totalMinutes * BEAT_TIMELINE_PX_PER_MIN;
}

export function timelineTickMinutes(totalMinutes: number): number[] {
  const step = totalMinutes <= 30 ? 5 : totalMinutes <= 60 ? 10 : 15;
  const ticks: number[] = [];
  for (let m = 0; m <= totalMinutes; m += step) ticks.push(m);
  return ticks;
}
