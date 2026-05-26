import { extractPlateText } from "@laper/loro";

import { nodeLabelWithId } from "./edit-script";
import { resolvePlateNodeId } from "./node-ids";
import { buildScriptOutlineFromPlate } from "./script-outline";
import type {
  ReadScriptInput,
  ScopeMode,
  ScreenplayToolContext,
  ToolResult,
} from "./types";

type NormalizedReadScriptScope = {
  mode: ScopeMode;
  scene_number?: number;
  scene_id?: string;
  node_index?: number;
  from_index?: number;
  to_index?: number;
};

function numberValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeReadScriptScope(input: ReadScriptInput): NormalizedReadScriptScope {
  const record = (input ?? {}) as unknown as Record<string, unknown>;
  const nested =
    record.scope && typeof record.scope === "object"
      ? (record.scope as Record<string, unknown>)
      : {};
  const raw = { ...record, ...nested };
  const mode = stringValue(raw.mode) as ScopeMode | undefined;
  const line = numberValue(raw.line);
  const startLine = numberValue(raw.start_line);
  const endLine = numberValue(raw.end_line);
  return {
    mode: mode ?? "outline",
    scene_number: numberValue(raw.scene_number),
    scene_id: stringValue(raw.scene_id),
    node_index: numberValue(raw.node_index) ?? (line != null ? line - 1 : undefined),
    from_index:
      numberValue(raw.from_index) ?? (startLine != null ? startLine - 1 : undefined),
    to_index: numberValue(raw.to_index) ?? (endLine != null ? endLine - 1 : undefined),
  };
}

function nodeType(node: unknown): string {
  return node && typeof node === "object" && "type" in node
    ? String((node as { type?: unknown }).type)
    : "block";
}

function nodeAttrs(node: unknown) {
  if (!node || typeof node !== "object") return {};
  const attrs: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "children" || key === "type") continue;
    attrs[key] = value;
  }
  return attrs;
}

function scriptNode(node: unknown, index: number) {
  return {
    node_id: resolvePlateNodeId(node, index),
    index,
    type: nodeType(node),
    attrs: nodeAttrs(node),
    text: extractPlateText(node).trim(),
  };
}

export function executeReadScript(
  ctx: ScreenplayToolContext,
  input: ReadScriptInput,
): ToolResult {
  const nodes = ctx.plateNodes;
  const scope = normalizeReadScriptScope(input);
  const { mode } = scope;

  if (mode === "full") {
    const scriptNodes = nodes.map((n, i) => scriptNode(n, i));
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

  if (mode === "node" && scope.node_index != null) {
    const i = scope.node_index;
    const node = nodes[i];
    if (!node) {
      return { ok: false, summary: `Node index ${i} out of range` };
    }
    return {
      ok: true,
      summary: `Read node #${i}`,
      data: scriptNode(node, i),
    };
  }

  if (mode === "cursor" && ctx.selectedSceneNodeIndex != null) {
    const i = ctx.selectedSceneNodeIndex;
    const node = nodes[i];
    return {
      ok: true,
      summary: `Read cursor node #${i}`,
      data: node ? scriptNode(node, i) : { text: "" },
    };
  }

  if (mode === "scene" && scope.scene_id) {
    const start = nodes.findIndex((node, index) => {
      if (nodeType(node) !== "scene_heading") return false;
      const attrs = nodeAttrs(node);
      return (
        attrs.sceneId === scope.scene_id ||
        attrs.scene_id === scope.scene_id ||
        resolvePlateNodeId(node, index) === scope.scene_id
      );
    });
    if (start < 0) {
      return { ok: false, summary: `Scene ${scope.scene_id} not found` };
    }
    let end = nodes.length;
    for (let i = start + 1; i < nodes.length; i++) {
      if (nodeType(nodes[i]) === "scene_heading") {
        end = i;
        break;
      }
    }
    const sceneNodes = nodes
      .slice(start, end)
      .map((node, offset) => scriptNode(node, start + offset));
    return {
      ok: true,
      summary: `Read scene ${scope.scene_id}`,
      data: {
        nodes: sceneNodes,
        text: sceneNodes.map((n) => n.text).join("\n"),
      },
    };
  }

  if (mode === "scene" && scope.scene_number != null) {
    let sceneIdx = 0;
    const sceneNodes: ReturnType<typeof scriptNode>[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (nodeType(n) === "scene_heading") {
        sceneIdx += 1;
        if (sceneIdx > scope.scene_number) break;
      }
      if (sceneIdx === scope.scene_number) {
        sceneNodes.push(scriptNode(nodes[i], i));
      }
    }
    return {
      ok: true,
      summary: `Read scene ${scope.scene_number}`,
      data: {
        nodes: sceneNodes,
        text: sceneNodes.map((n) => n.text).join("\n"),
      },
    };
  }

  if (mode === "range") {
    const from = Math.max(0, scope.from_index ?? 0);
    const to = Math.min(nodes.length - 1, scope.to_index ?? nodes.length - 1);
    const slice = nodes
      .slice(from, to + 1)
      .map((n, offset) => scriptNode(n, from + offset));
    return {
      ok: true,
      summary: `Read nodes ${from}–${to}`,
      data: {
        nodes: slice,
        text: slice.map((n) => n.text).join("\n"),
      },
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
