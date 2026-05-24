import {
  SCENE_CARD_HEIGHT,
  SCENE_CARD_WIDTH,
} from "@/lib/scene-board-layout";

const EDGE_INSET = 12;
/** Allow slight vertical drift while still routing as a horizontal arc (production). */
const ROW_THRESHOLD = 112;

/** Production scene-board edge stroke (ported from laper.ai bundle). */
export const SCENE_BOARD_CONNECTOR_STYLE = {
  stroke: "#aeb8b2",
  strokeWidth: 3.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  opacity: 0.42,
} as const;

type Point = { x: number; y: number };

/** Shallow horizontal cubic — same-row flow with a visible upward bow. */
function horizontalFlowCurve(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
) {
  const span = Math.abs(endX - startX);
  const tension = 0.38;
  const lift = Math.min(34, Math.max(20, span * 0.085));
  const dx = Math.max(72, span * tension);
  return `M ${startX} ${startY} C ${startX + dx} ${startY + lift}, ${endX - dx} ${endY + lift}, ${endX} ${endY}`;
}

/** Smooth vertical / wrap cubic — no straight `L` segments (production flow). */
function verticalFlowCurve(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
) {
  const rowDelta = endY - startY;
  const dropY =
    Math.max(startY, endY) +
    Math.max(52, Math.min(88, Math.abs(rowDelta) * 0.22));

  if (endX < startX - 8) {
    return `M ${startX} ${startY} C ${startX} ${dropY}, ${endX} ${dropY}, ${endX} ${endY}`;
  }

  const midY = startY + rowDelta * 0.42;
  return `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;
}

function flowAnchors(
  from: Point,
  to: Point,
): { from: Point; to: Point } {
  const fromMidX = from.x + SCENE_CARD_WIDTH / 2;
  const toMidX = to.x + SCENE_CARD_WIDTH / 2;
  const rowDelta = to.y - from.y;
  const sameRow = Math.abs(rowDelta) < ROW_THRESHOLD;
  const flowY = from.y + SCENE_CARD_HEIGHT - 18;

  if (sameRow && to.x > from.x) {
    return {
      from: { x: from.x + SCENE_CARD_WIDTH - EDGE_INSET, y: flowY },
      to: { x: to.x + EDGE_INSET, y: to.y + SCENE_CARD_HEIGHT - 18 },
    };
  }

  if (rowDelta > 0) {
    return {
      from: { x: fromMidX, y: from.y + SCENE_CARD_HEIGHT - EDGE_INSET },
      to: { x: toMidX, y: to.y + EDGE_INSET },
    };
  }

  return {
    from: { x: from.x + SCENE_CARD_WIDTH - EDGE_INSET, y: flowY },
    to: { x: to.x + EDGE_INSET, y: to.y + SCENE_CARD_HEIGHT - 18 },
  };
}

/**
 * SVG path for sequential scene-board flow lines (production board).
 * Same row: shallow upward arc along card bottoms; wrap: smooth S under the gap.
 */
export function sceneBoardConnectorPath(
  from: Point,
  to: Point,
): string {
  const { from: start, to: end } = flowAnchors(from, to);
  const rowDelta = to.y - from.y;
  const sameRow = Math.abs(rowDelta) < ROW_THRESHOLD;

  if (sameRow && to.x > from.x) {
    return horizontalFlowCurve(start.x, start.y, end.x, end.y);
  }

  return verticalFlowCurve(start.x, start.y, end.x, end.y);
}
