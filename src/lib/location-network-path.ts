/** Rounded-rect SVG path centered at origin (production `I` in index-p2R6Cu07.js). */
export function locationNetworkNodePath(
  width: number,
  height: number,
  radius: number,
) {
  const halfW = width / 2;
  const halfH = height / 2;
  const r = Math.min(radius, halfW, halfH);
  const c = 0.72 * r;

  return [
    `M ${-halfW + r} ${-halfH}`,
    `L ${halfW - r} ${-halfH}`,
    `C ${halfW - r + c} ${-halfH}, ${halfW} ${-halfH + r - c}, ${halfW} ${-halfH + r}`,
    `L ${halfW} ${halfH - r}`,
    `C ${halfW} ${halfH - r + c}, ${halfW - r + c} ${halfH}, ${halfW - r} ${halfH}`,
    `L ${-halfW + r} ${halfH}`,
    `C ${-halfW + r - c} ${halfH}, ${-halfW} ${halfH - r + c}, ${-halfW} ${halfH - r}`,
    `L ${-halfW} ${-halfH + r}`,
    `C ${-halfW} ${-halfH + r - c}, ${-halfW + r - c} ${-halfH}, ${-halfW + r} ${-halfH}`,
    "Z",
  ].join(" ");
}

export const LOCATION_NETWORK_LOCATION = {
  width: 168,
  height: 72,
  radius: 16,
} as const;

export const LOCATION_NETWORK_GROUP = {
  width: 120,
  height: 48,
  radius: 12,
} as const;
