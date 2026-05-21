import type { ScreenplayBlockType } from "@/lib/laper-script/screenplay-blocks";
import type { BaseEditor, BaseText } from "slate";
import type { ReactEditor } from "slate-react";

export type ScreenplayElementType = ScreenplayBlockType | "paragraph";

export type ScreenplayElement = {
  type: ScreenplayElementType;
  children: ScreenplayText[];
  /** Loro scene entity id (production plate `attributes.sceneId`). */
  sceneId?: string;
};

export type ScreenplayText = BaseText;

export type ScreenplayEditor = BaseEditor & ReactEditor;

declare module "slate" {
  interface CustomTypes {
    Editor: ScreenplayEditor;
    Element: ScreenplayElement;
    Text: ScreenplayText;
  }
}
