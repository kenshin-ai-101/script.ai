"use client";

import Link from "next/link";
import { ArrowLeft, PanelLeft, UserPlus } from "lucide-react";

import { openSettingsHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

type ProjectViewHeaderProps = {
  sidebarVisible: boolean;
  onToggleSidebar: () => void;
  syncLabel?: string;
};

/** Production `Qs` — project workspace top bar. */
export function ProjectViewHeader({
  sidebarVisible,
  onToggleSidebar,
  syncLabel,
}: ProjectViewHeaderProps) {
  const { dict, locale } = useDictionary();
  const p = dict.app.project;

  return (
    <header className="relative flex shrink-0 items-center justify-between py-2 pl-3 pr-4">
      <div className="flex items-center gap-1.5">
        <Link
          href={localePath(locale, "app/recents")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-sidebar-accent"
          title="Back"
          aria-label="Back"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </Link>
        <button
          type="button"
          onClick={onToggleSidebar}
          className={[
            "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
            sidebarVisible
              ? "text-foreground hover:bg-sidebar-accent"
              : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
          ].join(" ")}
          title={
            sidebarVisible ? p.header.hideSidebar : p.header.showSidebar
          }
          aria-label={
            sidebarVisible ? p.header.hideSidebar : p.header.showSidebar
          }
        >
          <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
      </div>
      {syncLabel ? (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {syncLabel}
          </span>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => openSettingsHash("referrals")}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-sidebar-accent"
      >
        <UserPlus className="h-4 w-4" strokeWidth={1.75} />
        {p.header.invite}
      </button>
    </header>
  );
}
