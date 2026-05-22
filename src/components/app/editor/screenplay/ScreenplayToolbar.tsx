"use client";

import { ReactEditor, useSlate, useSlateSelector } from "slate-react";

import {
  BLOCK_ICONS,
  TOOLBAR_BLOCK_TYPES,
} from "@/components/app/editor/screenplay/block-icons";
import type { ScreenplayElementType } from "@/types/slate-screenplay";
import { getActiveBlockType, setBlockType } from "@/components/app/editor/screenplay/block-utils";

type ScreenplayToolbarProps = {
  blockLabels: Record<string, string>;
  formatLabel?: string;
  shortcutsHint?: string;
};

function FormatIconButton({
  type,
  label,
  active,
  onSelect,
}: {
  type: ScreenplayElementType;
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  const Icon = BLOCK_ICONS[type];

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => {
        e.preventDefault();
        onSelect();
      }}
      className={[
        "group relative flex h-12 min-w-[3.25rem] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 transition-all duration-150 active:scale-95",
        active
          ? "text-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
      ].join(" ")}
    >
      <Icon
        className="h-[17px] w-[17px]"
        strokeWidth={active ? 2 : 1.75}
      />
      <span className="max-w-14 truncate text-[10px] font-medium leading-none">
        {label}
      </span>
      {active ? (
        <span className="absolute bottom-0.5 left-2 right-2 h-px rounded-full bg-primary" />
      ) : null}
    </button>
  );
}

function ShortcutGuide({ hint }: { hint: string }) {
  const items = hint
    .split(/\s*[·]\s*/)
    .map((item) => item.split(/[:：]\s*/, 2))
    .filter((item): item is [string, string] => Boolean(item[0] && item[1]));

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none flex w-full max-w-sm flex-col gap-2 pt-14 text-[11px] text-muted-foreground/70">
      {items.map(([key, text]) => (
        <div key={key} className="flex items-center gap-3">
          <kbd className="inline-flex h-6 min-w-12 items-center justify-center rounded border border-border bg-background/70 px-2 font-screenplay text-[10px] font-semibold text-muted-foreground shadow-sm">
            {key}
          </kbd>
          <span>{text}</span>
        </div>
      ))}
    </div>
  );
}

export function ScreenplayToolbar({
  blockLabels,
  shortcutsHint,
}: ScreenplayToolbarProps) {
  const editor = useSlate();
  const current = useSlateSelector((ed) => getActiveBlockType(ed));

  const selectType = (type: ScreenplayElementType) => {
    ReactEditor.focus(editor);
    setBlockType(editor, type);
  };

  return (
    <div className="pointer-events-none absolute left-1/2 top-0 z-20 flex w-full max-w-[min(100%,42rem)] -translate-x-1/2 flex-col items-center px-4">
      <div className="pointer-events-auto flex items-center justify-center gap-1 overflow-x-auto rounded-full border border-border/70 bg-background/95 px-4 py-1 shadow-lg backdrop-blur">
        {TOOLBAR_BLOCK_TYPES.map((type) => (
          <FormatIconButton
            key={type}
            type={type}
            label={blockLabels[type] ?? type}
            active={current === type}
            onSelect={() => selectType(type)}
          />
        ))}
      </div>
      {shortcutsHint ? <ShortcutGuide hint={shortcutsHint} /> : null}
    </div>
  );
}
