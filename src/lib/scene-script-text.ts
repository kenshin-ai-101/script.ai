import type { Descendant } from "slate";

import { extractPlateText } from "@/lib/laper-script";

/** Extract screenplay text for one scene (heading through next heading). */
export function extractSceneScriptText(
  nodes: Descendant[] | null | undefined,
  sceneId: string,
): string {
  if (!nodes?.length) return "";

  let start = -1;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      "type" in node &&
      node.type === "scene_heading" &&
      (node as { sceneId?: string }).sceneId === sceneId
    ) {
      start = i;
      break;
    }
  }
  if (start < 0) return "";

  const lines: string[] = [];
  for (let i = start; i < nodes.length; i++) {
    const node = nodes[i];
    if (i > start && "type" in node && node.type === "scene_heading") break;
    const text = extractPlateText(node).trim();
    if (text) lines.push(text);
  }
  return lines.join("\n\n");
}
