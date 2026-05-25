import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Base block class shared by all screenplay elements (production gt). */
export const BLOCK_BASE = "w-full leading-[1.8] my-0.5 py-0 relative";

/** Slate-selectable wrapper used for scene heading / character blocks (production rn). */
export const BLOCK_SELECTABLE = `${BLOCK_BASE} slate-selectable`;

/** Tab-cycle order (production script toolbar). */
export const BLOCK_CYCLE: ScreenplayElementType[] = [
  "scene_heading",
  "action",
  "character",
  "parenthetical",
  "dialogue",
  "transition",
  "comment",
  "subtitle",
];
