import { Editor, Element, Node, Path, Transforms } from "slate";

import type { ScreenplayElementType } from "@/types/slate-screenplay";

/** Block types that skip Tab / Enter smart-break (onboarding tips). */
export const TIPS_BLOCK_TYPE = "tips" as const;

/** Production `screenplay-break` map (_i). */
export const SMART_BREAK_MAP: Partial<
  Record<ScreenplayElementType, ScreenplayElementType>
> = {
  scene_heading: "action",
  action: "action",
  transition: "scene_heading",
  character: "parenthetical",
  parenthetical: "dialogue",
  dialogue: "character",
  subtitle: "action",
  comment: "action",
};

/** Void blocks skip smart-break plugin; use `insertBreak` override (Li). */
export const VOID_BLOCK_TYPES = new Set<ScreenplayElementType>([
  "scene_heading",
  "character",
  "transition",
]);

export const VOID_BREAK_MAP: Partial<
  Record<ScreenplayElementType, ScreenplayElementType>
> = {
  scene_heading: "action",
  character: "parenthetical",
  transition: "scene_heading",
};

/** Tab forward (bl). */
export const TAB_FORWARD_MAP: Partial<
  Record<ScreenplayElementType, ScreenplayElementType>
> = {
  transition: "scene_heading",
  scene_heading: "action",
  character: "action",
  subtitle: "action",
  comment: "action",
};

/** Tab backward (yl). */
export const TAB_BACKWARD_MAP: Partial<
  Record<ScreenplayElementType, ScreenplayElementType>
> = {
  transition: "action",
  scene_heading: "transition",
  character: "action",
  subtitle: "action",
  comment: "action",
};

/** Tab cycle for blocks without explicit map entry (wn). */
export const TAB_CYCLE_PAIR: ScreenplayElementType[] = [
  "parenthetical",
  "dialogue",
];

/** Keys that void blocks handle without opening selectors (Mi). */
export const VOID_BLOCK_RESERVED_KEYS = new Set([
  "Tab",
  "Escape",
  "Enter",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Backspace",
  "Delete",
]);

/** Last block type before Tab converted current block to action (xn). */
let lastTypeBeforeActionTab: ScreenplayElementType | null = null;

export function rememberTypeBeforeActionTab(type: ScreenplayElementType) {
  lastTypeBeforeActionTab = type;
}

export function getLastTypeBeforeActionTab() {
  return lastTypeBeforeActionTab;
}

/** Read and clear Sn (production Tab-on-empty-action uses Sn only once). */
export function consumeLastTypeBeforeActionTab() {
  const value = lastTypeBeforeActionTab;
  lastTypeBeforeActionTab = null;
  return value;
}

export function getActiveBlockEntry(editor: Editor) {
  const { selection } = editor;
  if (!selection) return null;
  const [match] = Editor.nodes(editor, {
    at: selection,
    match: (n) => Element.isElement(n) && Editor.isBlock(editor, n),
  });
  if (!match) return null;
  const [node, path] = match;
  if (!Element.isElement(node) || !("type" in node)) return null;
  return {
    type: node.type as ScreenplayElementType | typeof TIPS_BLOCK_TYPE,
    path,
    node,
  };
}

export function blockText(editor: Editor, path: Path) {
  return Editor.string(editor, path);
}

export function previousBlockType(
  editor: Editor,
  path: Path,
): ScreenplayElementType | null {
  if (path[0] === 0) return null;
  try {
    const prevPath = Path.previous(path);
    const [node] = Editor.node(editor, prevPath);
    if (Element.isElement(node) && "type" in node) {
      return node.type as ScreenplayElementType;
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveTabTarget(
  type: ScreenplayElementType,
  shiftKey: boolean,
  editor: Editor,
  path: Path,
): ScreenplayElementType | null {
  const text = blockText(editor, path);

  if (type === "action") {
    if (text.length > 0) {
      return null; // signal: insert new action block
    }
    const remembered = consumeLastTypeBeforeActionTab();
    const fromCharacter = remembered === "character";
    if (shiftKey) {
      return fromCharacter ? "character" : "scene_heading";
    }
    return fromCharacter ? "transition" : "character";
  }

  const map = shiftKey ? TAB_BACKWARD_MAP : TAB_FORWARD_MAP;
  const mapped = map[type];
  if (mapped) return mapped;

  const idx = TAB_CYCLE_PAIR.indexOf(type);
  if (idx === -1) return null;
  const len = TAB_CYCLE_PAIR.length;
  return shiftKey
    ? TAB_CYCLE_PAIR[(idx - 1 + len) % len]
    : TAB_CYCLE_PAIR[(idx + 1) % len];
}

export function shouldOpenSelectorAfterType(
  type: ScreenplayElementType,
): "character" | "scene_heading" | "transition" | null {
  if (type === "character") return "character";
  if (type === "scene_heading") return "scene_heading";
  if (type === "transition") return "transition";
  return null;
}

export function isMentionTriggerAllowed(beforeCursor: string) {
  return beforeCursor !== "@";
}
