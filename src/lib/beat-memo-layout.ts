import { BEAT_TIMELINE_PX_PER_MIN } from "@/lib/beat-board-layout";
import type { LoroInspirationCard } from "@/lib/laper-loro";

export const MEMO_CARD_WIDTH = 240;
export const MEMO_CARD_MIN_HEIGHT = 132;
/** Y of timestamp anchor inside the memo canvas (below ruler seam). */
export const MEMO_TIMESTAMP_ANCHOR_Y = 36;
export const MEMO_TIMESTAMP_HANDLE_TOP = 28;

export type MemoCardLayout = {
  cardId: string;
  left: number;
  top: number;
  width: number;
  height: number;
  timestamp: number;
  anchorX: number;
  anchorY: number;
};

export function memoCardPosition(
  card: LoroInspirationCard,
  trackWidth: number,
  memoIndex = 0,
): { left: number; top: number } {
  const left = Math.max(
    8,
    Math.min(
      trackWidth - MEMO_CARD_WIDTH - 8,
      card.x ??
        card.timestamp * BEAT_TIMELINE_PX_PER_MIN + memoIndex * 18,
    ),
  );
  const top = Math.max(
    MEMO_TIMESTAMP_ANCHOR_Y + 24,
    (card.y ?? 60) + memoIndex * (MEMO_CARD_MIN_HEIGHT + 10),
  );
  return { left, top };
}

export function memoTimestampX(timestamp: number): number {
  return timestamp * BEAT_TIMELINE_PX_PER_MIN;
}

export function memoCardLayouts(
  cards: LoroInspirationCard[],
  trackWidth: number,
  overrides?: Record<string, Partial<Pick<LoroInspirationCard, "x" | "y" | "timestamp">>>,
): MemoCardLayout[] {
  return cards.flatMap((card) => {
    const patch = overrides?.[card.id];
    const merged = {
      ...card,
      x: patch?.x ?? card.x,
      y: patch?.y ?? card.y,
      timestamp: patch?.timestamp ?? card.timestamp,
    };
    const { left, top } = memoCardPosition(merged, trackWidth);
    const timestamp = merged.timestamp ?? 0;
    return {
      cardId: card.id,
      left,
      top,
      width: MEMO_CARD_WIDTH,
      height: MEMO_CARD_MIN_HEIGHT,
      timestamp,
      anchorX: memoTimestampX(timestamp),
      anchorY: MEMO_TIMESTAMP_ANCHOR_Y,
    };
  });
}

export function hashPhaseSeed(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 1200);
}
