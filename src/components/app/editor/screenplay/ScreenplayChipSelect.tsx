"use client";

import { useEffect, useId, useRef, useState } from "react";

export type ScreenplayChipSelectOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

type ScreenplayChipSelectProps<T extends string> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: T | null | undefined;
  placeholder: string;
  options: ScreenplayChipSelectOption<T>[];
  onSelect: (value: T) => void;
  onTab?: (shiftKey: boolean) => void;
  tabHintLabel?: string;
  uppercase?: boolean;
  minWidth?: boolean;
  onKeyDown?: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
};

const CHIP_ACTIVE =
  "inline rounded-xl pr-1 font-medium cursor-pointer transition-colors hover:bg-primary/5 text-foreground";
const CHIP_INACTIVE =
  "inline rounded-xl pr-1 font-medium cursor-pointer transition-colors bg-primary/5 hover:bg-primary/10 text-muted-foreground/50";

export function ScreenplayChipSelect<T extends string>({
  open,
  onOpenChange,
  value,
  placeholder,
  options,
  onSelect,
  onTab,
  tabHintLabel,
  uppercase = true,
  minWidth = false,
  onKeyDown,
  buttonRef,
}: ScreenplayChipSelectProps<T>) {
  const listId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const localButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = buttonRef ?? localButtonRef;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const selectedIndex = options.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    const onPointerDown = (event: MouseEvent) => {
      if (
        !popoverRef.current?.contains(event.target as Node) &&
        !triggerRef.current?.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [onOpenChange, open, options, triggerRef, value]);

  const selectActive = () => {
    const option = options[activeIndex];
    if (!option) return;
    onOpenChange(false);
    onSelect(option.value);
  };

  const optionCount = Math.max(options.length, 1);

  const label =
    options.find((option) => option.value === value)?.label ?? value ?? placeholder;

  return (
    <div className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onOpenChange(!open)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (open) {
              setActiveIndex((index) => (index + 1) % optionCount);
              return;
            }
            onOpenChange(true);
            return;
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            if (open) {
              setActiveIndex(
                (index) => (index - 1 + optionCount) % optionCount,
              );
              return;
            }
            onOpenChange(true);
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            if (open) {
              selectActive();
              return;
            }
            onOpenChange(true);
            return;
          }
          if (event.key === "Tab" && onTab) {
            event.preventDefault();
            onTab(event.shiftKey);
          }
        }}
        className={[
          value ? CHIP_ACTIVE : CHIP_INACTIVE,
          uppercase ? "uppercase" : "normal-case",
          minWidth && !value ? "min-w-[80px]" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {label}
      </button>
      {open ? (
        <div
          ref={popoverRef}
          id={listId}
          role="listbox"
          onMouseDown={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              onOpenChange(false);
              triggerRef.current?.focus();
              return;
            }
            if (event.key === "Tab" && onTab) {
              event.preventDefault();
              onTab(event.shiftKey);
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) => (index + 1) % optionCount);
              return;
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex(
                (index) => (index - 1 + optionCount) % optionCount,
              );
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              selectActive();
            }
          }}
          tabIndex={-1}
          className="absolute left-0 top-full z-50 mt-1 max-h-56 min-w-[9rem] overflow-auto rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={[
                "flex w-full flex-col rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
                option.value === value || index === activeIndex
                  ? "bg-muted font-medium"
                  : "",
              ].join(" ")}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                onOpenChange(false);
                onSelect(option.value);
              }}
            >
              <span>{option.label}</span>
              {option.description ? (
                <span className="text-xs text-muted-foreground">
                  {option.description}
                </span>
              ) : null}
            </button>
          ))}
          {tabHintLabel ? (
            <p className="mt-1 border-t border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
              Tab · {tabHintLabel}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
