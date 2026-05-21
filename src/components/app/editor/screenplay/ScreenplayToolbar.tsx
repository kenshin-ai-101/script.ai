"use client";

import { ReactEditor, useSlate, useSlateSelector } from "slate-react";

import {
  BLOCK_ICONS,
  TOOLBAR_BLOCK_TYPES,
} from "@/components/app/editor/screenplay/block-icons";
import type { ScreenplayElementType } from "@/types/slate-screenplay";
import { getActiveBlockType, setBlockType } from "@/components/app/editor/screenplay/block-utils";

const ACTIVE_BG = "#1a4a35";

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
        "relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-150 active:scale-95 xl:h-10 xl:w-10",
        active
          ? "shadow-sm hover:brightness-110"
          : "border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
      ].join(" ")}
      style={active ? { backgroundColor: ACTIVE_BG } : undefined}
    >
      <Icon
        className="h-4 w-4 xl:h-[18px] xl:w-[18px]"
        strokeWidth={1.75}
        color={active ? "#ffffff" : "rgba(255,255,255,0.75)"}
      />
    </button>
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
    <div className="pointer-events-none absolute left-1/2 top-4 z-20 flex w-full max-w-[min(100%,42rem)] -translate-x-1/2 flex-col items-center gap-2 px-4">
      <div className="pointer-events-auto flex items-center justify-center gap-1 overflow-x-auto rounded-full bg-[#1a1f1c] p-1.5 shadow-lg">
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
      {shortcutsHint ? (
        <p className="pointer-events-none text-center text-[10px] text-muted-foreground">
          {shortcutsHint}
        </p>
      ) : null}
    </div>
  );
}

