import type { LoroShot } from "@/lib/laper-loro";

/** Production shot card id, e.g. 01-02 (scene index + shot index). */
export function formatStoryboardShotId(
  sceneIndex: number,
  shotIndex: number,
  shot: LoroShot,
): string {
  const custom = shot.shotNumber?.trim();
  if (custom) return custom;
  const scenePart = String(sceneIndex + 1).padStart(2, "0");
  const shotPart = String(shotIndex + 1).padStart(2, "0");
  return `${scenePart}-${shotPart}`;
}

/** One-line shot summary on the card, e.g. "MS eye". */
export function storyboardShotSummary(shot: LoroShot): string {
  const size = shot.size?.trim();
  const desc = shot.description?.trim();
  if (size && desc) return `${size} ${desc}`;
  return desc || size || "—";
}
