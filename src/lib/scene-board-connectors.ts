import {
  SCENE_CARD_HEIGHT,
  SCENE_CARD_WIDTH,
} from "@/lib/scene-board-layout";

const EDGE_INSET = 12;
/** Allow slight vertical drift while still routing as a same-row straight segment. */
const ROW_THRESHOLD = 112;

/** Production scene-board edge stroke (ported from laper.ai bundle). */
export const SCENE_BOARD_CONNECTOR_STYLE = {
  stroke: "rgba(174, 184, 178, 0.42)",
  strokeWidth: 3.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
} as const;

type Point = { x: number; y: number };

export type SceneBoardConnectorBezier = {
  from: Point;
  to: Point;
  cp1: Point;
  cp2: Point;
};

/** Same-row segment — straight line (degenerate cubic for canvas pulse). */
function horizontalStraightBezier(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SceneBoardConnectorBezier {
  const from = { x: startX, y: startY };
  const to = { x: endX, y: endY };
  return {
    from,
    to,
    cp1: {
      x: startX + (endX - startX) / 3,
      y: startY + (endY - startY) / 3,
    },
    cp2: {
      x: startX + ((endX - startX) * 2) / 3,
      y: startY + ((endY - startY) * 2) / 3,
    },
  };
}

/** Smooth vertical / wrap cubic — no straight `L` segments (production flow). */
function verticalFlowBezier(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SceneBoardConnectorBezier {
  const rowDelta = endY - startY;
  const dropY =
    Math.max(startY, endY) +
    Math.max(52, Math.min(88, Math.abs(rowDelta) * 0.22));

  if (endX < startX - 8) {
    return {
      from: { x: startX, y: startY },
      to: { x: endX, y: endY },
      cp1: { x: startX, y: dropY },
      cp2: { x: endX, y: dropY },
    };
  }

  const midY = startY + rowDelta * 0.42;
  return {
    from: { x: startX, y: startY },
    to: { x: endX, y: endY },
    cp1: { x: startX, y: midY },
    cp2: { x: endX, y: midY },
  };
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
 * Cubic anchors for sequential scene-board flow lines.
 * Same row: straight segment along card bottoms; wrap: smooth S under the gap.
 */
export function sceneBoardConnectorBezier(
  from: Point,
  to: Point,
): SceneBoardConnectorBezier {
  const { from: start, to: end } = flowAnchors(from, to);
  const rowDelta = end.y - start.y;
  const sameRow = Math.abs(rowDelta) < ROW_THRESHOLD;

  if (sameRow && end.x > start.x) {
    return horizontalStraightBezier(start.x, start.y, end.x, end.y);
  }

  return verticalFlowBezier(start.x, start.y, end.x, end.y);
}

/** SVG path string (static fallback / tests). */
export function sceneBoardConnectorPath(from: Point, to: Point): string {
  const { from: p0, to: p1, cp1, cp2 } = sceneBoardConnectorBezier(from, to);
  return `M ${p0.x} ${p0.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${p1.x} ${p1.y}`;
}
