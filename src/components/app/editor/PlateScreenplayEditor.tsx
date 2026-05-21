"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createEditor,
  Editor,
  Element,
  Transforms,
  type Descendant,
} from "slate";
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
  /** Slate node index of scene heading to scroll into view (production scene list). */
  scrollToNodeIndex?: number | null;
  scriptFormat?: "hollywood" | "asian";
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
  scrollToNodeIndex = null,
  scriptFormat = "hollywood",
}: PlateScreenplayEditorProps) {
  const { dict } = useDictionary();
  const blockLabels = dict.app.editor.blocks;

  const editor = useMemo(
    () => withScreenplayBlocks(withHistory(withReact(createEditor()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remount editor when remote sync replaces doc
    [editorKey],
  );

  const [value, setValue] = useState<Descendant[]>(initialValue);

  // Only apply remote/collab snapshots when the editor remounts — not on every
  // local savePlate() reference update, which would fight Slate and flicker types.
  useEffect(() => {
    setValue(initialValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialValue is tied to editorKey remount
  }, [editorKey]);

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

  useEffect(() => {
    if (scrollToNodeIndex == null) return;
    const node = editor.children[scrollToNodeIndex];
    if (!node || !Element.isElement(node)) return;
    try {
      const dom = ReactEditor.toDOMNode(editor, node);
      dom.scrollIntoView({ behavior: "smooth", block: "start" });
      const point = Editor.start(editor, [scrollToNodeIndex]);
      Transforms.select(editor, point);
      ReactEditor.focus(editor);
    } catch {
      /* DOM not ready */
    }
  }, [editor, scrollToNodeIndex]);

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

  const editorTypography =
    scriptFormat === "asian"
      ? "min-h-[52vh] font-screenplay text-[11pt] leading-[1.5] outline-none"
      : "min-h-[52vh] font-screenplay text-[12pt] leading-[1.35] outline-none";

  return (
    <div key={editorKey} className="relative flex min-h-[60vh] flex-col">
      <div className="min-h-0 flex-1 pt-16">
        <Slate editor={editor} initialValue={value} onChange={handleChange}>
          <ScreenplayToolbar
            blockLabels={blockLabels}
            shortcutsHint={shortcutsHint}
          />
          <Editable
            className={editorTypography}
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
