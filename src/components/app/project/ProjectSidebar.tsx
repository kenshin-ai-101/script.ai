"use client";

import { useEffect, useState } from "react";

import { ProjectDimensionNav } from "@/components/app/project/ProjectDimensionNav";
import { ProjectListPanel } from "@/components/app/project/ProjectListPanel";
import { ProjectSidebarFooter } from "@/components/app/project/ProjectSidebarFooter";
import { ProjectSidebarHeader } from "@/components/app/project/ProjectSidebarHeader";
import { ProjectSidebarSection } from "@/components/app/project/ProjectSidebarSection";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  getProjectDimension,
  type ProjectDimensionId,
} from "@/lib/project-dimensions";
import { loadAppProjectScript, type ProjectVisibility } from "@/lib/projects";

type ProjectSidebarProps = {
  projectId: string;
  episodeId: string;
  activeDimension: ProjectDimensionId;
  visible: boolean;
};

/** Production `Gn` — project sidebar (dimensions + entity list). */
export function ProjectSidebar({
  projectId,
  episodeId,
  activeDimension,
  visible,
}: ProjectSidebarProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const config = getProjectDimension(activeDimension);
  const listTitle = p.listTitles[config.listTitleKey];
  const [projectTitle, setProjectTitle] = useState("");
  const [projectVisibility, setProjectVisibility] =
    useState<ProjectVisibility>("private");

  useEffect(() => {
    let cancelled = false;
    void loadAppProjectScript(projectId)
      .then((project) => {
        if (!cancelled) {
          setProjectTitle(project.title);
          setProjectVisibility(project.visibility);
        }
      })
      .catch(() => {
        if (!cancelled) setProjectTitle("");
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (!visible) return null;

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <ProjectSidebarHeader
        projectId={projectId}
        title={projectTitle}
        visibility={projectVisibility}
        onProjectUpdated={(patch) => {
          setProjectTitle(patch.title);
          setProjectVisibility(patch.visibility);
        }}
      />
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
        <ProjectSidebarSection>
          <ProjectDimensionNav
            projectId={projectId}
            episodeId={episodeId}
            activeDimension={activeDimension}
          />
        </ProjectSidebarSection>
        {activeDimension !== "assets" ? (
          <ProjectSidebarSection title={listTitle} noContentPadding>
            <ProjectListPanel dimension={activeDimension} />
          </ProjectSidebarSection>
        ) : null}
      </div>
      <ProjectSidebarFooter />
    </div>
  );
}
