import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type UsageFile = Record<string, Record<string, number>>;

const here = dirname(fileURLToPath(import.meta.url));
const dataRoot = resolve(here, "../../../dev-data/laper-chat");

function periodKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function usagePath(): string {
  if (!existsSync(dataRoot)) mkdirSync(dataRoot, { recursive: true });
  return resolve(dataRoot, "usage.json");
}

function readUsage(): UsageFile {
  const path = usagePath();
  if (!existsSync(path)) return {};
  try {
    return JSON.parse(readFileSync(path, "utf8")) as UsageFile;
  } catch {
    return {};
  }
}

function writeUsage(data: UsageFile) {
  writeFileSync(usagePath(), JSON.stringify(data, null, 2), "utf8");
}

export function getUsageForUser(userId: string): number {
  const period = periodKey();
  return readUsage()[period]?.[userId] ?? 0;
}

export function incrementUsage(userId: string): number {
  const period = periodKey();
  const data = readUsage();
  if (!data[period]) data[period] = {};
  data[period][userId] = (data[period][userId] ?? 0) + 1;
  writeUsage(data);
  return data[period][userId]!;
}
