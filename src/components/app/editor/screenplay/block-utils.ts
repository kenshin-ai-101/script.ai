import { Editor, Element, Node, Transforms } from "slate";

import { BLOCK_CYCLE } from "@/components/app/editor/screenplay/block-styles";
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
  Transforms.setNodes(
    editor,
    { type },
    {
      match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
    },
  );
}

export function cycleBlockType(editor: Editor) {
  const current = getActiveBlockType(editor);
  const idx = BLOCK_CYCLE.indexOf(current);
  const next = BLOCK_CYCLE[(idx + 1) % BLOCK_CYCLE.length] ?? "action";
  setBlockType(editor, next);
}

export function insertBlock(editor: Editor, type: ScreenplayElementType) {
  const block = { type, children: [{ text: "" }] };
  Transforms.insertNodes(editor, block);
  Transforms.move(editor);
}
