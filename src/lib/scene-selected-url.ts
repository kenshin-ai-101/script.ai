import type { ProjectDimensionId } from "@/lib/project-dimensions";

const SCENE_SELECTED_DIMENSIONS: ProjectDimensionId[] = ["scenes", "storyboard"];

/** Dimensions that sync `?selected=SCENE_xxxxxxxx` in the URL bar. */
export function dimensionUsesSceneSelectedParam(
  dimension: ProjectDimensionId,
): boolean {
  return SCENE_SELECTED_DIMENSIONS.includes(dimension);
}

export function replaceSceneSelectedInUrl(
  pathname: string,
  searchParams: URLSearchParams,
  sceneId: string,
) {
  const next = new URLSearchParams(searchParams.toString());
  next.set("selected", sceneId);
  window.history.replaceState(null, "", `${pathname}?${next.toString()}`);
}
