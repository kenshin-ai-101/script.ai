import type { ScreenplayBlockType } from "@/lib/laper-script";
import type { BaseEditor, BaseText } from "slate";
import type { ReactEditor } from "slate-react";

export type ScreenplayElementType = ScreenplayBlockType | "paragraph";

/** Inline @mention (production Plate `mention` node). */
export type ScreenplayMention = {
  type: "mention";
  key: string;
  value?: string;
  children: [{ text: "" }];
};

export type ScreenplayElement = {
  type: ScreenplayElementType;
  children: Array<ScreenplayText | ScreenplayMention>;
  /** Loro scene entity id (production plate `attributes.sceneId`). */
  sceneId?: string;
  /** Loro location entity id on scene heading blocks. */
  locationId?: string;
  /** Loro character id on void `character` blocks. */
  characterId?: string;
};

export type ScreenplayText = BaseText;

export type ScreenplayEditor = BaseEditor & ReactEditor;

declare module "slate" {
  interface CustomTypes {
    Editor: ScreenplayEditor;
    Element: ScreenplayElement | ScreenplayMention;
    Text: ScreenplayText;
  }
}
