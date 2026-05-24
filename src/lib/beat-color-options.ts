/** Named beat colors — aligned with production palette picker. */
export const BEAT_COLOR_OPTIONS = [
  { label: "Deep Teal", hex: "#1f5a42" },
  { label: "Golden Ochre", hex: "#c9a227" },
  { label: "Slate Blue", hex: "#2d4a72" },
  { label: "Burnt Orange", hex: "#c45c26" },
  { label: "Sky Blue", hex: "#3a7ca5" },
  { label: "Rosewood", hex: "#8b4049" },
  { label: "Stone Gray", hex: "#6b7370" },
  { label: "Umber", hex: "#6b4c35" },
  { label: "Moss Green", hex: "#526c4b" },
  { label: "Plum", hex: "#7c5c8a" },
  { label: "Steel Blue", hex: "#4a6fa5" },
  { label: "Copper", hex: "#9a6b4f" },
] as const;

export function beatColorOptionForHex(hex: string | undefined) {
  const normalized = hex?.trim().toLowerCase();
  if (!normalized) return BEAT_COLOR_OPTIONS[0];
  return (
    BEAT_COLOR_OPTIONS.find((option) => option.hex.toLowerCase() === normalized) ??
    BEAT_COLOR_OPTIONS[0]
  );
}

export function defaultBeatColorHex(beatCount: number): string {
  return BEAT_COLOR_OPTIONS[beatCount % BEAT_COLOR_OPTIONS.length]!.hex;
}
