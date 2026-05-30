#!/usr/bin/env node
/**
 * Pull the production character portrait prompt template into the repo.
 *
 * Usage:
 *   LAPER_CHARACTER_PORTRAIT_PROMPT_URL=https://... \
 *     node laper-backend/node-api/scripts/sync-character-portrait-prompt.mjs
 *
 * The endpoint may return plain text, or JSON with one of:
 *   prompt, template, characterPortraitPrompt
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const promptUrl = process.env.LAPER_CHARACTER_PORTRAIT_PROMPT_URL;

if (!promptUrl) {
  console.error("Missing LAPER_CHARACTER_PORTRAIT_PROMPT_URL");
  console.error("Production /api/agents currently does not expose this template.");
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const templatePath = path.resolve(
  here,
  "../src/prompts/character-portrait-template.ts",
);

const res = await fetch(promptUrl);
if (!res.ok) {
  console.error(`Failed to fetch ${promptUrl}: HTTP ${res.status}`);
  process.exit(1);
}

const contentType = res.headers.get("content-type") ?? "";
let template = "";
let sourceId = "character-portrait";

if (contentType.includes("application/json")) {
  const data = await res.json();
  template =
    data?.prompt ??
    data?.template ??
    data?.characterPortraitPrompt ??
    data?.["character-portrait"]?.prompt ??
    data?.["character-portrait"]?.template ??
    "";
  sourceId = data?.id ?? data?.["character-portrait"]?.id ?? sourceId;
} else {
  template = await res.text();
}

template = String(template).trim();
if (!template) {
  console.error("Response did not contain a prompt template");
  process.exit(1);
}

const generated = `export const CHARACTER_PORTRAIT_PROMPT_TEMPLATE = ${JSON.stringify(template)};\n\nexport const CHARACTER_PORTRAIT_PROMPT_META = ${JSON.stringify(
  {
    id: sourceId,
    source: "production",
    syncedFrom: promptUrl,
    syncedAt: new Date().toISOString(),
  },
  null,
  2,
)} as const;\n`;

fs.writeFileSync(templatePath, generated, "utf8");
console.log(`Wrote ${templatePath} (${template.length} chars)`);
