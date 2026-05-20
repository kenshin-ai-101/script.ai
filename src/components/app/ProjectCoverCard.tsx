"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectCardActionsMenu,
  type ProjectCardActionsMenuHandle,
} from "@/components/app/ProjectCardActionsMenu";
import { StackedProjectCard } from "@/components/app/ScriptCardFrame";
import type { Locale } from "@/i18n/config";
import type { AppProject } from "@/lib/projects";
import { localePath } from "@/lib/paths";
import { projectScriptPath } from "@/lib/project-routes";
import {
  updateAppProjectSettings,
  trashAppProject,
  type ProjectSettingsPatch,
} from "@/lib/projects";

type ProjectCoverCardProps = {
  project: AppProject;
  locale: Locale;
  timeSource: "lastOpenedAt" | "updatedAt" | "deletedAt";
  authorLabel: string;
  emptySubtitle: string;
  muted?: boolean;
  onRestore?: () => void;
  showActions?: boolean;
};

function formatRelativeTime(ts: number, locale: string) {
  const diff = Date.now() - ts;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return locale.startsWith("zh") ? "刚刚" : "Just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export function ProjectCoverCard({
  project,
  locale,
  timeSource,
  authorLabel,
  emptySubtitle,
  muted,
  onRestore,
  showActions = true,
}: ProjectCoverCardProps) {
  const router = useRouter();
  const actionsMenuRef = useRef<ProjectCardActionsMenuHandle>(null);
  const canUseActions = showActions && !onRestore;
  const ts =
    timeSource === "lastOpenedAt"
      ? project.lastOpenedAt
      : timeSource === "deletedAt"
        ? project.deletedAt ?? project.updatedAt
        : project.updatedAt;

  const description =
    project.description?.trim() ||
    project.content?.trim().slice(0, 200) ||
    emptySubtitle;

  const openEditor = () => {
    router.push(localePath(locale, projectScriptPath(project.id)));
  };

  const handleClick = () => {
    if (onRestore) {
      onRestore();
      return;
    }
    openEditor();
  };

  return (
    <StackedProjectCard
      onClick={handleClick}
      muted={muted}
      onContextMenu={
        canUseActions
          ? (event) => actionsMenuRef.current?.openFromContextMenu(event)
          : undefined
      }
      actions={
        canUseActions ? (
          <ProjectCardActionsMenu
            ref={actionsMenuRef}
            title={project.title || "Untitled"}
            visibility={project.visibility}
            onOpen={openEditor}
            onSettingsSaved={(patch: ProjectSettingsPatch) =>
              updateAppProjectSettings(project.id, patch)
            }
            onDeleted={() => trashAppProject(project.id)}
          />
        ) : undefined
      }
    >
      <div className="mb-2">
        <h3 className="line-clamp-2 text-base font-semibold text-foreground">
          {project.title || "Untitled"}
        </h3>
      </div>
      <div className="mb-3 flex-1">
        <p className="line-clamp-4 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
            {authorLabel.slice(0, 2).toUpperCase()}
          </span>
          <span className="truncate text-[11px] text-muted-foreground">
            {authorLabel}
          </span>
        </div>
        <span className="shrink-0 text-[10px] text-muted-foreground/80">
          {formatRelativeTime(ts, locale)}
        </span>
      </div>
    </StackedProjectCard>
  );
}
