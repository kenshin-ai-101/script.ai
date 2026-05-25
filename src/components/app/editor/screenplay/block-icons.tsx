"use client";

import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowRight,
  Captions,
  Clapperboard,
  MessageSquare,
  MessageSquareText,
  Parentheses,
  Pilcrow,
  User,
  Video,
} from "lucide-react";

import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Toolbar block types (production ClassicProject script format row). */
/** Production floating format bar (no shot). */
export const TOOLBAR_BLOCK_TYPES: ScreenplayElementType[] = [
  "scene_heading",
  "action",
  "character",
  "parenthetical",
  "dialogue",
  "transition",
  "comment",
  "subtitle",
];

/** Toolbar + block-type icons — aligned with production FormatBar (Phosphor stroke set). */
export const BLOCK_ICONS: Record<ScreenplayElementType, LucideIcon> = {
  scene_heading: Clapperboard,
  action: Activity,
  character: User,
  parenthetical: Parentheses,
  dialogue: MessageSquare,
  transition: ArrowRight,
  shot: Video,
  comment: MessageSquareText,
  subtitle: Captions,
  general: Pilcrow,
  paragraph: Pilcrow,
};
