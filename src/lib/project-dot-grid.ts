import type { ProximityDotGridProps } from "@/components/ui/ProximityDotGrid";

/** Canvas boards (characters, props, locations) — #f7f8f7. */
export const PROJECT_CANVAS_DOT_GRID_BG = "#f7f8f7";

/** Timeline / scene boards — #fbfcfc. */
export const PROJECT_TIMELINE_DOT_GRID_BG = "#fbfcfc";

/** Punched-paper list — slightly cooler gray. */
export const PROJECT_PAPER_DOT_GRID_BG = "#f3f5f4";

/** Default proximity highlight for production /app canvases. */
export const PROJECT_CANVAS_DOT_GRID = {
  dotSize: 2.5,
  gap: 14,
  zoom: 1,
  baseColor: "#c5cec8",
  activeColor: "#526c4b",
  proximity: 150,
} as const satisfies Pick<
  ProximityDotGridProps,
  "dotSize" | "gap" | "zoom" | "baseColor" | "activeColor" | "proximity"
>;

export const PROJECT_TIMELINE_DOT_GRID = {
  ...PROJECT_CANVAS_DOT_GRID,
  baseColor: "#c0cbc4",
} as const satisfies Pick<
  ProximityDotGridProps,
  "dotSize" | "gap" | "zoom" | "baseColor" | "activeColor" | "proximity"
>;

export const PROJECT_PAPER_DOT_GRID = {
  ...PROJECT_CANVAS_DOT_GRID,
  gap: 16,
  baseColor: "#c8d2cb",
} as const satisfies Pick<
  ProximityDotGridProps,
  "dotSize" | "gap" | "zoom" | "baseColor" | "activeColor" | "proximity"
>;

/** Assets generate canvas — theme background, neutral dots. */
export const PROJECT_ASSETS_DOT_GRID = {
  ...PROJECT_CANVAS_DOT_GRID,
  gap: 18,
  baseColor: "#d4d4d8",
} as const satisfies Pick<
  ProximityDotGridProps,
  "dotSize" | "gap" | "zoom" | "baseColor" | "activeColor" | "proximity"
>;
