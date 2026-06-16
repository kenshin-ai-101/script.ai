import type { Descendant } from "slate";

import { isPlaceholderSceneHeading } from "@/lib/laper-loro";
import { extractPlateText } from "@/lib/laper-script";
import { parseSceneHeading, type ParsedSceneHeading } from "@/lib/project-script-ui";

export type PlateSceneItem = {
  id: string;
  heading: string;
  /** Index in the Slate `nodes` array for scroll-into-view. */
  nodeIndex: number;
  parsed: ParsedSceneHeading;
};

/** Scene headings extracted from a Slate screenplay value (production list panel). */
export function extractScenesFromPlate(nodes: Descendant[]): PlateSceneItem[] {
  const scenes: PlateSceneItem[] = [];

  nodes.forEach((node, index) => {
    if (!("type" in node) || node.type !== "scene_heading") return;
    if (isPlaceholderSceneHeading(node)) return;
    const heading = extractPlateText(node).trim() || "UNTITLED SCENE";
    scenes.push({
      id: `scene-${index}`,
      heading,
      nodeIndex: index,
      parsed: parseSceneHeading(heading),
    });
  });

  return scenes;
}
