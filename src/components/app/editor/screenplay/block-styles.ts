import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Standard screenplay layout (Courier 12pt page width ~6in content). */
export const BLOCK_CLASS: Record<ScreenplayElementType, string> = {
  scene_heading:
    "mt-6 mb-2 uppercase font-semibold tracking-wide text-foreground",
  action: "mb-2 text-foreground",
  character: "mt-4 mb-0 text-center uppercase text-foreground",
  parenthetical: "mb-0 ml-[2.5in] mr-[2.5in] text-center text-foreground",
  dialogue: "mb-2 ml-[1.5in] mr-[1.5in] text-foreground",
  transition: "mt-4 mb-2 text-right uppercase text-foreground",
  shot: "mb-2 uppercase text-foreground",
  comment: "mb-2 text-muted-foreground italic",
  subtitle: "mb-2 text-center text-foreground",
  general: "mb-2 text-foreground",
  paragraph: "mb-2 text-foreground",
};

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
