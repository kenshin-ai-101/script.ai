"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createEditor, type Descendant } from "slate";
import { withHistory } from "slate-history";
import { Editable, ReactEditor, Slate, withReact } from "slate-react";

import { ScreenplayElement } from "@/components/app/editor/screenplay/ScreenplayElement";
import { ScreenplayToolbar } from "@/components/app/editor/screenplay/ScreenplayToolbar";
import {
  cycleBlockType,
  getActiveBlockType,
  insertBlock,
  setBlockType,
} from "@/components/app/editor/screenplay/block-utils";
import { BLOCK_CYCLE } from "@/components/app/editor/screenplay/block-styles";
import { useDictionary } from "@/i18n/dictionary-context";
type PlateScreenplayEditorProps = {
  editorKey?: string;
  initialValue: Descendant[];
  onChange: (payload: { nodes: Descendant[] }) => void;
  placeholder?: string;
  formatLabel?: string;
  shortcutsHint?: string;
};

function withScreenplayBlocks(editor: ReturnType<typeof withReact>) {
  const { insertBreak } = editor;

  editor.insertBreak = () => {
    const type = getActiveBlockType(editor);
    if (type === "character") {
      insertBlock(editor, "dialogue");
      return;
    }
    if (type === "scene_heading") {
      insertBlock(editor, "action");
      return;
    }
    insertBreak();
  };

  return editor;
}

export function PlateScreenplayEditor({
  editorKey,
  initialValue,
  onChange,
  placeholder,
  formatLabel,
  shortcutsHint,
}: PlateScreenplayEditorProps) {
  const { dict } = useDictionary();
  const blockLabels = dict.app.editor.blocks;

  const editor = useMemo(
    () => withScreenplayBlocks(withHistory(withReact(createEditor()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remount editor when remote sync replaces doc
    [editorKey],
  );

  const [value, setValue] = useState<Descendant[]>(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [editorKey, initialValue]);

  const handleChange = useCallback(
    (next: Descendant[]) => {
      setValue(next);
      onChange({ nodes: next });
    },
    [onChange],
  );

  const renderElement = useCallback(
    (props: Parameters<typeof ScreenplayElement>[0]) => (
      <ScreenplayElement {...props} />
    ),
    [],
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Tab") {
        event.preventDefault();
        if (event.shiftKey) {
          const type = getActiveBlockType(editor);
          const idx = BLOCK_CYCLE.indexOf(type);
          const prev =
            BLOCK_CYCLE[(idx - 1 + BLOCK_CYCLE.length) % BLOCK_CYCLE.length] ??
            "action";
          setBlockType(editor, prev);
        } else {
          cycleBlockType(editor);
        }
        return;
      }

      if (event.key === "Enter" && event.metaKey) {
        event.preventDefault();
        insertBlock(editor, "scene_heading");
        return;
      }
    },
    [editor],
  );

  return (
    <div key={editorKey} className="flex h-full flex-col">
      <ScreenplayToolbar
        editor={editor}
        formatLabel={formatLabel}
        shortcutsHint={shortcutsHint}
        blockLabels={blockLabels}
      />
      <div className="flex-1 overflow-y-auto px-8 py-8 md:px-12">
        <Slate editor={editor} initialValue={value} onChange={handleChange}>
          <Editable
            className="mx-auto min-h-[70vh] max-w-[48rem] font-screenplay text-[12pt] leading-[1.35] outline-none"
            placeholder={placeholder}
            renderElement={renderElement}
            spellCheck
            onKeyDown={onKeyDown}
            onFocus={() => {
              try {
                ReactEditor.focus(editor);
              } catch {
                /* ignore */
              }
            }}
          />
        </Slate>
      </div>
    </div>
  );
}
