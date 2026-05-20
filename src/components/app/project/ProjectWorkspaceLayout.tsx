"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { ProjectDimensionRail } from "@/components/app/project/ProjectDimensionRail";
import { ProjectListPanel } from "@/components/app/project/ProjectListPanel";
import { ProjectScriptProvider } from "@/components/app/project/project-script-context";
import { loadAppProjectScript } from "@/lib/projects";
import type { ProjectDimensionId } from "@/lib/project-dimensions";
import { parseProjectDimensionFromPath } from "@/lib/project-routes";

type ProjectWorkspaceLayoutProps = {
  projectId: string;
  episodeId: string;
  children: React.ReactNode;
};

/** Production ClassicProject shell: dimension rail + list column + main stage. */
export function ProjectWorkspaceLayout({
  projectId,
  episodeId,
  children,
}: ProjectWorkspaceLayoutProps) {
  const pathname = usePathname();
  const activeDimension = parseProjectDimensionFromPath(
    pathname,
  ) as ProjectDimensionId;
  const [projectTitle, setProjectTitle] = useState("");

  useEffect(() => {
    let cancelled = false;
    void loadAppProjectScript(projectId)
      .then((project) => {
        if (!cancelled) setProjectTitle(project.title);
      })
      .catch(() => {
        if (!cancelled) setProjectTitle("");
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  return (
    <ProjectScriptProvider projectId={projectId}>
      <div className="flex h-full min-h-0 w-full bg-background">
        <ProjectDimensionRail
          projectId={projectId}
          episodeId={episodeId}
          activeDimension={activeDimension}
        />
        <ProjectListPanel
          dimension={activeDimension}
          projectTitle={projectTitle}
        />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </ProjectScriptProvider>
  );
}
