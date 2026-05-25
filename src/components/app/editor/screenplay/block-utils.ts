import { Editor, Element, Node, Path, Transforms } from "slate";

import {
  rememberTypeBeforeActionTab,
  shouldOpenSelectorAfterType,
} from "@/components/app/editor/screenplay/screenplay-keyboard";
import { dispatchScreenplaySelectorOpen } from "@/components/app/editor/screenplay/screenplay-editor-events";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

export function isScreenplayElement(
  node: Node,
): node is Element & { type: ScreenplayElementType } {
  return Element.isElement(node) && "type" in node;
}

export function getActiveBlockType(editor: Editor): ScreenplayElementType {
  const { selection } = editor;
  if (!selection) return "action";

  const [match] = Editor.nodes(editor, {
    match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
  });
  if (match && isScreenplayElement(match[0])) {
    return match[0].type;
  }
  return "action";
}

export function setBlockType(editor: Editor, type: ScreenplayElementType) {
  const current = getActiveBlockType(editor);
  Transforms.setNodes(
    editor,
    { type },
    {
      match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
    },
  );
  if (type === "action" && current !== "action") {
    rememberTypeBeforeActionTab(current);
  }
  const open = shouldOpenSelectorAfterType(type);
  if (open) {
    const entry = Editor.above(editor, {
      match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
    });
    if (entry) {
      setTimeout(() => dispatchScreenplaySelectorOpen(open, entry[1]), 50);
    }
  }
}

/** @deprecated Use production Tab maps via handleScreenplayTab in PlateScreenplayEditor. */
export function cycleBlockType(editor: Editor) {
  setBlockType(editor, "action");
}

export function insertBlockAfter(
  editor: Editor,
  type: ScreenplayElementType,
  options?: { openSelector?: boolean },
) {
  const { selection } = editor;
  if (!selection) return;

  const [match] = Editor.nodes(editor, {
    at: selection,
    match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
  });
  if (!match) return;

  const [, path] = match;
  const nextPath = Path.next(path);
  const block = { type, children: [{ text: "" }] };
  Transforms.insertNodes(editor, block, { at: nextPath });
  const point = Editor.start(editor, nextPath);
  Transforms.select(editor, point);

  if (options?.openSelector !== false) {
    const open = shouldOpenSelectorAfterType(type);
    if (open) {
      setTimeout(() => dispatchScreenplaySelectorOpen(open, nextPath), 50);
    }
  }
}

export function insertBlock(editor: Editor, type: ScreenplayElementType) {
  insertBlockAfter(editor, type);
  Transforms.move(editor);
}
