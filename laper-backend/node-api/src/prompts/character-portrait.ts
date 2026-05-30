import { CHARACTER_PORTRAIT_PROMPT_TEMPLATE } from "./character-portrait-template";

function stringField(payload: Record<string, unknown> | undefined, key: string) {
  const value = payload?.[key];
  return typeof value === "string" ? value.trim() : "";
}

function renderBlocks(template: string, values: Record<string, string>) {
  return template.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, key, block) =>
    values[key] ? block : "",
  );
}

function renderValues(template: string, values: Record<string, string>) {
  return template.replace(/\{\{(\w+)(?:\|([^}]*))?\}\}/g, (_, key, fallback) => {
    const value = values[key];
    return value || fallback || "";
  });
}

export function buildCharacterPortraitPrompt(payload: Record<string, unknown>) {
  const values = {
    projectTitle: stringField(payload, "projectTitle"),
    name: stringField(payload, "name"),
    gender: stringField(payload, "gender"),
    age: stringField(payload, "age"),
    occupation: stringField(payload, "occupation"),
    bio: stringField(payload, "bio"),
    imageNote: stringField(payload, "imageNote"),
  };

  return renderValues(renderBlocks(CHARACTER_PORTRAIT_PROMPT_TEMPLATE, values), values)
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .join("\n");
}
