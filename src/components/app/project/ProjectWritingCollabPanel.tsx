"use client";

import { ProjectCollabPanel } from "@/components/app/project/collab/ProjectCollabPanel";

type ProjectWritingCollabPanelProps = {
  projectId: string;
};

/** Collaboration tab body — production `ha` in the writing tool panel. */
export function ProjectWritingCollabPanel({
  projectId,
}: ProjectWritingCollabPanelProps) {
  return <ProjectCollabPanel projectId={projectId} />;
}
