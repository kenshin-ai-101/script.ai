import {
  SCENE_CARD_HEADER_HEIGHT,
  SCENE_CARD_HEIGHT,
  SCENE_CARD_WIDTH,
} from "@/lib/scene-board-layout";

const EDGE_INSET = 12;
const ROW_THRESHOLD = SCENE_CARD_HEADER_HEIGHT * 0.75;

function curve(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  tension = 0.45,
  lift = 0,
) {
  const dx = Math.max(72, Math.abs(endX - startX) * tension);
  return `M ${startX} ${startY} C ${startX + dx} ${startY + lift}, ${endX - dx} ${endY + lift}, ${endX} ${endY}`;
}

/** Orthogonal connector between scene cards (production board flow lines). */
export function sceneBoardConnectorPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string {
  const fromMidX = from.x + SCENE_CARD_WIDTH / 2;
  const toMidX = to.x + SCENE_CARD_WIDTH / 2;
  const rowDelta = to.y - from.y;
  const sameRow = Math.abs(rowDelta) < ROW_THRESHOLD;

  if (sameRow && to.x > from.x) {
    const startX = from.x + SCENE_CARD_WIDTH - EDGE_INSET;
    const startY = from.y + SCENE_CARD_HEIGHT - 18;
    const endX = to.x + EDGE_INSET;
    const endY = to.y + SCENE_CARD_HEIGHT - 18;

    return curve(startX, startY, endX, endY, 0.38, 30);
  }

  if (rowDelta > 0) {
    const startX = fromMidX;
    const startY = from.y + SCENE_CARD_HEIGHT - EDGE_INSET;
    const endX = toMidX;
    const endY = to.y + EDGE_INSET;
    const midY = startY + Math.max(24, Math.min(46, rowDelta * 0.2));

    if (to.x < from.x) {
      return [
        `M ${startX} ${startY}`,
        `C ${startX} ${midY}, ${startX - 36} ${midY}, ${startX - 72} ${midY}`,
        `L ${endX + 72} ${midY}`,
        `C ${endX + 36} ${midY}, ${endX} ${endY - 34}, ${endX} ${endY}`,
      ].join(" ");
    }

    return [
      `M ${startX} ${startY}`,
      `C ${startX} ${midY}, ${startX} ${midY}, ${(startX + endX) / 2} ${(startY + endY) / 2}`,
      `C ${endX} ${endY - 42}, ${endX} ${endY - 18}, ${endX} ${endY}`,
    ].join(" ");
  }

  if (to.x < from.x) {
    const startX = fromMidX;
    const startY = from.y + SCENE_CARD_HEIGHT - EDGE_INSET;
    const endX = toMidX;
    const endY = to.y + EDGE_INSET;
    const dropY = Math.max(startY, endY) + 72;

    return [
      `M ${startX} ${startY}`,
      `C ${startX} ${dropY}, ${endX} ${dropY}, ${endX} ${endY}`,
    ].join(" ");
  }

  return curve(
    from.x + SCENE_CARD_WIDTH - EDGE_INSET,
    from.y + SCENE_CARD_HEIGHT - 18,
    to.x + EDGE_INSET,
    to.y + SCENE_CARD_HEIGHT - 18,
    0.38,
    30,
  );
}
