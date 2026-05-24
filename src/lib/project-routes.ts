import {
  DEFAULT_PROJECT_DIMENSION_ID,
  type ProjectDimensionId,
} from "@/lib/project-dimensions";

import { PRODUCTION_DEFAULT_EPISODE_ID } from "@/lib/laper-loro";

/** Default episode segment for single-episode projects (matches laper.ai). */
export const DEFAULT_PROJECT_EPISODE_ID = PRODUCTION_DEFAULT_EPISODE_ID;

const LEGACY_EPISODE_SEGMENT = "ep_1";

/** Map URL segment to stored episode id (local `ep_1` bookmarks → `ep_001`). */
export function resolveEpisodeIdFromPath(segment: string) {
  if (segment === LEGACY_EPISODE_SEGMENT) return DEFAULT_PROJECT_EPISODE_ID;
  return segment;
}

/** Canonical path for a project dimension (e.g. …/ep_001/script). */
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

/** Storyboard dimension with optional `selected=SCENE_xxxxxxxx` query (production URLs). */
export function projectStoryboardPath(
  projectId: string,
  options?: { episodeId?: string; sceneId?: string },
) {
  const episodeId = options?.episodeId ?? DEFAULT_PROJECT_EPISODE_ID;
  const base = projectDimensionPath(projectId, "storyboard", episodeId);
  const sceneId = options?.sceneId?.trim();
  if (!sceneId) return base;
  return `${base}?selected=${encodeURIComponent(sceneId)}`;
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
    segment === "scenes" ||
    segment === "assets"
  ) {
    return segment;
  }
  return DEFAULT_PROJECT_DIMENSION_ID;
}
