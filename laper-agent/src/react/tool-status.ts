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
};

function partRecord(part: unknown): Record<string, unknown> | null {
  return part && typeof part === "object"
    ? (part as Record<string, unknown>)
    : null;
}

function isToolPartDone(state: unknown): boolean {
  const s = String(state ?? "");
  return (
    s === "output-available" ||
    s === "result" ||
    s === "done" ||
    s === ""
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
    if (scope === "full") return labels.read_script_full;
    if (scope === "outline") return labels.read_script_outline;
    if (scope === "scene") return labels.read_script_scene;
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
  if (toolName === "edit_script") return labels.edit_script;
  if (toolName === "edit_entities" || toolName === "edit_entity") {
    const op =
      args &&
      typeof args === "object" &&
      "op" in args &&
      (args as { op?: string }).op;
    const entityType =
      args &&
      typeof args === "object" &&
      "entity_type" in args &&
      (args as { entity_type?: string }).entity_type;
    if (op === "update_project_meta") return labels.edit_project_meta;
    if (op === "upsert_characters" || entityType === "character") {
      return labels.edit_characters;
    }
    if (op === "upsert_locations" || entityType === "location") {
      return labels.edit_locations;
    }
    if (entityType === "project_meta") return labels.edit_project_meta;
    return labels.edit_entities;
  }
  return null;
}

/** Completed tool steps to show as status chips under an assistant turn. */
export function getToolStatusLabelsFromMessage(
  message: UIMessage,
  labels: ToolStatusLabels,
): string[] {
  if (message.role !== "assistant") return [];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const part of message.parts) {
    const p = partRecord(part);
    if (!p) continue;
    const toolName = toolNameFromPart(p);
    if (!toolName) continue;
    if (!isToolPartDone(p.state)) continue;

    const text = labelForTool(toolName, argsFromPart(p), labels);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }

  return out;
}
