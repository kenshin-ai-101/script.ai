"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import type { ParsedSceneHeading } from "@/lib/project-script-ui";

type ProjectSceneListItemProps = {
  index: number;
  parsed: ParsedSceneHeading;
  selected: boolean;
  onClick: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
};

/** Production `MB` scene row — card shell + `ox` row button. */
export function ProjectSceneListItem({
  index,
  parsed,
  selected,
  onClick,
  onDelete,
  deleteLabel,
}: ProjectSceneListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 });
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuOpen]);

  const { dict } = useDictionary();
  const p = dict.app.project.scenes;

  const typeLabel =
    parsed.locationType === "EXT"
      ? p.locationType.ext
      : parsed.locationType === "INT_EXT"
        ? p.locationType.intExt
        : p.locationType.int;

  const timeLabel =
    p.timeOfDay[parsed.timeOfDay as keyof typeof p.timeOfDay] ??
    parsed.timeOfDay;

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        onClick={onClick}
        onContextMenu={(event) => {
          if (!onDelete) return;
          event.preventDefault();
          setMenuPos({ x: event.clientX, y: event.clientY });
          setMenuOpen(true);
        }}
        className={[
          "w-full rounded-lg border px-2.5 py-[7px] text-left text-base shadow-sm transition-colors",
          selected
            ? "border-border bg-background text-foreground"
            : "border-border/80 bg-background text-muted-foreground hover:border-border hover:bg-sidebar-accent/40 hover:text-foreground",
        ].join(" ")}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <span className="shrink-0 text-muted-foreground">
              {index + 1} .
            </span>
            <span className="shrink-0 text-muted-foreground">{typeLabel}</span>
            <span
              className={[
                "min-w-0 truncate",
                parsed.locationName === "—"
                  ? "text-muted-foreground"
                  : "text-foreground",
              ].join(" ")}
            >
              {parsed.locationName === "—" ? p.noLocation : parsed.locationName}
            </span>
          </div>
          <span className="shrink-0 text-muted-foreground">- {timeLabel}</span>
        </div>
      </button>

      {menuOpen && onDelete && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed z-[200] min-w-[140px] rounded-lg border border-border bg-popover py-1 shadow-lg"
              style={{ left: menuPos.x, top: menuPos.y }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-muted"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
              >
                <Trash2 className="h-4 w-4" />
                {deleteLabel ?? "Delete"}
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
