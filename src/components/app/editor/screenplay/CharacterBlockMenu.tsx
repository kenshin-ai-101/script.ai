"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Editor, Transforms } from "slate";
import { ReactEditor, useSlate } from "slate-react";

import { getEditorMentionCopy } from "@/components/app/editor/screenplay/editor-mention-copy";
import type { LoroCharacter } from "@/lib/laper-loro";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ScreenplayElement } from "@/types/slate-screenplay";

type CharacterBlockMenuProps = {
  element: ScreenplayElement;
  characters: LoroCharacter[];
};

export function CharacterBlockMenu({
  element,
  characters,
}: CharacterBlockMenuProps) {
  const editor = useSlate();
  const { dict } = useDictionary();
  const m = getEditorMentionCopy(dict);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const path = useMemo(() => {
    try {
      return ReactEditor.findPath(editor, element);
    } catch {
      return null;
    }
  }, [editor, element]);

  const pathKeyStr = path ? path.join(",") : "";

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ path?: string }>).detail;
      if (detail?.path === pathKeyStr) setOpen(true);
    };
    window.addEventListener("plate:character:open", onOpen);
    return () => window.removeEventListener("plate:character:open", onOpen);
  }, [pathKeyStr]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter((c) => c.name.toLowerCase().includes(q));
  }, [characters, query]);

  const selected = element.characterId
    ? characters.find((c) => c.id === element.characterId)
    : null;

  const applyCharacter = useCallback(
    (character: LoroCharacter) => {
      if (!path) return;
      Transforms.setNodes(
        editor,
        { characterId: character.id, children: [{ text: character.name }] },
        { at: path },
      );
      setOpen(false);
      ReactEditor.focus(editor);
    },
    [editor, path],
  );

  const clearToAction = useCallback(() => {
    if (!path) return;
    Transforms.setNodes(
      editor,
      { type: "action", characterId: undefined, children: [{ text: "" }] },
      { at: path },
    );
    setOpen(false);
    const start = Editor.start(editor, path);
    Transforms.select(editor, start);
    ReactEditor.focus(editor);
  }, [editor, path]);

  return (
    <div className="relative" contentEditable={false}>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className="mb-0.5 inline-flex min-h-7 items-center gap-1.5 rounded-md border border-border/80 bg-muted/40 px-2 text-sm font-bold uppercase tracking-wide text-foreground hover:bg-muted"
      >
        {selected ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: selected.color ?? "var(--primary)" }}
            />
            {selected.name}
          </>
        ) : (
          <span className="text-muted-foreground">{m.pickCharacter}</span>
        )}
      </button>

      {open ? (
        <div
          className="absolute left-0 top-full z-50 mt-1 w-64 max-h-56 overflow-auto rounded-lg border border-border bg-popover p-1 shadow-md"
          onMouseDown={(e) => e.preventDefault()}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.searchPlaceholder}
            className="mb-1 w-full rounded-md border border-border bg-background px-2 py-1 text-xs outline-none"
            autoFocus
          />
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCharacter(c);
              }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: c.color ?? "var(--primary)" }}
              />
              {c.name}
            </button>
          ))}
          <button
            type="button"
            className="mt-1 w-full rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-muted"
            onMouseDown={(e) => {
              e.preventDefault();
              clearToAction();
            }}
          >
            {m.convertToAction}
          </button>
        </div>
      ) : null}
    </div>
  );
}
