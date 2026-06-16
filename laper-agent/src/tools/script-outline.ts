import { extractPlateText, isPlaceholderSceneHeading } from "@laper/loro";

import { resolvePlateNodeId } from "./node-ids";

export type ScriptOutlineScene = {
  scene_number: number;
  heading: string;
  node_id: string;
  scene_id: string;
  line: number;
  char_count: number;
  summary: string;
};

export type ScriptOutlineOutput = {
  mode: "outline";
  scenes: ScriptOutlineScene[];
  total_scenes: number;
};

function nodeType(node: unknown): string {
  if (!node || typeof node !== "object" || !("type" in node)) return "";
  return String((node as { type?: unknown }).type);
}

function sceneIdFromHeading(node: unknown, fallback: string): string {
  if (!node || typeof node !== "object") return fallback;
  const record = node as { sceneId?: unknown };
  if (typeof record.sceneId === "string" && record.sceneId.trim()) {
    return record.sceneId.trim();
  }
  return fallback;
}

function charCountBetween(nodes: unknown[], from: number, to: number): number {
  let count = 0;
  for (let i = from + 1; i < to; i++) {
    const text = extractPlateText(nodes[i] ?? null);
    count += text.replace(/\s+/g, "").length;
  }
  return count;
}

function sceneSummary(nodes: unknown[], from: number, to: number): string {
  for (let i = from + 1; i < to; i++) {
    const type = nodeType(nodes[i]);
    if (type === "action" || type === "dialogue" || type === "general") {
      const text = extractPlateText(nodes[i]).trim();
      if (text) return text.slice(0, 200);
    }
  }
  return "";
}

/** Production `read_script` scope.mode === "outline" payload. */
export function buildScriptOutlineFromPlate(
  nodes: unknown[],
): ScriptOutlineOutput {
  const scenes: ScriptOutlineScene[] = [];
  const headingIndices: number[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (nodeType(node) === "scene_heading" && !isPlaceholderSceneHeading(node as never)) {
      headingIndices.push(i);
    }
  }

  headingIndices.forEach((startIdx, order) => {
    const endIdx =
      order + 1 < headingIndices.length
        ? headingIndices[order + 1]!
        : nodes.length;
    const headingNode = nodes[startIdx];
    const heading = extractPlateText(headingNode).trim() || `Scene ${order + 1}`;
    scenes.push({
      scene_number: order + 1,
      heading,
      node_id: resolvePlateNodeId(headingNode, startIdx),
      scene_id: sceneIdFromHeading(headingNode, `scene_idx_${order + 1}`),
      line: startIdx + 1,
      char_count: charCountBetween(nodes, startIdx, endIdx),
      summary: sceneSummary(nodes, startIdx, endIdx),
    });
  });

  return {
    mode: "outline",
    scenes,
    total_scenes: scenes.length,
  };
}
