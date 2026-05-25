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
  cardHint: "Type @ to mention a character for easier reading and stats",
  searchPlaceholder: "Search characters…",
  empty: "No matching characters",
  pickCharacter: "Pick character",
  convertToAction: "Convert to action",
};

export function getEditorMentionCopy(dict: Dictionary): EditorMentionCopy {
  return {
    ...EDITOR_MENTION_FALLBACK,
    ...dict.app?.editor?.mention,
  };
}
