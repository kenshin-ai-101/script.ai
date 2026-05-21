import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env.local");

const PROD_HOSTS = new Set(["api.laper.ai", "lorosync.laper.ai"]);

function parseEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

function hostFromUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

if (!existsSync(envPath)) {
  console.error("Missing .env.local — copy from .env.example");
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, "utf8"));
const mode =
  (env.NEXT_PUBLIC_APP_STORAGE_MODE || "").toLowerCase() ||
  (env.NEXT_PUBLIC_LAPER_API_URL ? "aligned" : "isolated");
const apiUrl = env.NEXT_PUBLIC_LAPER_API_URL;
const loroUrl = env.NEXT_PUBLIC_LORO_SYNC_URL;
const allowProd = env.NEXT_PUBLIC_ALLOW_PRODUCTION_BACKEND === "true";

let ok = true;

console.log("Storage mode:", mode);
console.log(
  "Scripts: Loro CRDT + IndexedDB (LaperCache)",
  loroUrl ? "+ WebSocket sync" : "+ tab BroadcastChannel only",
);

if (mode === "aligned" && !apiUrl) {
  console.error(
    "aligned mode requires NEXT_PUBLIC_LAPER_API_URL (staging/dev, not production).",
  );
  ok = false;
}

if (mode === "aligned" && apiUrl && !loroUrl) {
  console.warn(
    "aligned mode without NEXT_PUBLIC_LORO_SYNC_URL: projects use the API but scripts are IndexedDB-only in each browser (not production parity). Add your test lorosync URL.",
  );
}

if (mode === "isolated" && apiUrl) {
  console.warn(
    "NEXT_PUBLIC_LAPER_API_URL is set but mode is isolated — unset APP_STORAGE_MODE or remove API URL.",
  );
}

for (const [label, url] of [
  ["API", apiUrl],
  ["LORO_SYNC", loroUrl],
]) {
  if (!url) continue;
  const host = hostFromUrl(url);
  console.log(`${label}:`, url);
  if (host && PROD_HOSTS.has(host) && !allowProd) {
    console.error(
      `${label} uses production host ${host}. Use staging URLs or set NEXT_PUBLIC_ALLOW_PRODUCTION_BACKEND=true.`,
    );
    ok = false;
  }
}

if (!ok) {
  console.error("\nSee .env.example for isolated vs aligned setup.");
  process.exit(1);
}

console.log("\nApp storage env looks OK.");
