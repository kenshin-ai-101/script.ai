"use client";

import { useEffect, useRef, useState } from "react";
import { ReactEditor, useSlate, useSlateSelector } from "slate-react";

import {
  BLOCK_ICONS,
  TOOLBAR_BLOCK_TYPES,
} from "@/components/app/editor/screenplay/block-icons";
import { FORMAT_TOOLBAR_ID_BY_TYPE } from "@/components/app/editor/screenplay/format-toolbar";
import type { ScreenplayElementType } from "@/types/slate-screenplay";
import { getActiveBlockType, setBlockType } from "@/components/app/editor/screenplay/block-utils";

type ScreenplayToolbarProps = {
  blockLabels: Record<string, string>;
  formatLabel?: string;
  shortcutsHint?: string;
};

function FormatTypeButton({
  type,
  label,
  active,
  onSelect,
  buttonRef,
}: {
  type: ScreenplayElementType;
  label: string;
  active: boolean;
  onSelect: () => void;
  buttonRef: (node: HTMLButtonElement | null) => void;
}) {
  const Icon = BLOCK_ICONS[type];

  return (
    <button
      ref={buttonRef}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => {
        e.preventDefault();
        onSelect();
      }}
      className={[
        "relative flex w-[62px] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 transition-colors duration-150 active:scale-95",
        active ? "" : "hover:bg-black/5",
      ].join(" ")}
    >
      <Icon
        size={16}
        strokeWidth={2.5}
        className={active ? "text-foreground" : "text-foreground/60"}
        aria-hidden
      />
      <span
        className={[
          "max-w-14 truncate whitespace-nowrap text-[10px] leading-none",
          active ? "font-medium text-foreground" : "text-foreground/60",
        ].join(" ")}
      >
        {label}
      </span>
    </button>
  );
}

/** Production FormatBar — glass toolbar with stroke icons (16px / weight 2.5). */
export function ScreenplayToolbar({
  blockLabels,
  shortcutsHint,
}: ScreenplayToolbarProps) {
  const editor = useSlate();
  const current = useSlateSelector((ed) => getActiveBlockType(ed));
  const buttonRefs = useRef<Partial<Record<ScreenplayElementType, HTMLButtonElement>>>(
    {},
  );
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  const selectType = (type: ScreenplayElementType) => {
    ReactEditor.focus(editor);
    setBlockType(editor, type);
  };

  const activeToolbarId = FORMAT_TOOLBAR_ID_BY_TYPE[current] ?? "action";

  useEffect(() => {
    const button = buttonRefs.current[current];
    if (!button) return;
    const { offsetLeft, offsetWidth } = button;
    const width = offsetWidth * 0.8;
    setIndicator({
      left: offsetLeft + (offsetWidth - width) / 2,
      width,
    });
  }, [current, blockLabels]);

  return (
    <div className="pointer-events-none relative z-50 mb-[-24px] flex flex-col items-center gap-2">
      <div
        className="pointer-events-auto sticky top-4"
        style={{
          filter:
            "drop-shadow(0 6px 16px rgba(0,0,0,0.10)) drop-shadow(0 2px 4px rgba(0,0,0,0.06))",
        }}
      >
        <div
          className="relative overflow-hidden rounded-full"
          style={{
            backdropFilter: "blur(32px) saturate(150%)",
            WebkitBackdropFilter: "blur(32px) saturate(150%)",
          }}
        >
          <div className="absolute inset-0 bg-card/70 dark:bg-black/50" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent dark:from-white/[0.02]" />
          <div
            className="pointer-events-none absolute inset-0 rounded-full dark:hidden"
            style={{
              boxShadow: `
                inset 0px 1px 2px 0px rgba(255,255,255,0.8),
                inset 0px -1px 2px 0px rgba(0,0,0,0.05),
                inset 2px 0px 3px 0px rgba(0,0,0,0.03),
                inset -2px 0px 3px 0px rgba(0,0,0,0.03)
              `,
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 hidden rounded-full dark:block"
            style={{
              boxShadow: `
                inset 0px 1px 0px 0px rgba(255,255,255,0.03),
                inset 0px -1px 1px 0px rgba(0,0,0,0.5),
                inset 2px 0px 3px 0px rgba(0,0,0,0.25),
                inset -2px 0px 3px 0px rgba(0,0,0,0.25)
              `,
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-full border border-border/60 dark:border-white/[0.08]" />

          <div className="relative flex w-max items-center gap-0 px-3 py-1">
            {TOOLBAR_BLOCK_TYPES.map((type) => (
              <FormatTypeButton
                key={type}
                type={type}
                label={blockLabels[type] ?? type}
                active={FORMAT_TOOLBAR_ID_BY_TYPE[type] === activeToolbarId}
                onSelect={() => selectType(type)}
                buttonRef={(node) => {
                  buttonRefs.current[type] = node ?? undefined;
                }}
              />
            ))}
            <div
              className="pointer-events-none absolute bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent blur-[1px] transition-[left,width] duration-300 ease-out"
              style={{
                left: `${indicator.left}px`,
                width: `${indicator.width}px`,
              }}
            />
          </div>
        </div>
      </div>
      {shortcutsHint ? (
        <p className="pointer-events-none max-w-md px-4 text-center text-[10px] text-muted-foreground/80">
          {shortcutsHint}
        </p>
      ) : null}
    </div>
  );
}
