"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";

type ProjectDateFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  todayLabel: string;
  clearLabel: string;
  locale?: string;
  disabled?: boolean;
};

function parseIsoDate(value: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function formatIsoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function buildMonthGrid(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, monthIndex, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function ProjectDateField({
  label,
  value,
  onChange,
  placeholder = "Select date",
  todayLabel,
  clearLabel,
  locale = "en",
  disabled = false,
}: ProjectDateFieldProps) {
  const selected = useMemo(() => parseIsoDate(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => selected ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);

  const display = useMemo(() => {
    if (!selected) return placeholder;
    return selected.toLocaleDateString(locale, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }, [locale, placeholder, selected]);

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

  useEffect(() => {
    if (selected) setViewMonth(selected);
  }, [selected]);

  const monthLabel = viewMonth.toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
  const weekdayLabels = useMemo(() => {
    const base = new Date(2024, 0, 7);
    return Array.from({ length: 7 }, (_, index) =>
      new Date(base.getFullYear(), base.getMonth(), base.getDate() + index).toLocaleDateString(
        locale,
        { weekday: "short" },
      ),
    );
  }, [locale]);
  const cells = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);

  const selectDate = (date: Date) => {
    onChange(formatIsoDate(date));
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={[
          "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-sm shadow-sm",
          "transition-[background-color,border-color,box-shadow] duration-200 hover:bg-accent",
          "focus:outline-none focus-visible:border-primary",
          open ? "border-primary" : "",
          disabled ? "cursor-not-allowed opacity-50" : "",
          selected ? "font-medium text-foreground" : "font-normal text-muted-foreground",
        ].join(" ")}
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarIcon size={14} className="shrink-0 text-muted-foreground" />
          <span className="truncate tabular-nums">{display}</span>
        </span>
      </button>

      {open ? (
        <div className="absolute top-[calc(100%+6px)] z-10 w-[280px] overflow-hidden rounded-xl border border-border bg-background shadow-lg">
          <CalendarHeader
            monthLabel={monthLabel}
            onPrev={() =>
              setViewMonth(
                (current) => new Date(current.getFullYear(), current.getMonth() - 1, 1),
              )
            }
            onNext={() =>
              setViewMonth(
                (current) => new Date(current.getFullYear(), current.getMonth() + 1, 1),
              )
            }
          />
          <div className="grid grid-cols-7 gap-1 px-3 pb-2 pt-1 text-center text-[11px] font-medium text-muted-foreground">
            {weekdayLabels.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 px-3 pb-3">
            {cells.map((cell, index) => {
              if (!cell) {
                return <span key={`empty-${index}`} />;
              }
              const iso = formatIsoDate(cell);
              const isSelected = value === iso;
              const isToday = formatIsoDate(new Date()) === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => selectDate(cell)}
                  className={[
                    "flex h-8 w-8 items-center justify-center rounded-lg text-sm tabular-nums",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                    isToday && !isSelected ? "border border-primary/40" : "",
                  ].join(" ")}
                >
                  {cell.getDate()}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-border/60 px-3 py-2">
            <button
              type="button"
              onClick={() => selectDate(new Date())}
              className="text-xs font-medium text-primary hover:underline"
            >
              {todayLabel}
            </button>
            {selected ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs font-medium text-muted-foreground hover:text-destructive"
              >
                {clearLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CalendarHeader({
  monthLabel,
  onPrev,
  onNext,
}: {
  monthLabel: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between px-3 py-2">
      <button
        type="button"
        onClick={onPrev}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent"
        aria-label="Previous month"
      >
        ‹
      </button>
      <span className="text-sm font-medium text-foreground">{monthLabel}</span>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent"
        aria-label="Next month"
      >
        ›
      </button>
    </div>
  );
}