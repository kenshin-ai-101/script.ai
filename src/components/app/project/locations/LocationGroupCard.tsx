"use client";

import type { PointerEvent } from "react";
import { Pencil } from "lucide-react";

import type { LoroLocationGroup } from "@/lib/laper-loro";

type LocationGroupCardProps = {
  group: LoroLocationGroup;
  selected: boolean;
  memberCount: number;
  unnamedLabel: string;
  memberUnitLabel: string;
  editLabel: string;
  onSelect: () => void;
  onEdit: () => void;
  onPointerDown?: (event: PointerEvent) => void;
};

/** Group node on the location canvas. */
export function LocationGroupCard({
  group,
  selected,
  memberCount,
  unnamedLabel,
  memberUnitLabel,
  editLabel,
  onSelect,
  onEdit,
  onPointerDown,
}: LocationGroupCardProps) {
  const color = group.color?.trim() || "#526c4b";
  const name = group.name?.trim() || unnamedLabel;

  return (
    <article
      data-canvas-node="true"
      className={[
        "flex w-[180px] cursor-grab flex-col overflow-hidden rounded-3xl border bg-background shadow-sm active:cursor-grabbing",
        selected
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-border/80 hover:shadow-md",
      ].join(" ")}
      onClick={onSelect}
      onPointerDown={onPointerDown}
    >
      <div
        className="px-3 pb-3 pt-3"
        style={{
          background: `linear-gradient(180deg, ${color}22 0%, transparent 100%)`,
        }}
      >
        <HeaderRow color={color} name={name} />
        <p className="mt-1 pl-5 text-xs text-muted-foreground">
          {memberCount} {memberUnitLabel}
        </p>
      </div>
      {group.description?.trim() ? (
        <p className="line-clamp-3 px-3 pb-2 text-sm leading-relaxed text-muted-foreground">
          {group.description}
        </p>
      ) : (
        <div className="h-2" />
      )}
      <div className="flex gap-2 px-3 pb-3">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Pencil className="h-3.5 w-3.5" />
          {editLabel}
        </button>
      </div>
    </article>
  );
}

function HeaderRow({ color, name }: { color: string; name: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="h-3 w-3 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <h4 className="truncate text-sm font-semibold text-foreground">{name}</h4>
    </div>
  );
}
