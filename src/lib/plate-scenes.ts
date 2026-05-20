import type { Descendant } from "slate";

import { extractPlateText } from "@/lib/laper-script/plate-text";

export type PlateSceneItem = {
  id: string;
  heading: string;
};

/** Scene headings extracted from a Slate screenplay value (production list panel). */
export function extractScenesFromPlate(nodes: Descendant[]): PlateSceneItem[] {
  const scenes: PlateSceneItem[] = [];

  nodes.forEach((node, index) => {
    if (!("type" in node) || node.type !== "scene_heading") return;
    const heading = extractPlateText(node).trim() || "UNTITLED SCENE";
    scenes.push({
      id: `scene-${index}`,
      heading,
    });
  });

  if (scenes.length === 0) {
    scenes.push({ id: "scene-0", heading: "Scene 1" });
  }

  return scenes;
}
