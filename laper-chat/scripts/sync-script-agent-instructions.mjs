#!/usr/bin/env node
/**
 * Pull script-agent instructions from production chat.laper.ai into the repo.
 * Usage: node laper-chat/scripts/sync-script-agent-instructions.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTION_AGENTS_URL =
  process.env.LAPER_CHAT_AGENTS_URL ?? "https://chat.laper.ai/api/agents";

const here = path.dirname(fileURLToPath(import.meta.url));
const agentsDir = path.resolve(here, "../src/mastra/agents");

const res = await fetch(PRODUCTION_AGENTS_URL);
if (!res.ok) {
  console.error(`Failed to fetch ${PRODUCTION_AGENTS_URL}: HTTP ${res.status}`);
  process.exit(1);
}

const data = await res.json();
const agent = data["script-agent"];
if (!agent?.instructions) {
  console.error("Response missing script-agent.instructions");
  process.exit(1);
}

fs.mkdirSync(agentsDir, { recursive: true });

const instructionsPath = path.join(agentsDir, "script-agent.instructions.md");
fs.writeFileSync(instructionsPath, agent.instructions.trimStart(), "utf8");

const metaPath = path.join(agentsDir, "script-agent.meta.json");
fs.writeFileSync(
  metaPath,
  JSON.stringify(
    {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      provider: agent.provider,
      modelId: agent.modelId,
      modelVersion: agent.modelVersion,
      defaultOptions: agent.defaultOptions,
      defaultGenerateOptionsLegacy: agent.defaultGenerateOptionsLegacy,
      defaultStreamOptionsLegacy: agent.defaultStreamOptionsLegacy,
      tools: agent.tools,
      workspaceTools: agent.workspaceTools,
      browserTools: agent.browserTools,
      inputProcessors: agent.inputProcessors,
      outputProcessors: agent.outputProcessors,
      source: agent.source,
      hasDraft: agent.hasDraft,
      syncedFrom: PRODUCTION_AGENTS_URL,
      syncedAt: new Date().toISOString(),
    },
    null,
    2,
  ),
  "utf8",
);

console.log(`Wrote ${instructionsPath} (${agent.instructions.length} chars)`);
console.log(`Wrote ${metaPath}`);
