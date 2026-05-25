"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type ShotParamOption = {
  value: string;
  label: string;
};

type ShotParamSelectProps = {
  label: string;
  value: string;
  displayValue?: string;
  options: readonly ShotParamOption[];
  placeholder?: string;
  onSelect: (value: string) => void;
};

/** Production `q` — labeled dropdown with hover/focus ring. */
export function ShotParamSelect({
  label,
  value,
  displayValue,
  options,
  placeholder = "—",
  onSelect,
}: ShotParamSelectProps) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const highlighted = open || hovered;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const shown = displayValue || value || placeholder;

  return (
    <div ref={rootRef} className="relative flex flex-col gap-2">
      <label className="block text-sm font-medium text-muted-foreground">
        {label}
      </label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="flex h-9 w-full items-center justify-between rounded-xl border bg-input px-3 text-sm transition-[border-color,box-shadow] duration-200 focus:outline-none"
        style={{
          borderColor: highlighted ? "var(--primary)" : "var(--border)",
          boxShadow: highlighted
            ? "0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent), 0 0 12px color-mix(in srgb, var(--primary) 15%, transparent)"
            : "none",
        }}
      >
        <span className={value ? "text-foreground" : "text-muted-foreground"}>
          {shown}
        </span>
        <ChevronDown
          size={12}
          className="ml-2 shrink-0 text-muted-foreground"
        />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-popover py-1 shadow-lg"
        >
          {options.map((option) => (
            <li key={option.value} role="option" aria-selected={option.value === value}>
              <button
                type="button"
                className={[
                  "flex w-full px-3 py-2 text-left text-sm hover:bg-accent",
                  option.value === value ? "bg-accent font-medium" : "",
                ].join(" ")}
                onClick={() => {
                  onSelect(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
