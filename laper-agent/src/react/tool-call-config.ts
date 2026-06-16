export type ToolIntentParam = {
  path: string;
  kind: "enum" | "literal";
};

export type ToolIntentConfig = {
  actionFromPath?: string;
  intentParams: ToolIntentParam[];
  suffix?: string;
  literalDecorator?: Record<string, (value: string) => string>;
  extra?: (
    input: unknown,
    t: (key: string, options?: { defaultValue?: string }) => string,
  ) => string;
};

export const TOOL_INTENT_CONFIG: Record<string, ToolIntentConfig> = {
  read_script: {
    intentParams: [],
    extra: (input, t) => {
      const mode = getPath(input, "scope.mode") ?? getPath(input, "mode");
      if (!mode) return "";
      const label = t(`tool.enum.scope_mode.${String(mode)}`, {
        defaultValue: String(mode),
      });
      if (mode === "scene") {
        const sceneId = getPath(input, "scope.scene_id");
        if (typeof sceneId === "string" && sceneId) return `${label} ${sceneId}`;
      }
      if (mode === "node") {
        const nodeId = getPath(input, "scope.node_id");
        if (typeof nodeId === "string" && nodeId) return `${label} ${nodeId}`;
      }
      if (mode === "range") {
        const start = getPath(input, "scope.start_line");
        const end = getPath(input, "scope.end_line");
        if (typeof start === "number" && typeof end === "number") {
          return `${label} ${start}–${end}`;
        }
      }
      return label;
    },
  },
  grep_script: {
    intentParams: [{ path: "pattern", kind: "literal" }],
    literalDecorator: { pattern: (value) => `「${value}」` },
  },
  read_entities: {
    intentParams: [{ path: "entity_type", kind: "enum" }],
    extra: (input, t) => {
      const entityType = getPath(input, "entity_type");
      if (entityType === "outline" || entityType === "project_meta") return "";
      return t("tool.suffix.list", { defaultValue: "" });
    },
  },
  edit_script: {
    intentParams: [{ path: "op", kind: "enum" }],
    suffix: "node",
  },
  edit_entity: {
    actionFromPath: "op",
    intentParams: [
      { path: "op", kind: "enum" },
      { path: "entity_type", kind: "enum" },
      { path: "fields.name", kind: "literal" },
    ],
    literalDecorator: { "fields.name": (value) => `：${value}` },
    extra: (input, t) => {
      if (getPath(input, "entity_type") !== "outline") return "";
      const mode = getPath(input, "fields.mode");
      if (!mode) return "";
      const label = t(`tool.enum.outline_mode.${String(mode)}`, {
        defaultValue: String(mode),
      });
      return label ? ` · ${label}` : "";
    },
  },
  read_file: {
    intentParams: [{ path: "path", kind: "literal" }],
    literalDecorator: { path: (value) => ` ${value}` },
  },
  list_files: {
    intentParams: [{ path: "path", kind: "literal" }],
    literalDecorator: {
      path: (value) => (value && value !== "." && value !== "/" ? ` ${value}` : ""),
    },
  },
  grep_workspace: {
    intentParams: [{ path: "pattern", kind: "literal" }],
    literalDecorator: { pattern: (value) => `「${value}」` },
  },
  file_stat: {
    intentParams: [{ path: "path", kind: "literal" }],
    literalDecorator: { path: (value) => ` ${value}` },
  },
};

export const TOOL_STATE_PHRASE_KEY: Record<string, string> = {
  "input-streaming": "tool.phrase.inProgress",
  "input-available": "tool.phrase.inProgress",
  "output-available": "tool.phrase.done",
  "output-error": "tool.phrase.failed",
};

function getPath(input: unknown, path: string): unknown {
  if (!input || typeof input !== "object") return undefined;
  const parts = path.split(".");
  let current: unknown = input;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function enumPathToKey(path: string): string {
  return path.replace(/\./g, "_");
}

export { getPath as getToolInputPath };
