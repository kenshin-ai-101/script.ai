import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Load KEY=VALUE lines into process.env (does not override existing vars). */
function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const existing = process.env[key];
    if (!key || (existing !== undefined && existing !== "")) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

/** Monorepo root `.env.local` (where Next keeps DEEPSEEK_API_KEY). */
export function loadDevServerEnv(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const agentRoot = resolve(here, "../..");
  const repoRoot = resolve(agentRoot, "..");
  loadEnvFile(resolve(agentRoot, ".env"));
  loadEnvFile(resolve(agentRoot, ".env.local"));
  loadEnvFile(resolve(repoRoot, ".env"));
  loadEnvFile(resolve(repoRoot, ".env.local"));
}
