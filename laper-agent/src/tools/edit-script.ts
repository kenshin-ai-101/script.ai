import { extractPlateText, syncScenesFromPlate } from "@laper/loro";
import type { Descendant } from "slate";

import { validateHollywoodInsert } from "./hollywood-order";
import { resolvePlateNodeId, resolvePlateNodeIndex } from "./node-ids";
import { patchSceneHeadingFromAttrs, toolNodeToDescendant } from "./tool-nodes";
import type {
  EditScriptInput,
  EditScriptPosition,
  ScreenplayToolContext,
  ToolResult,
  ToolScriptNode,
} from "./types";

function elementType(node: Descendant): string | null {
  if (!node || typeof node !== "object" || !("type" in node)) return null;
  return String((node as { type?: string }).type);
}

function resolveInsertIndex(
  nodes: Descendant[],
  position: EditScriptPosition,
): number {
  const len = nodes.length;
  if (position.at_end) return len;
  if (position.after_node_id) {
    const idx = resolvePlateNodeIndex(nodes, position.after_node_id);
    return idx >= 0 ? idx + 1 : -1;
  }
  if (position.before_node_id) {
    const idx = resolvePlateNodeIndex(nodes, position.before_node_id);
    return idx >= 0 ? idx : -1;
  }
  if (position.at_line != null) {
    return Math.max(0, Math.min(position.at_line - 1, len));
  }
  return -1;
}

function validateToolNodes(nodes: ToolScriptNode[]): string | null {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.nodetype === "character") {
      const name = n.character_name?.trim();
      if (!n.character_id && !name) {
        return `nodes[${i}] character requires character_id or character_name`;
      }
    }
    if (n.nodetype === "scene_heading") {
      if (!n.location_id && !n.location_name?.trim()) {
        return `nodes[${i}] scene_heading requires location_id or location_name`;
      }
    }
  }
  return null;
}

function setNodeText(node: Descendant, text: string): Descendant {
  if ("text" in node && typeof (node as { text?: string }).text === "string") {
    return { ...node, text };
  }
  if ("children" in node && Array.isArray((node as { children: Descendant[] }).children)) {
    const children = (node as { children: Descendant[] }).children;
    if (children.length === 0) {
      return { ...node, children: [{ text }] } as Descendant;
    }
    return {
      ...node,
      children: [{ ...children[0], text }, ...children.slice(1)],
    } as Descendant;
  }
  return node;
}

function applyNodeAttrs(
  node: Descendant,
  attrs: Record<string, unknown>,
): Descendant {
  if (elementType(node) === "scene_heading") {
    return patchSceneHeadingFromAttrs(node, attrs);
  }
  const next = { ...node } as Descendant & Record<string, unknown>;
  for (const [key, value] of Object.entries(attrs)) {
    const attrKey =
      key === "character_id"
        ? "characterId"
        : key === "location_id"
          ? "locationId"
          : key === "scene_id"
            ? "sceneId"
            : key;
    if (value === null) {
      delete next[attrKey];
    } else {
      next[attrKey] = value;
    }
  }
  return next as Descendant;
}

function sceneIdsFromNodes(nodes: Descendant[]) {
  return nodes.flatMap((node) => {
    if (elementType(node) !== "scene_heading") return [];
    const sceneId = (node as { sceneId?: unknown }).sceneId;
    return typeof sceneId === "string" && sceneId.trim() ? [sceneId] : [];
  });
}

function runEdit(
  nodes: Descendant[],
  input: EditScriptInput,
): { ok: boolean; nodes: Descendant[]; data?: Record<string, unknown>; error?: string } {
  const op = input.op;

  if (op === "insert") {
    if (!input.nodes?.length) {
      return { ok: false, nodes, error: "insert requires nodes" };
    }
    if (!input.position) {
      return { ok: false, nodes, error: "insert requires position" };
    }
    const insertAt = resolveInsertIndex(nodes, input.position);
    if (insertAt < 0) {
      return { ok: false, nodes, error: "position node_id not found" };
    }
    const before = insertAt > 0 ? nodes[insertAt - 1] : null;
    const after = insertAt < nodes.length ? nodes[insertAt] : null;
    const hollywood = validateHollywoodInsert(input.nodes, before, after);
    if (hollywood) return { ok: false, nodes, error: hollywood };
    const entityErr = validateToolNodes(input.nodes);
    if (entityErr) return { ok: false, nodes, error: entityErr };

    const inserted = input.nodes.map(toolNodeToDescendant);
    const next = [
      ...nodes.slice(0, insertAt),
      ...inserted,
      ...nodes.slice(insertAt),
    ];
    const ids: string[] = [];
    for (let i = 0; i < inserted.length; i++) {
      ids.push(resolvePlateNodeId(next[insertAt + i], insertAt + i));
    }
    return {
      ok: true,
      nodes: next,
      data: {
        op,
        inserted_node_ids: ids,
        inserted_count: inserted.length,
        line_range: [insertAt + 1, insertAt + inserted.length],
      },
    };
  }

  if (op === "patch") {
    if (!input.updates?.length) {
      return { ok: false, nodes, error: "patch requires updates" };
    }
    const next = [...nodes];
    const failed: { node_id: string; reason: string }[] = [];
    let applied = 0;

    for (const update of input.updates) {
      const idx = resolvePlateNodeIndex(next, update.node_id);
      if (idx < 0) {
        failed.push({ node_id: update.node_id, reason: "node_id not found" });
        continue;
      }
      let node = next[idx];
      if (update.set_text !== undefined) {
        node = setNodeText(node, update.set_text);
      }
      if (update.set_attrs) {
        node = applyNodeAttrs(node, update.set_attrs);
      }
      next[idx] = node;
      applied += 1;
    }

    return {
      ok: failed.length === 0,
      nodes: next,
      data: { op, applied, failed },
      error: failed.length ? "some patch updates failed" : undefined,
    };
  }

  if (op === "replace") {
    if (!input.start_node_id || !input.end_node_id) {
      return { ok: false, nodes, error: "replace requires start_node_id and end_node_id" };
    }
    if (!Array.isArray(input.replacement)) {
      return { ok: false, nodes, error: "replace requires replacement array" };
    }
    const start = resolvePlateNodeIndex(nodes, input.start_node_id);
    const end = resolvePlateNodeIndex(nodes, input.end_node_id);
    if (start < 0 || end < 0) {
      return { ok: false, nodes, error: "node_id not found" };
    }
    if (start > end) {
      return { ok: false, nodes, error: "start_node_id is after end_node_id" };
    }

    const replacement = input.replacement;
    if (replacement.length > 0) {
      const before = start > 0 ? nodes[start - 1] : null;
      const after = end < nodes.length - 1 ? nodes[end + 1] : null;
      const hollywood = validateHollywoodInsert(replacement, before, after);
      if (hollywood) return { ok: false, nodes, error: hollywood };
      const entityErr = validateToolNodes(replacement);
      if (entityErr) return { ok: false, nodes, error: entityErr };
    }

    const inserted = replacement.map(toolNodeToDescendant);
    const next = [
      ...nodes.slice(0, start),
      ...inserted,
      ...nodes.slice(end + 1),
    ];
    const ids = inserted.map((_, i) => resolvePlateNodeId(next[start + i], start + i));
    return {
      ok: true,
      nodes: next,
      data: {
        op,
        removed_count: end - start + 1,
        inserted_count: inserted.length,
        inserted_node_ids: ids,
      },
    };
  }

  if (op === "delete") {
    if (!input.target) {
      return { ok: false, nodes, error: "delete requires target" };
    }
    let indices: number[] = [];
    if ("node_ids" in input.target && input.target.node_ids.length) {
      indices = input.target.node_ids
        .map((id: string) => resolvePlateNodeIndex(nodes, id))
        .filter((i: number) => i >= 0);
    } else if ("range" in input.target) {
      const start = resolvePlateNodeIndex(
        nodes,
        input.target.range.start_node_id,
      );
      const end = resolvePlateNodeIndex(nodes, input.target.range.end_node_id);
      if (start < 0 || end < 0) {
        return { ok: false, nodes, error: "range node_id not found" };
      }
      for (let i = start; i <= end; i++) indices.push(i);
    }
    if (indices.length === 0) {
      return { ok: true, nodes, data: { op, deleted_count: 0 } };
    }
    indices.sort((a, b) => b - a);
    const next = [...nodes];
    for (const idx of indices) {
      next.splice(idx, 1);
    }
    return {
      ok: true,
      nodes: next,
      data: { op, deleted_count: indices.length },
    };
  }

  if (op === "move") {
    if (!input.node_ids?.length) {
      return { ok: false, nodes, error: "move requires node_ids" };
    }
    if (!input.position) {
      return { ok: false, nodes, error: "move requires position" };
    }
    const indices = input.node_ids.map((id) => resolvePlateNodeIndex(nodes, id));
    if (indices.some((i) => i < 0)) {
      return { ok: false, nodes, error: "node_id not found" };
    }
    const sorted = [...indices].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1] + 1) {
        return { ok: false, nodes, error: "node_ids must be consecutive" };
      }
    }
    const start = sorted[0]!;
    const end = sorted[sorted.length - 1]!;
    const block = nodes.slice(start, end + 1);
    const without = [...nodes.slice(0, start), ...nodes.slice(end + 1)];
    let dest = resolveInsertIndex(without, input.position);
    if (dest < 0) {
      return { ok: false, nodes, error: "position node_id not found" };
    }
    if (dest > start) dest -= block.length;
    const next = [
      ...without.slice(0, dest),
      ...block,
      ...without.slice(dest),
    ];
    return {
      ok: true,
      nodes: next,
      data: { op, moved_count: block.length },
    };
  }

  return { ok: false, nodes, error: `unknown op: ${op}` };
}

function currentPlateNodes(ctx: ScreenplayToolContext): Descendant[] {
  if (ctx.plateNodesLive) return ctx.plateNodesLive.current;
  return ctx.plateNodes;
}

export async function executeEditScript(
  ctx: ScreenplayToolContext,
  input: EditScriptInput,
): Promise<ToolResult> {
  if (!ctx.writePlate) {
    return {
      ok: false,
      summary: "Script editor not ready — open the Script view first",
    };
  }

  const run = runEdit([...currentPlateNodes(ctx)], input);
  if (!run.ok) {
    return {
      ok: false,
      summary: run.error ?? `edit_script.${input.op} failed`,
      data: { ...run.data, error: run.error, op: input.op },
    };
  }

  let next = run.nodes;
  if (ctx.projectDoc) {
    next = syncScenesFromPlate(ctx.projectDoc, next, ctx.episodeId);
  }

  try {
    await ctx.writePlate(next);
  } catch (err) {
    const message = err instanceof Error ? err.message : "writePlate failed";
    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      await ctx.writePlate(next);
    } catch (retryErr) {
      const retryMessage =
        retryErr instanceof Error ? retryErr.message : "writePlate failed";
      return { ok: false, summary: retryMessage || message, data: { op: input.op } };
    }
  }

  if (ctx.plateNodesLive) {
    ctx.plateNodesLive.current = next;
  }

  return {
    ok: true,
    summary: `edit_script.${input.op} applied (${next.length} nodes)`,
    data: {
      ...run.data,
      scene_ids: sceneIdsFromNodes(next),
    },
  };
}

/** Include node_id in read output for edit_script targeting. */
export function nodeLabelWithId(
  node: unknown,
  index: number,
): string {
  const id = resolvePlateNodeId(node, index);
  if (!node || typeof node !== "object") return `${id}: node ${index}`;
  const record = node as Record<string, unknown>;
  const type = String(record.type ?? "block");
  const text = extractPlateText(node).trim().slice(0, 120);
  return text ? `${id} ${type} #${index}: ${text}` : `${id} ${type} #${index}`;
}
