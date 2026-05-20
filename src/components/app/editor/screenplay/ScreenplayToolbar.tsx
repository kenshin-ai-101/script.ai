"use client";

import type { ReactNode } from "react";
import type { Editor } from "slate";
import { ReactEditor } from "slate-react";

import {
  BLOCK_ICONS,
  TOOLBAR_BLOCK_TYPES,
} from "@/components/app/editor/screenplay/block-icons";
import type { ScreenplayElementType } from "@/types/slate-screenplay";
import { getActiveBlockType, setBlockType } from "@/components/app/editor/screenplay/block-utils";

const ACTIVE_BG = "#1a4a35";

type ScreenplayToolbarProps = {
  editor: Editor;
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
          : "border border-border bg-background hover:bg-muted",
      ].join(" ")}
      style={active ? { backgroundColor: ACTIVE_BG } : undefined}
    >
      <Icon
        className="h-4 w-4 xl:h-[18px] xl:w-[18px]"
        strokeWidth={1.75}
        color={active ? "#ffffff" : "currentColor"}
      />
    </button>
  );
}

export function ScreenplayToolbar({
  editor,
  blockLabels,
  formatLabel,
  shortcutsHint,
}: ScreenplayToolbarProps) {
  const selectType = (type: ScreenplayElementType) => {
    ReactEditor.focus(editor);
    setBlockType(editor, type);
  };

  const current = getActiveBlockType(editor);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card/80 px-3 py-2 backdrop-blur-sm">
      <ToolbarMeta
        formatLabel={formatLabel}
        activeLabel={blockLabels[current] ?? current}
        shortcutsHint={shortcutsHint}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
      </ToolbarMeta>
    </div>
  );
}

function ToolbarMeta({
  formatLabel,
  activeLabel,
  shortcutsHint,
  children,
}: {
  formatLabel?: string;
  activeLabel: string;
  shortcutsHint?: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
        {formatLabel ? (
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {formatLabel}
          </span>
        ) : null}
        <span className="truncate text-xs font-medium text-foreground">
          {activeLabel}
        </span>
      </div>
      {children}
      {shortcutsHint ? (
        <p className="hidden text-[10px] text-muted-foreground lg:block">
          {shortcutsHint}
        </p>
      ) : null}
    </>
  );
}
