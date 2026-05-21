"use client";

import { ChevronDown, MoreHorizontal } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";

type ProjectSidebarHeaderProps = {
  title: string;
};

/** Production project title row above dimension links. */
export function ProjectSidebarHeader({ title }: ProjectSidebarHeaderProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;

  return (
    <div className="flex shrink-0 items-center gap-1 px-1 pb-2 pt-1">
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-1 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-sidebar-accent"
        title={title}
      >
        <span className="min-w-0 flex-1 truncate">{title || p.scriptTitle}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        title={p.projectMenu}
        aria-label={p.projectMenu}
      >
        <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}
