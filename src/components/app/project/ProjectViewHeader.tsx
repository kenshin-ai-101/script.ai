"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { House, PanelLeft, Plus, Share2 } from "lucide-react";

import { openSettingsHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { beginCreateProject } from "@/lib/modals/create-project-flow";
import { pathAfterCreateProject } from "@/lib/navigate-after-create-project";
import { localePath } from "@/lib/paths";

type ProjectViewHeaderProps = {
  sidebarVisible: boolean;
  onToggleSidebar: () => void;
};

/** Production `Qs` — project workspace top bar. */
export function ProjectViewHeader({
  sidebarVisible,
  onToggleSidebar,
}: ProjectViewHeaderProps) {
  const { dict, locale } = useDictionary();
  const router = useRouter();
  const p = dict.app.project;
  const shell = dict.app.shell;

  return (
    <header className="relative flex shrink-0 items-center justify-between py-2 pl-3 pr-4">
      <div className="flex items-center gap-1.5">
        <Link
          href={localePath(locale, "app")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-sidebar-accent"
          title={dict.app.shell.recents}
          aria-label={dict.app.shell.recents}
        >
          <House className="h-[18px] w-[18px]" strokeWidth={1.75} />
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
        <button
          type="button"
          onClick={() => {
            void beginCreateProject((projectId, options) => {
              router.push(pathAfterCreateProject(locale, projectId, options));
            });
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-sidebar-accent"
          title={dict.app.newProject}
          aria-label={dict.app.newProject}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">{shell.newProject}</span>
        </button>
      </div>
      <button
        type="button"
        onClick={() => openSettingsHash("referrals")}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-sidebar-accent"
      >
        <Share2 className="h-4 w-4" strokeWidth={1.75} />
        {p.header.share}
      </button>
    </header>
  );
}
