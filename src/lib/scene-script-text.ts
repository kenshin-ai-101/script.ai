import type { Descendant } from "slate";

import { extractPlateText } from "@/lib/laper-script";

function findSceneSliceRange(
  nodes: Descendant[] | null | undefined,
  sceneId: string,
): { start: number; end: number } | null {
  if (!nodes?.length) return null;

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
  if (start < 0) return null;

  let end = nodes.length;
  for (let i = start + 1; i < nodes.length; i++) {
    const node = nodes[i];
    if ("type" in node && node.type === "scene_heading") {
      end = i;
      break;
    }
  }
  return { start, end };
}

/** Slate nodes for one scene (heading through next heading, exclusive). */
export function extractSceneScriptNodes(
  nodes: Descendant[] | null | undefined,
  sceneId: string,
): Descendant[] {
  const range = findSceneSliceRange(nodes, sceneId);
  if (!range) return [];
  return nodes!.slice(range.start, range.end);
}

/** Extract screenplay text for one scene (heading through next heading). */
export function extractSceneScriptText(
  nodes: Descendant[] | null | undefined,
  sceneId: string,
): string {
  const slice = extractSceneScriptNodes(nodes, sceneId);
  if (!slice.length) return "";

  const lines: string[] = [];
  for (const node of slice) {
    const text = extractPlateText(node).trim();
    if (text) lines.push(text);
  }
  return lines.join("\n\n");
}
