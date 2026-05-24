"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

type ProjectPopoverSelectProps<T extends string> = {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  align?: "start" | "end";
};

export function ProjectPopoverSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  align = "end",
}: ProjectPopoverSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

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

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        className={[
          "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-sm font-medium tabular-nums text-foreground shadow-sm",
          "transition-[background-color,border-color,box-shadow] duration-200 hover:bg-accent",
          "focus:outline-none focus-visible:border-primary",
          open ? "border-primary" : "",
        ].join(" ")}
      >
        <span>{value}</span>
        <ChevronDown
          size={14}
          className={[
            "text-muted-foreground transition-transform",
            open ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className={[
            "absolute top-[calc(100%+6px)] z-10 min-w-[96px] overflow-hidden rounded-xl border border-border bg-background py-1 shadow-lg",
            align === "end" ? "right-0" : "left-0",
          ].join(" ")}
        >
          {options.map((option) => (
            <li key={option} role="option" aria-selected={option === value}>
              <button
                type="button"
                className={[
                  "flex w-full items-center px-3 py-2 text-left text-sm tabular-nums hover:bg-accent",
                  option === value ? "bg-accent font-medium" : "",
                ].join(" ")}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
