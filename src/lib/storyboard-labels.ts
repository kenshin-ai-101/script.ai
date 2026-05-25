import type { LoroShot } from "@/lib/laper-loro";

/** Production shot card id, e.g. 01-02 (scene column index + shot index). */
export function formatStoryboardShotId(
  sceneIndex: number,
  shotIndex: number,
): string {
  const scenePart = String(sceneIndex + 1).padStart(2, "0");
  const shotPart = String(shotIndex + 1).padStart(2, "0");
  return `${scenePart}-${shotPart}`;
}

/** Default shot number when creating a shot in a scene. */
export function defaultStoryboardShotNumber(
  sceneIndex: number,
  shotIndex: number,
): string {
  return formatStoryboardShotId(sceneIndex, shotIndex);
}

/** One-line shot summary on the card, e.g. "MS eye". */
export function storyboardShotSummary(shot: LoroShot): string {
  const size = shot.size?.trim();
  const desc = shot.description?.trim();
  if (size && desc) return `${size} ${desc}`;
  return desc || size || "—";
}
