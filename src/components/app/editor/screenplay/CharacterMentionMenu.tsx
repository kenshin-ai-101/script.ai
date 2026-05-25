"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Editor, Range, Transforms } from "slate";
import { ReactEditor, useSlate } from "slate-react";

import { getEditorMentionCopy } from "@/components/app/editor/screenplay/editor-mention-copy";
import type { LoroCharacter } from "@/lib/laper-loro";
import { useDictionary } from "@/i18n/dictionary-context";

type CharacterMentionMenuProps = {
  characters: LoroCharacter[];
  open: boolean;
  onClose: () => void;
  /** Path of block where @ was triggered. */
  anchorPath: number[] | null;
};

export function CharacterMentionMenu({
  characters,
  open,
  onClose,
  anchorPath,
}: CharacterMentionMenuProps) {
  const editor = useSlate();
  const { dict } = useDictionary();
  const hints = getEditorMentionCopy(dict);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter((c) => c.name.toLowerCase().includes(q));
  }, [characters, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const pick = (character: LoroCharacter) => {
    const { selection } = editor;
    if (!selection || !Range.isCollapsed(selection)) {
      onClose();
      return;
    }

    const before = Editor.before(editor, selection, { unit: "character" });
    const range =
      before &&
      Editor.string(editor, { anchor: before, focus: selection.anchor }) === "@"
        ? { anchor: before, focus: selection.anchor }
        : null;

    if (range) {
      Transforms.delete(editor, { at: range });
    }

    const mention = {
      type: "mention" as const,
      key: character.id,
      value: character.name,
      children: [{ text: "" }] as [{ text: "" }],
    };
    Transforms.insertNodes(editor, mention);
    Transforms.move(editor, { unit: "offset" });

    onClose();
    ReactEditor.focus(editor);
  };

  if (!open || !anchorPath) return null;

  return (
    <div
      ref={listRef}
      role="listbox"
      className="absolute left-8 top-full z-50 mt-1 w-64 max-h-56 overflow-auto rounded-lg border border-border bg-popover p-1 shadow-md"
      contentEditable={false}
      onMouseDown={(e) => e.preventDefault()}
    >
      <p className="px-2 py-1 text-[10px] text-muted-foreground">{hints.cardHint}</p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={hints.searchPlaceholder}
        className="mb-1 w-full rounded-md border border-border bg-background px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-primary"
        autoFocus
      />
      {filtered.length === 0 ? (
        <p className="px-2 py-2 text-xs text-muted-foreground">{hints.empty}</p>
      ) : (
        filtered.map((c) => (
          <button
            key={c.id}
            type="button"
            role="option"
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
            onMouseDown={(e) => {
              e.preventDefault();
              pick(c);
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: c.color ?? "var(--primary)" }}
            />
            <span className="truncate font-medium">{c.name}</span>
          </button>
        ))
      )}
    </div>
  );
}
