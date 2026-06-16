import {
  TOOL_INTENT_CONFIG,
  enumPathToKey,
  getToolInputPath,
} from "./tool-call-config";

export type ToolCallLabels = {
  t: (key: string, options?: { defaultValue?: string; intent?: string }) => string;
};

function normalizeToolName(toolName: string): string {
  if (toolName === "edit_entities") return "edit_entity";
  return toolName;
}

/** Build the `{intent}` fragment used by production-style tool phrase templates. */
export function buildToolIntent(
  toolName: string,
  input: unknown,
  labels: ToolCallLabels,
): string {
  const normalized = normalizeToolName(toolName);
  const config = TOOL_INTENT_CONFIG[normalized];
  const { t } = labels;

  if (!config) {
    const action = t(`tool.action.${normalized}`, { defaultValue: "" }).trim();
    return action || t("tool.fallback", { defaultValue: normalized });
  }

  let intent: string;
  if (config.actionFromPath) {
    const op = getToolInputPath(input, config.actionFromPath);
    const enumKey = `tool.enum.${enumPathToKey(config.actionFromPath)}.${String(op ?? "")}`;
    intent = op ? t(enumKey, { defaultValue: "" }) : "";
    if (!intent) {
      intent = t(`tool.action.${normalized}`, { defaultValue: normalized });
    }
  } else {
    intent = t(`tool.action.${normalized}`, { defaultValue: normalized });
  }

  const separator = t("tool.intent.sep", { defaultValue: "" });

  for (const param of config.intentParams) {
    if (config.actionFromPath === param.path) continue;
    if (param.path === "entity_type") {
      const op = String(getToolInputPath(input, config.actionFromPath ?? "op") ?? "");
      if (/(characters|locations|beats|character|location|beat)/.test(op)) {
        continue;
      }
    }
    const value = getToolInputPath(input, param.path);
    if (value == null || value === "") continue;

    if (param.kind === "enum") {
      const enumLabel = t(`tool.enum.${enumPathToKey(param.path)}.${String(value)}`, {
        defaultValue: String(value),
      });
      if (!enumLabel) continue;
      if (intent && !/\s$/.test(intent)) intent += separator;
      intent += enumLabel;
    } else {
      const decorate = config.literalDecorator?.[param.path];
      intent += decorate ? decorate(String(value)) : String(value);
    }
  }

  if (config.suffix) {
    intent += t(`tool.suffix.${config.suffix}`, { defaultValue: "" });
  }
  if (config.extra) {
    intent += config.extra(input, t);
  }

  return intent.replace(/\s+/g, " ").trim() || t("tool.fallback", { defaultValue: normalized });
}

export function phraseForToolState(
  toolName: string,
  input: unknown,
  state: string | undefined,
  labels: ToolCallLabels,
): string {
  const intent = buildToolIntent(toolName, input, labels);
  const phraseKey =
    state === "output-available"
      ? "tool.phrase.done"
      : state === "output-error"
        ? "tool.phrase.failed"
        : "tool.phrase.inProgress";
  return labels.t(phraseKey, { intent, defaultValue: intent });
}
