"use client";

import { ProjectSidebarProjectMenu } from "@/components/app/project/ProjectSidebarProjectMenu";
import type { ProjectVisibility } from "@/lib/projects";

type ProjectSidebarHeaderProps = {
  projectId: string;
  title: string;
  visibility: ProjectVisibility;
  onProjectUpdated: (patch: { title: string; visibility: ProjectVisibility }) => void;
};

/** Production project title row above dimension links. */
export function ProjectSidebarHeader({
  projectId,
  title,
  visibility,
  onProjectUpdated,
}: ProjectSidebarHeaderProps) {
  return (
    <div className="flex shrink-0 items-center gap-1 px-1 pb-2 pt-1">
      <ProjectSidebarProjectMenu
        projectId={projectId}
        title={title}
        visibility={visibility}
        onProjectUpdated={onProjectUpdated}
      />
    </div>
  );
}
