/** Production entity theme palette (`ro` in laper.ai bundle). */
export const ENTITY_THEME_COLORS = [
  { hex: "#1a4a35", i18nKey: "racing_green" },
  { hex: "#0d3d2a", i18nKey: "british_green" },
  { hex: "#2d6b4f", i18nKey: "emerald_forest" },
  { hex: "#3d8b68", i18nKey: "jade_green" },
  { hex: "#00A78E", i18nKey: "tiffany_cyan" },
  { hex: "#00897B", i18nKey: "persian_green" },
  { hex: "#006B5A", i18nKey: "deep_teal" },
  { hex: "#004D40", i18nKey: "midnight_teal" },
  { hex: "#2E7D32", i18nKey: "grass_green" },
  { hex: "#388E3C", i18nKey: "spring_green" },
  { hex: "#4B5320", i18nKey: "military_olive" },
  { hex: "#6B8E23", i18nKey: "olive_drab" },
  { hex: "#FFD700", i18nKey: "oscar_gold" },
  { hex: "#F4A300", i18nKey: "amber_gold" },
  { hex: "#E65100", i18nKey: "burnt_orange" },
  { hex: "#BF6A00", i18nKey: "copper_rust" },
  { hex: "#5E35B1", i18nKey: "royal_purple" },
  { hex: "#4527A0", i18nKey: "deep_violet" },
  { hex: "#7B1FA2", i18nKey: "magic_purple" },
  { hex: "#6A1B9A", i18nKey: "orchid_purple" },
  { hex: "#C2185B", i18nKey: "rose_red" },
  { hex: "#AD1457", i18nKey: "cerise" },
  { hex: "#880E4F", i18nKey: "burgundy_rose" },
  { hex: "#D81B60", i18nKey: "fuchsia_pink" },
  { hex: "#C62828", i18nKey: "ferrari_red" },
  { hex: "#B71C1C", i18nKey: "crimson_blood" },
  { hex: "#D32F2F", i18nKey: "signal_red" },
  { hex: "#E53935", i18nKey: "scarlet" },
  { hex: "#1565C0", i18nKey: "cobalt_blue" },
  { hex: "#0D47A1", i18nKey: "sapphire_blue" },
  { hex: "#1976D2", i18nKey: "ocean_blue" },
  { hex: "#0277BD", i18nKey: "cerulean" },
  { hex: "#3F51B5", i18nKey: "indigo_blue" },
  { hex: "#2C3E35", i18nKey: "slate_forest" },
  { hex: "#3E524A", i18nKey: "charcoal_green" },
  { hex: "#566E62", i18nKey: "sage_gray" },
  { hex: "#78948A", i18nKey: "lichen_gray" },
] as const;

export type EntityThemeColorKey = (typeof ENTITY_THEME_COLORS)[number]["i18nKey"];

export const ENTITY_THEME_COLOR_HEXES = ENTITY_THEME_COLORS.map((c) => c.hex);

export function findThemeColorByHex(hex: string) {
  const normalized = hex.trim().toLowerCase();
  return (
    ENTITY_THEME_COLORS.find((entry) => entry.hex.toLowerCase() === normalized) ??
    null
  );
}

export function buildHoneycombPositions(count: number) {
  const positions: { x: number; y: number; ring: number }[] = [];
  const sqrt3 = Math.sqrt(3);
  const axialToPixel = (q: number, r: number) => ({
    x: 1.5 * q * 18,
    y: 18 * (r * sqrt3 + q * (sqrt3 / 2)),
  });

  positions.push({ ...axialToPixel(0, 0), ring: 0 });
  if (count === 1) return positions;

  const directions = [
    { dq: 1, dr: 0 },
    { dq: 0, dr: 1 },
    { dq: -1, dr: 1 },
    { dq: -1, dr: 0 },
    { dq: 0, dr: -1 },
    { dq: 1, dr: -1 },
  ];

  let ring = 1;
  let placed = 1;
  while (placed < count) {
    let q = 0;
    let r = -ring;
    for (let side = 0; side < 6 && placed < count; side++) {
      for (let step = 0; step < ring && placed < count; step++) {
        positions.push({ ...axialToPixel(q, r), ring });
        placed++;
        q += directions[side]!.dq;
        r += directions[side]!.dr;
      }
    }
    ring++;
  }

  return positions;
}

function hashUnit(seed: number) {
  let value = seed + 1831565813;
  value = Math.imul(value ^ (value >>> 15), 1 | value);
  value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function fnv1aHex(hex: string) {
  let hash = 2166136261;
  for (let i = 0; i < hex.length; i++) {
    hash = Math.imul(hash ^ hex.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

export function honeycombBreatheStyle(hex: string) {
  const seed = fnv1aHex(hex);
  const a = hashUnit(seed);
  const b = hashUnit(seed + 1);
  const c = hashUnit(seed + 2);
  return {
    duration: (2.8 + 2.2 * a).toFixed(3),
    delay: (-4 * b).toFixed(3),
    minScale: (0.94 + 0.03 * c).toFixed(3),
  };
}

export function honeycombLensSize(positions: { x: number; y: number }[]) {
  const xs = positions.map((p) => Math.abs(p.x));
  const ys = positions.map((p) => Math.abs(p.y));
  const width = 2 * Math.max(...xs, 0) + 60;
  const height = 2 * Math.max(...ys, 0) + 60;
  return Math.max(width, height);
}

export function honeycombConicGradient() {
  const stops = ENTITY_THEME_COLORS.map((color, index) => {
    const percent = (index / ENTITY_THEME_COLORS.length) * 100;
    return `${color.hex} ${percent}%`;
  });
  stops.push(`${ENTITY_THEME_COLORS[0]!.hex} 100%`);
  return `conic-gradient(from 0deg, ${stops.join(", ")})`;
}

export function honeycombColorGlow(hex: string) {
  return `0 0 12px 3px ${hex}66, 0 0 6px 1.5px ${hex}44`;
}
