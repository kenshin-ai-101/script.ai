import type { UIMessage } from "ai";

/** User-visible labels for completed tool calls (matches production chat.laper.ai). */
export type ToolStatusLabels = {
  read_script_full: string;
  read_script_outline: string;
  read_script_scene: string;
  read_entities_outline: string;
  read_entities_project: string;
  read_entities_beats: string;
  read_entities_characters: string;
  read_entities_locations: string;
  grep_script: string;
  edit_script: string;
  edit_entities: string;
  edit_project_meta: string;
  edit_characters: string;
  edit_locations: string;
  edit_beats: string;
  edit_scenes: string;
};

export type ToolStatusEvent = {
  id: string;
  label: string;
};

export const defaultToolStatusLabelsZh: ToolStatusLabels = {
  read_script_full: "已查阅剧本全文",
  read_script_outline: "已查阅剧本大纲",
  read_script_scene: "已查阅场次",
  read_entities_outline: "已查阅剧本大纲",
  read_entities_project: "已查看项目信息列表",
  read_entities_beats: "已查看节拍列表",
  read_entities_characters: "已查看人物列表",
  read_entities_locations: "已查看地点列表",
  grep_script: "已检索剧本",
  edit_script: "已更新剧本",
  edit_entities: "已更新项目资料",
  edit_project_meta: "已更新项目信息",
  edit_characters: "已创建人物",
  edit_locations: "已创建地点",
  edit_beats: "已修改节拍",
  edit_scenes: "已创建场次",
};

function partRecord(part: unknown): Record<string, unknown> | null {
  return part && typeof part === "object"
    ? (part as Record<string, unknown>)
    : null;
}

function isToolPartDone(p: Record<string, unknown>): boolean {
  const s = String(p.state ?? "");
  return (
    s === "output-available" ||
    s === "result" ||
    s === "done" ||
    p.type === "tool-result"
  );
}

function toolNameFromPart(p: Record<string, unknown>): string | null {
  if (typeof p.toolName === "string") return p.toolName;
  const type = String(p.type ?? "");
  if (type.startsWith("tool-")) return type.slice(5);
  return null;
}

function argsFromPart(p: Record<string, unknown>): unknown {
  if ("input" in p) return p.input;
  if ("args" in p) return p.args;
  return undefined;
}

function stringArg(args: unknown, key: string): string | undefined {
  if (!args || typeof args !== "object") return undefined;
  const value = (args as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

function hasNodeType(args: unknown, nodetype: string): boolean {
  if (!args || typeof args !== "object") return false;
  const nodes = (args as Record<string, unknown>).nodes;
  if (!Array.isArray(nodes)) return false;
  return nodes.some(
    (node) =>
      node &&
      typeof node === "object" &&
      (node as Record<string, unknown>).nodetype === nodetype,
  );
}

function labelForTool(
  toolName: string,
  args: unknown,
  labels: ToolStatusLabels,
): string | null {
  if (toolName === "read_script") {
    const scope =
      args &&
      typeof args === "object" &&
      "scope" in args &&
      (args as { scope?: { mode?: string } }).scope?.mode;
    const mode = scope ?? stringArg(args, "mode");
    if (mode === "full") return labels.read_script_full;
    if (mode === "outline") return labels.read_script_outline;
    if (mode === "scene") return labels.read_script_scene;
    return labels.read_script_full;
  }
  if (toolName === "read_entities") {
    const entityType =
      args &&
      typeof args === "object" &&
      "entity_type" in args &&
      (args as { entity_type?: string }).entity_type;
    switch (entityType) {
      case "project_meta":
        return labels.read_entities_project;
      case "outline":
        return labels.read_entities_outline;
      case "beats":
        return labels.read_entities_beats;
      case "characters":
        return labels.read_entities_characters;
      case "locations":
        return labels.read_entities_locations;
      default:
        return labels.read_entities_project;
    }
  }
  if (toolName === "grep_script") return labels.grep_script;
  if (toolName === "edit_script") {
    const op = stringArg(args, "op");
    if (op === "insert" && hasNodeType(args, "scene_heading")) {
      return labels.edit_scenes;
    }
    return labels.edit_script;
  }
  if (toolName === "edit_entities" || toolName === "edit_entity") {
    const op = stringArg(args, "op");
    const entityType = stringArg(args, "entity_type");
    if (op === "update_project_meta") return labels.edit_project_meta;
    if (
      /^(upsert|create|update|replace)_characters$/.test(op ?? "") ||
      op === "create_character" ||
      op === "update_character" ||
      entityType === "character" ||
      entityType === "characters"
    ) {
      return labels.edit_characters;
    }
    if (
      /^(upsert|create|update|replace)_locations$/.test(op ?? "") ||
      op === "create_location" ||
      op === "update_location" ||
      entityType === "location" ||
      entityType === "locations"
    ) {
      return labels.edit_locations;
    }
    if (
      op === "upsert_beats" ||
      op === "create_beat" ||
      op === "update_beat" ||
      op === "replace_beats" ||
      op === "set_beats_order" ||
      op === "replan_beat_timing" ||
      entityType === "beat" ||
      entityType === "beats"
    ) {
      return labels.edit_beats;
    }
    if (
      op === "create_scene" ||
      op === "update_scene" ||
      entityType === "scene" ||
      entityType === "scenes"
    ) {
      return labels.edit_scenes;
    }
    if (entityType === "project_meta") return labels.edit_project_meta;
    return labels.edit_entities;
  }
  return null;
}

/** Completed tool steps, preserving streamed order and one bubble per tool call. */
export function getToolStatusEventsFromMessage(
  message: UIMessage,
  labels: ToolStatusLabels,
): ToolStatusEvent[] {
  if (message.role !== "assistant") return [];
  const out: ToolStatusEvent[] = [];

  message.parts.forEach((part, index) => {
    const p = partRecord(part);
    if (!p) return;
    const toolName = toolNameFromPart(p);
    if (!toolName) return;
    if (!isToolPartDone(p)) return;

    const text = labelForTool(toolName, argsFromPart(p), labels);
    if (!text) return;
    const id =
      typeof p.toolCallId === "string"
        ? p.toolCallId
        : `${message.id}-tool-${index}`;
    out.push({ id, label: text });
  });

  return out;
}

/** Completed tool steps to show as status chips under an assistant turn. */
export function getToolStatusLabelsFromMessage(
  message: UIMessage,
  labels: ToolStatusLabels,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const event of getToolStatusEventsFromMessage(message, labels)) {
    if (seen.has(event.label)) continue;
    seen.add(event.label);
    out.push(event.label);
  }

  return out;
}
