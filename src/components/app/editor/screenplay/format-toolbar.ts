import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Production floating script format bar (dark pill + moss active state). */
export const FORMAT_TOOLBAR_BAR_BG = "#2c312e";
export const FORMAT_TOOLBAR_ACTIVE_BG = "#526c4b";

/** Production FormatBar maps toolbar ids to Slate node types. */
export const FORMAT_TOOLBAR_ID_BY_TYPE: Record<ScreenplayElementType, string> = {
  scene_heading: "scene",
  action: "action",
  character: "character",
  parenthetical: "parenthetical",
  dialogue: "dialogue",
  transition: "transition",
  shot: "shot",
  comment: "comment",
  subtitle: "subtitle",
  general: "action",
  paragraph: "action",
};

export const FORMAT_TYPE_BY_TOOLBAR_ID: Record<string, ScreenplayElementType> = {
  scene: "scene_heading",
  action: "action",
  character: "character",
  parenthetical: "parenthetical",
  dialogue: "dialogue",
  transition: "transition",
  comment: "comment",
  subtitle: "subtitle",
};
