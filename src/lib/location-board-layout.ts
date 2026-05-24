import type { LoroLocation, LoroLocationGroup } from "@/lib/laper-loro";

/** Production location board card width (15rem). */
export const LOCATION_CARD_WIDTH = 240;
/** Approximate rendered card height including actions. */
export const LOCATION_CARD_HEIGHT = 320;
export const LOCATION_GROUP_WIDTH = 180;
export const LOCATION_GROUP_HEIGHT = 240;

const COLS = 4;
const PAD_X = 120;
const PAD_Y = 120;
const GAP_X = 48;
const GAP_Y = 56;
const GROUP_ROW_OFFSET = 420;

export function locationBoardPosition(
  location: LoroLocation,
  index: number,
): { x: number; y: number } {
  if (location.x != null && location.y != null) {
    return { x: location.x, y: location.y };
  }
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: PAD_X + col * (LOCATION_CARD_WIDTH + GAP_X),
    y: PAD_Y + row * (LOCATION_CARD_HEIGHT + GAP_Y),
  };
}

export function locationGroupBoardPosition(
  group: LoroLocationGroup,
  index: number,
): { x: number; y: number } {
  if (group.x != null && group.y != null) {
    return { x: group.x, y: group.y };
  }
  return {
    x: PAD_X + index * (LOCATION_GROUP_WIDTH + GAP_X),
    y: PAD_Y + GROUP_ROW_OFFSET,
  };
}

export function locationBoardCanvasSize(
  locationPositions: { x: number; y: number }[],
  groupPositions: { x: number; y: number }[] = [],
) {
  const all = [
    ...locationPositions.map((p) => ({
      w: LOCATION_CARD_WIDTH,
      h: LOCATION_CARD_HEIGHT,
      ...p,
    })),
    ...groupPositions.map((p) => ({
      w: LOCATION_GROUP_WIDTH,
      h: LOCATION_GROUP_HEIGHT,
      ...p,
    })),
  ];
  const width = Math.max(
    960,
    ...all.map((item) => item.x + item.w + PAD_X),
  );
  const height = Math.max(
    640,
    ...all.map((item) => item.y + item.h + PAD_Y),
  );
  return { width, height };
}

export function locationGroupLinkPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const x1 = from.x + LOCATION_CARD_WIDTH / 2;
  const y1 = from.y + LOCATION_CARD_HEIGHT * 0.35;
  const x2 = to.x + LOCATION_GROUP_WIDTH / 2;
  const y2 = to.y + LOCATION_GROUP_HEIGHT * 0.2;
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}
