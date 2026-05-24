"use client";

import { FolderOpen, Package, Pencil, Sparkles } from "lucide-react";

import type { LoroProp } from "@/lib/laper-loro";
import { normalizePropColor } from "@/lib/prop-entity";

type PropCardProps = {
  prop: LoroProp;
  selected: boolean;
  unnamedLabel: string;
  categoryFallback: string;
  generateLabel: string;
  editLabel: string;
  onSelect: () => void;
  onEdit: () => void;
};

export function PropCard({
  prop,
  selected,
  unnamedLabel,
  categoryFallback,
  generateLabel,
  editLabel,
  onSelect,
  onEdit,
}: PropCardProps) {
  const displayName = prop.name?.trim() || unnamedLabel;
  const category = prop.category?.trim() || categoryFallback;
  const headerColor = normalizePropColor(prop.color);
  const description = prop.description?.trim() || "—";

  return (
    <article
      className={[
        "group flex w-full max-w-[280px] flex-col overflow-hidden rounded-2xl border bg-[#fcfdfc] shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-all",
        selected
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-[#e4e8e6]/80 hover:border-[#c5cdc8] hover:shadow-[0_4px_14px_rgba(0,0,0,0.08)]",
      ].join(" ")}
      onClick={onSelect}
    >
      <div
        className="flex min-h-[148px] flex-col items-center justify-center gap-2 px-4 py-6 text-center text-white"
        style={{ backgroundColor: headerColor }}
      >
        <Package className="h-10 w-10 opacity-90" strokeWidth={1.5} />
        <p className="line-clamp-2 text-sm font-medium leading-snug">
          {displayName}
        </p>
        <p className="line-clamp-1 text-xs text-white/80">{category}</p>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#f3f5f4] px-2.5 py-1 text-xs font-medium text-[#5c6561]">
          <FolderOpen className="h-3 w-3 shrink-0" strokeWidth={2} />
          {category}
        </span>
        <p className="line-clamp-4 text-sm leading-relaxed text-[#4b5450]">
          {description}
        </p>
        <div className="mt-auto flex gap-2 pt-1">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              /* production image generation — not wired locally yet */
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#dfe5e2] bg-white px-2 py-2 text-xs font-medium text-[#39433f] transition-colors hover:bg-[#f5f7f6]"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            {generateLabel}
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#dfe5e2] bg-white px-2 py-2 text-xs font-medium text-[#39433f] transition-colors hover:bg-[#f5f7f6]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            {editLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
