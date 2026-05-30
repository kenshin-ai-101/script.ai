"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Editor, Range, Transforms } from "slate";
import { ReactEditor, useSlate } from "slate-react";

import { getEditorMentionCopy } from "@/components/app/editor/screenplay/editor-mention-copy";
import { ScreenplayKeyboardKey } from "@/components/app/editor/screenplay/ScreenplayKeyboardKey";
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
}: CharacterMentionMenuProps) {
  const editor = useSlate();
  const { dict } = useDictionary();
  const hints = getEditorMentionCopy(dict);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<{ top: number; left: number } | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter((c) => c.name.toLowerCase().includes(q));
  }, [characters, query]);

  function pick(character: LoroCharacter) {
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
  }

  useEffect(() => {
    if (!open) {
      setQuery("");
      setPosition(null);
      return;
    }

    const { selection } = editor;
    if (!selection) return;

    try {
      const domRange = ReactEditor.toDOMRange(editor, selection);
      const rect = domRange.getBoundingClientRect();
      setPosition({
        top: rect.bottom + window.scrollY + 6,
        left: Math.min(rect.left + window.scrollX, window.innerWidth - 272),
      });
    } catch {
      setPosition(null);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Enter") {
        const first = filtered[0];
        if (!first) return;
        e.preventDefault();
        pick(first);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, filtered, open, onClose]);

  if (!open || !position) return null;

  return (
    <div
      ref={listRef}
      role="listbox"
      className="fixed z-[100] w-64 max-h-56 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-md"
      style={{ top: position.top, left: position.left }}
      contentEditable={false}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-1.5 border-b border-border/30 px-2.5 py-1.5 text-muted-foreground/60">
        <ScreenplayKeyboardKey>@</ScreenplayKeyboardKey>
        <span className="text-[11px]">{hints.cardHint}</span>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={hints.searchPlaceholder}
        className="mb-1 w-full border-0 bg-transparent px-2.5 py-2 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-0"
        autoFocus
      />
      {filtered.length === 0 ? (
        <p className="px-2.5 py-2 text-xs text-muted-foreground">{hints.empty}</p>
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
