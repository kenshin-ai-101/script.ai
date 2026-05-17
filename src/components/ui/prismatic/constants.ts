/** Default config from laper.ai `aU` (PrismaticEffect) */
export const LAPER_PRISMATIC_COLORS = [
  "#1a4a35",
  "#0FA958",
  "#2D6A4F",
  "#22c55e",
  "#166534",
  "#15803d",
] as const;

export const LAPER_PRISMATIC_DEFAULTS = {
  intensity: 15,
  speed: 0.4,
  animationType: "rotate3d" as const,
  colors: [...LAPER_PRISMATIC_COLORS],
  distort: 30,
  rayCount: 18,
  mixBlendMode: "normal" as const,
  performanceMode: "high" as const,
  noiseAmount: 0.8,
};
