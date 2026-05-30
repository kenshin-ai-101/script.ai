import type { Dictionary } from "@/i18n/get-dictionary";

export type EditorMentionCopy = {
  cardHint: string;
  searchPlaceholder: string;
  empty: string;
  pickCharacter: string;
  convertToAction: string;
};

/** Fallback when locale JSON is stale or `app.editor.mention` is absent. */
export const EDITOR_MENTION_FALLBACK: EditorMentionCopy = {
  cardHint: "a character to render their card in the script",
  searchPlaceholder: "Search characters…",
  empty: "No characters found",
  pickCharacter: "Pick character",
  convertToAction: "Convert to action",
};

export function getEditorMentionCopy(dict: Dictionary): EditorMentionCopy {
  return {
    ...EDITOR_MENTION_FALLBACK,
    ...dict.app?.editor?.mention,
  };
}
