/** Screenplay block kinds aligned with production Plate schema. */
export const SCREENPLAY_BLOCK_TYPES = [
  "scene_heading",
  "action",
  "character",
  "dialogue",
  "parenthetical",
  "transition",
  "shot",
  "comment",
  "subtitle",
  "general",
] as const;

export type ScreenplayBlockType = (typeof SCREENPLAY_BLOCK_TYPES)[number];
