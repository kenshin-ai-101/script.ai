import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const instructionsPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "script-agent.instructions.md",
);

/** Production-synced system prompt (see `npm run sync:instructions -w laper-chat`). */
export function loadScriptAgentInstructions(): string {
  return readFileSync(instructionsPath, "utf8");
}
