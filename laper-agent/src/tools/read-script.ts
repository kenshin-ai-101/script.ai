import { extractPlateText } from "@laper/loro";

import { nodeLabelWithId } from "./edit-script";
import { resolvePlateNodeId } from "./node-ids";
import { buildScriptOutlineFromPlate } from "./script-outline";
import type { ReadScriptInput, ScreenplayToolContext, ToolResult } from "./types";

export function executeReadScript(
  ctx: ScreenplayToolContext,
  input: ReadScriptInput,
): ToolResult {
  const nodes = ctx.plateNodes;
  const { mode } = input.scope;

  if (mode === "full") {
    const scriptNodes = nodes.map((n, i) => ({
      node_id: resolvePlateNodeId(n, i),
      type:
        n && typeof n === "object" && "type" in n
          ? String((n as { type?: unknown }).type)
          : "block",
      text: extractPlateText(n).trim(),
    }));
    const text = scriptNodes
      .map((row) => row.text)
      .filter(Boolean)
      .join("\n");
    return {
      ok: true,
      summary: `Read full script (${nodes.length} nodes)`,
      data: {
        mode: "full",
        node_count: nodes.length,
        text,
        nodes: scriptNodes,
        labeled: nodes.map((n, i) => nodeLabelWithId(n, i)).join("\n"),
      },
    };
  }

  if (mode === "node" && input.scope.node_index != null) {
    const i = input.scope.node_index;
    const node = nodes[i];
    if (!node) {
      return { ok: false, summary: `Node index ${i} out of range` };
    }
    return {
      ok: true,
      summary: `Read node #${i}`,
      data: { text: extractPlateText(node) },
    };
  }

  if (mode === "cursor" && ctx.selectedSceneNodeIndex != null) {
    const i = ctx.selectedSceneNodeIndex;
    const node = nodes[i];
    return {
      ok: true,
      summary: `Read cursor node #${i}`,
      data: { text: node ? extractPlateText(node) : "" },
    };
  }

  if (mode === "scene" && input.scope.scene_number != null) {
    let sceneIdx = 0;
    const chunks: string[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const nodeType =
        n && typeof n === "object" && "type" in n
          ? String((n as { type?: unknown }).type)
          : "";
      if (nodeType === "scene_heading") {
        sceneIdx += 1;
        if (sceneIdx > input.scope.scene_number!) break;
      }
      if (sceneIdx === input.scope.scene_number) {
        chunks.push(extractPlateText(nodes[i]));
      }
    }
    return {
      ok: true,
      summary: `Read scene ${input.scope.scene_number}`,
      data: { text: chunks.join("\n") },
    };
  }

  if (mode === "range") {
    const from = input.scope.from_index ?? 0;
    const to = input.scope.to_index ?? nodes.length - 1;
    const slice = nodes.slice(from, to + 1).map((n) => extractPlateText(n));
    return {
      ok: true,
      summary: `Read nodes ${from}–${to}`,
      data: { text: slice.join("\n") },
    };
  }

  if (mode === "outline") {
    const outline = buildScriptOutlineFromPlate(nodes);
    return {
      ok: true,
      summary: `Read script outline (${outline.total_scenes} scene(s))`,
      data: outline,
    };
  }

  return {
    ok: false,
    summary: `Unsupported scope mode: ${mode}`,
  };
}
