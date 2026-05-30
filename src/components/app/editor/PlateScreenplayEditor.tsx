"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createEditor,
  Editor,
  Element,
  Range,
  Transforms,
  type Descendant,
} from "slate";
import { withHistory } from "slate-history";
import { Editable, ReactEditor, Slate, withReact, type RenderElementProps } from "slate-react";

import { ScreenplayElement } from "@/components/app/editor/screenplay/ScreenplayElement";
import { ScreenplayToolbar } from "@/components/app/editor/screenplay/ScreenplayToolbar";
import {
  SCRIPT_FONT_FAMILY,
  ScriptFormatProvider,
} from "@/components/app/editor/screenplay/ScriptFormatContext";
import { ScriptPaperTexture } from "@/components/app/editor/screenplay/ScriptPaperTexture";
import { CharacterMentionMenu } from "@/components/app/editor/screenplay/CharacterMentionMenu";
import { ScreenplayTipsBlock } from "@/components/app/editor/screenplay/ScreenplayTipsBlock";
import {
  insertBlockAfter,
  setBlockType,
} from "@/components/app/editor/screenplay/block-utils";
import {
  dispatchScreenplaySelectorOpen,
} from "@/components/app/editor/screenplay/screenplay-editor-events";
import {
  SMART_BREAK_MAP,
  VOID_BLOCK_RESERVED_KEYS,
  VOID_BLOCK_TYPES,
  VOID_BREAK_MAP,
  getActiveBlockEntry,
  isMentionTriggerAllowed,
  rememberTypeBeforeActionTab,
  resolveTabTarget,
  TIPS_BLOCK_TYPE,
} from "@/components/app/editor/screenplay/screenplay-keyboard";
import { ScreenplayMention } from "@/components/app/editor/screenplay/ScreenplayMention";
import { useScriptPagination } from "@/hooks/use-script-pagination";
import { useProjectScript } from "@/components/app/project/project-script-context";
import type { PaginationMode, ScriptFormat } from "@/lib/project-script-ui";
import { useDictionary } from "@/i18n/dictionary-context";
import type { LoroCharacter, LoroLocation } from "@/lib/laper-loro";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

type PlateScreenplayEditorProps = {
  editorKey?: string;
  initialValue: Descendant[];
  onChange: (payload: { nodes: Descendant[] }) => void;
  placeholder?: string;
  formatLabel?: string;
  /** Slate node index of scene heading to scroll into view (production scene list). */
  scrollToNodeIndex?: number | null;
  scriptFormat?: ScriptFormat;
  paginationMode?: PaginationMode;
};

function withScreenplayBlocks(editor: ReturnType<typeof withReact>) {
  const { insertBreak, isInline, isVoid } = editor;

  editor.isInline = (element) => {
    return (
      (Element.isElement(element) && element.type === "mention") ||
      isInline(element)
    );
  };

  editor.isVoid = (element) => {
    return (
      (Element.isElement(element) &&
        (element.type === "tips" ||
          VOID_BLOCK_TYPES.has(element.type as ScreenplayElementType))) ||
      isVoid(element)
    );
  };

  editor.insertBreak = () => {
    const entry = getActiveBlockEntry(editor);
    if (!entry) {
      insertBreak();
      return;
    }

    const { type } = entry;

    if (type === TIPS_BLOCK_TYPE) {
      const nextPath = [...entry.path];
      nextPath[0] += 1;
      if (nextPath[0] < editor.children.length) {
        const point = Editor.start(editor, nextPath);
        Transforms.select(editor, point);
      }
      return;
    }

    if (VOID_BLOCK_TYPES.has(type)) {
      const nextType = VOID_BREAK_MAP[type];
      if (nextType) {
        rememberTypeBeforeActionTab(type as ScreenplayElementType);
        insertBlockAfter(editor, nextType);
      } else {
        insertBreak();
      }
      return;
    }

    const nextType = SMART_BREAK_MAP[type];
    if (nextType) {
      rememberTypeBeforeActionTab(type as ScreenplayElementType);
      insertBlockAfter(editor, nextType);
      return;
    }

    insertBreak();
  };

  return editor;
}

const EDITOR_SURFACE_CLASS =
  "relative z-10 min-h-full pb-[40em] pl-16 pr-12 md:pl-24 md:pr-20 lg:pl-32 lg:pr-28 caret-primary selection:bg-primary/30 outline-none [&>*:first-child]:mt-8";

const DEFAULT_TIP_TYPES = ["tab", "enter", "mention"] as const;

function normalizeOnboardingTips(nodes: Descendant[]) {
  return nodes.map((node, index) => {
    if (
      index >= DEFAULT_TIP_TYPES.length ||
      !Element.isElement(node) ||
      node.type !== TIPS_BLOCK_TYPE
    ) {
      return node;
    }
    return {
      ...node,
      tipType: DEFAULT_TIP_TYPES[index],
    } as Descendant;
  });
}

export function PlateScreenplayEditor({
  editorKey,
  initialValue,
  onChange,
  placeholder,
  scrollToNodeIndex = null,
  scriptFormat = "hollywood",
  paginationMode = "page",
}: PlateScreenplayEditorProps) {
  const { dict } = useDictionary();
  const { projectDoc } = useProjectScript();
  const blockLabels = dict.app.editor.blocks;
  const pageShellRef = useRef<HTMLDivElement>(null);
  const characters = useMemo(
    () => projectDoc?.listCharacters() ?? [],
    [projectDoc],
  );
  const locations = useMemo(
    () => projectDoc?.listLocations() ?? [],
    [projectDoc],
  );

  const createLocation = useCallback(
    (name: string): LoroLocation | null => {
      if (!projectDoc) return null;
      return projectDoc.addLocation({ name });
    },
    [projectDoc],
  );

  const [mentionMenu, setMentionMenu] = useState<{
    open: boolean;
    path: number[] | null;
  }>({ open: false, path: null });

  const editor = useMemo(
    () => withScreenplayBlocks(withHistory(withReact(createEditor()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remount editor when remote sync replaces doc
    [editorKey],
  );

  const [value, setValue] = useState<Descendant[]>(() =>
    normalizeOnboardingTips(initialValue),
  );
  const { scheduleCalculation } = useScriptPagination(pageShellRef, paginationMode);

  useEffect(() => {
    setValue(normalizeOnboardingTips(initialValue));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialValue is tied to editorKey remount
  }, [editorKey]);

  const handleChange = useCallback(
    (next: Descendant[]) => {
      setValue(next);
      onChange({ nodes: next });
      scheduleCalculation();
    },
    [onChange, scheduleCalculation],
  );

  const renderElement = useCallback(
    (props: RenderElementProps) => {
      if (Element.isElement(props.element) && props.element.type === "mention") {
        return <ScreenplayMention {...props} />;
      }
      if (Element.isElement(props.element) && props.element.type === "tips") {
        return <ScreenplayTipsBlock {...props} />;
      }
      return (
        <ScreenplayElement
          {...props}
          characters={characters}
          locations={locations}
          onCreateLocation={createLocation}
        />
      );
    },
    [characters, createLocation, locations],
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

  useEffect(() => {
    scheduleCalculation();
  }, [paginationMode, editorKey, scheduleCalculation]);

  const handleTab = useCallback(
    (event: React.KeyboardEvent) => {
      event.preventDefault();
      const entry = getActiveBlockEntry(editor);
      if (!entry) return;

      const target = resolveTabTarget(
        entry.type as ScreenplayElementType,
        event.shiftKey,
        editor,
        entry.path,
      );

      if (entry.type === "action" && target === null) {
        insertBlockAfter(editor, "action", { openSelector: false });
        return;
      }

      if (target) {
        setBlockType(editor, target);
      }
    },
    [editor],
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Tab") {
        const entry = getActiveBlockEntry(editor);
        if (entry?.type === TIPS_BLOCK_TYPE) {
          event.preventDefault();
          const nextPath = [...entry.path];
          nextPath[0] += 1;
          if (nextPath[0] < editor.children.length) {
            const point = Editor.start(editor, nextPath);
            Transforms.select(editor, point);
          }
          return;
        }
        handleTab(event);
        return;
      }

      const entry = getActiveBlockEntry(editor);
      if (!entry) return;

      if (entry.type === TIPS_BLOCK_TYPE) {
        if (event.key === "Enter") {
          event.preventDefault();
          const nextPath = [...entry.path];
          nextPath[0] += 1;
          if (nextPath[0] < editor.children.length) {
            const point = Editor.start(editor, nextPath);
            Transforms.select(editor, point);
          }
        }
        return;
      }

      if (
        VOID_BLOCK_TYPES.has(entry.type) &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.shiftKey &&
        !VOID_BLOCK_RESERVED_KEYS.has(event.key) &&
        event.key.length === 1
      ) {
        event.preventDefault();
        if (entry.type === "character") {
          dispatchScreenplaySelectorOpen("character", entry.path);
        } else if (entry.type === "scene_heading") {
          dispatchScreenplaySelectorOpen("scene_heading", entry.path);
        } else if (entry.type === "transition") {
          dispatchScreenplaySelectorOpen("transition", entry.path);
        }
        return;
      }

      if (event.key === "@" && !event.metaKey && !event.ctrlKey) {
        const { selection } = editor;
        if (!selection || !Range.isCollapsed(selection)) return;
        if (VOID_BLOCK_TYPES.has(entry.type)) {
          return;
        }
        const before = Editor.before(editor, selection, {
          unit: "character",
          distance: 1,
        });
        const beforeText = before
          ? Editor.string(editor, { anchor: before, focus: selection.anchor })
          : "";
        if (isMentionTriggerAllowed(beforeText)) {
          event.preventDefault();
          Transforms.insertText(editor, "@");
          setMentionMenu({ open: true, path: [...entry.path] });
        }
      }

      if (event.key === "Escape" && mentionMenu.open) {
        event.preventDefault();
        setMentionMenu({ open: false, path: null });
      }
    },
    [editor, handleTab, mentionMenu.open],
  );

  const isSpeed = paginationMode === "speed";
  const pageShellClass = [
    "relative min-h-[66rem] py-8 md:py-10 lg:py-12",
    isSpeed ? "bg-background" : "shadow-lg bg-muted",
  ].join(" ");

  return (
    <ScriptFormatProvider value={scriptFormat}>
      <div key={editorKey} className="relative flex min-h-[52vh] flex-col">
        <Slate editor={editor} initialValue={value} onChange={handleChange}>
          <ScreenplayToolbar blockLabels={blockLabels} />
          <div ref={pageShellRef} className={pageShellClass}>
            {!isSpeed ? <ScriptPaperTexture /> : null}
            <div className="relative">
              <Editable
                className={EDITOR_SURFACE_CLASS}
                style={{ fontFamily: SCRIPT_FONT_FAMILY }}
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
              <CharacterMentionMenu
                characters={characters}
                open={mentionMenu.open}
                anchorPath={mentionMenu.path}
                onClose={() => setMentionMenu({ open: false, path: null })}
              />
            </div>
          </div>
        </Slate>
      </div>
    </ScriptFormatProvider>
  );
}
