import { extractPlateText } from "@laper/loro";

import { resolvePlateNodeId } from "./node-ids";
import type { FindNodeInput, ScreenplayToolContext, ToolResult } from "./types";

function nodeType(node: unknown): string {
  if (!node || typeof node !== "object" || !("type" in node)) return "block";
  return String((node as { type?: unknown }).type ?? "block");
}

function brief(node: unknown): string {
  return extractPlateText(node).trim().slice(0, 160);
}

export function executeFindNode(
  ctx: ScreenplayToolContext,
  input: FindNodeInput,
): ToolResult {
  const selector = input.selector;
  if (!selector) return { ok: false, summary: "find_node requires selector" };

  const matches: { node_id: string; index: number; type: string; brief: string }[] = [];
  const push = (index: number) => {
    const node = ctx.plateNodes[index];
    if (!node) return;
    matches.push({
      node_id: resolvePlateNodeId(node, index),
      index,
      type: nodeType(node),
      brief: brief(node),
    });
  };

  switch (selector.by) {
    case "cursor": {
      if (ctx.selectedSceneNodeIndex == null) {
        return { ok: false, summary: "No selected node" };
      }
      push(ctx.selectedSceneNodeIndex);
      break;
    }
    case "line": {
      if (!selector.line || selector.line < 1) {
        return { ok: false, summary: "selector.line must be a positive number" };
      }
      push(selector.line - 1);
      break;
    }
    case "scene_number": {
      if (!selector.scene_number || selector.scene_number < 1) {
        return {
          ok: false,
          summary: "selector.scene_number must be a positive number",
        };
      }
      let sceneNo = 0;
      for (let i = 0; i < ctx.plateNodes.length; i++) {
        if (nodeType(ctx.plateNodes[i]) !== "scene_heading") continue;
        sceneNo += 1;
        if (sceneNo === selector.scene_number) {
          push(i);
          break;
        }
      }
      break;
    }
    case "character_name": {
      const needle = selector.character_name?.trim().toUpperCase();
      if (!needle) {
        return { ok: false, summary: "selector.character_name is required" };
      }
      for (let i = 0; i < ctx.plateNodes.length; i++) {
        if (nodeType(ctx.plateNodes[i]) !== "character") continue;
        if (brief(ctx.plateNodes[i]).toUpperCase().includes(needle)) push(i);
      }
      break;
    }
    case "type": {
      const type = selector.type?.trim();
      if (!type) return { ok: false, summary: "selector.type is required" };
      for (let i = 0; i < ctx.plateNodes.length; i++) {
        if (nodeType(ctx.plateNodes[i]) === type) push(i);
      }
      break;
    }
    default:
      return { ok: false, summary: `Unsupported selector: ${selector.by}` };
  }

  return {
    ok: true,
    summary: `find_node: ${matches.length} match(es)`,
    data: { matches: matches.slice(0, 50) },
  };
}
