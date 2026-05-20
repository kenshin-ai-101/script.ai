"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Clapperboard,
  MessageSquare,
  Parentheses,
  Pilcrow,
  Text,
  User,
  Video,
} from "lucide-react";

import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Toolbar block types (production ClassicProject script format row). */
export const TOOLBAR_BLOCK_TYPES: ScreenplayElementType[] = [
  "scene_heading",
  "action",
  "character",
  "parenthetical",
  "dialogue",
  "transition",
  "shot",
];

export const BLOCK_ICONS: Record<ScreenplayElementType, LucideIcon> = {
  scene_heading: Clapperboard,
  action: Text,
  character: User,
  parenthetical: Parentheses,
  dialogue: MessageSquare,
  transition: ArrowRight,
  shot: Video,
  general: Pilcrow,
  paragraph: Pilcrow,
};
