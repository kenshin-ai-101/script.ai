import { extractPlateText } from "@laper/loro";

import { resolvePlateNodeId } from "./node-ids";
import type { GrepScriptInput, ScreenplayToolContext, ToolResult } from "./types";

export function executeGrepScript(
  ctx: ScreenplayToolContext,
  input: GrepScriptInput,
): ToolResult {
  const pattern = input.pattern?.trim();
  if (!pattern) {
    return { ok: false, summary: "Empty search pattern" };
  }

  let re: RegExp;
  try {
    re = new RegExp(pattern, "i");
  } catch {
    return { ok: false, summary: `Invalid regex: ${pattern}` };
  }

  const max = Math.min(input.max_matches ?? input.max_results ?? 50, 200);
  const matches: { node_id: string; index: number; excerpt: string }[] = [];

  ctx.plateNodes.forEach((node, index) => {
    if (matches.length >= max) return;
    const text = extractPlateText(node);
    if (re.test(text)) {
      matches.push({
        node_id: resolvePlateNodeId(node, index),
        index,
        excerpt: text.trim().slice(0, 160),
      });
    }
  });

  return {
    ok: true,
    summary: `Found ${matches.length} match(es) for /${pattern}/`,
    data: { matches },
  };
}
