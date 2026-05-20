import {
  DEFAULT_PROJECT_DIMENSION_ID,
  type ProjectDimensionId,
} from "@/lib/project-dimensions";

/** Default episode segment for single-episode projects (matches laper.ai). */
export const DEFAULT_PROJECT_EPISODE_ID = "ep_1";

/** Canonical path for a project dimension (e.g. …/ep_1/script). */
export function projectDimensionPath(
  projectId: string,
  dimension: ProjectDimensionId,
  episodeId = DEFAULT_PROJECT_EPISODE_ID,
) {
  return `app/project/${projectId}/${episodeId}/${dimension}`;
}

/** Canonical screenplay editor path under a project. */
export function projectScriptPath(
  projectId: string,
  episodeId = DEFAULT_PROJECT_EPISODE_ID,
) {
  return projectDimensionPath(
    projectId,
    DEFAULT_PROJECT_DIMENSION_ID,
    episodeId,
  );
}

/** Parse the active dimension from a pathname (defaults to script). */
export function parseProjectDimensionFromPath(pathname: string) {
  const match = pathname.match(/\/app\/project\/[^/]+\/[^/]+\/([^/]+)/);
  const segment = match?.[1];
  if (
    segment === "script" ||
    segment === "beats" ||
    segment === "characters" ||
    segment === "props" ||
    segment === "locations" ||
    segment === "storyboard" ||
    segment === "scenes"
  ) {
    return segment;
  }
  return DEFAULT_PROJECT_DIMENSION_ID;
}
