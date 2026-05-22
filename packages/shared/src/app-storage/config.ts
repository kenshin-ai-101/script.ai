/**
 * App data stack (aligned with production laper.ai):
 *
 * | Layer            | Production                         | Local (isolated)              | Local (aligned)                    |
 * |------------------|------------------------------------|-------------------------------|------------------------------------|
 * | Auth             | Supabase                           | Your Supabase project         | Your Supabase project              |
 * | Project metadata | Laper API (`api.laper.ai`)         | IndexedDB `projects`          | Your API (`NEXT_PUBLIC_LAPER_API_URL`) |
 * | Script body      | Loro CRDT + IndexedDB + lorosync WS| Loro CRDT + IndexedDB (+ tabs)| Same + your `NEXT_PUBLIC_LORO_SYNC_URL` |
 *
 * Scripts always use Loro + `LaperCache` IndexedDB on the client (same as production).
 * Client + local dev server: `src/lib/laper-lorosync/` (`npm run dev:lorosync`).
 * Set `NEXT_PUBLIC_APP_STORAGE_MODE=aligned` and staging URLs to mirror production
 * while keeping data isolated from production.
 */

import { isSupabaseConfigured } from "@laper/shared/env";
import { readRuntimePublicEnv } from "@laper/shared/app-storage/runtime-env";

export const PRODUCTION_BACKEND_HOSTS = {
  api: "api.laper.ai",
  loroSync: "lorosync.laper.ai",
} as const;

export type AppStorageMode = "isolated" | "aligned";

export type ScriptStorageBackend = "loro-idb" | "loro-idb-ws";

export type ProjectStorageBackend = "indexeddb" | "laper-api";

export type AppStorageProfile = {
  mode: AppStorageMode;
  auth: "supabase" | "none";
  projects: ProjectStorageBackend;
  scripts: ScriptStorageBackend;
  supabaseConfigured: boolean;
  laperApiUrl: string | null;
  loroSyncUrl: string | null;
  usesProductionApi: boolean;
  usesProductionLoro: boolean;
};

function readEnv(name: string): string | null {
  if (
    name === "NEXT_PUBLIC_LORO_SYNC_URL" ||
    name === "NEXT_PUBLIC_LAPER_API_URL" ||
    name === "NEXT_PUBLIC_APP_STORAGE_MODE"
  ) {
    return readRuntimePublicEnv(name);
  }

  const value = process.env[name]?.trim();
  return value || null;
}

export function isProductionBackendHost(hostname: string): boolean {
  return (
    hostname === PRODUCTION_BACKEND_HOSTS.api ||
    hostname === PRODUCTION_BACKEND_HOSTS.loroSync
  );
}

export function hostnameFromUrl(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function isProductionBackendUrl(url: string): boolean {
  const host = hostnameFromUrl(url);
  return host != null && isProductionBackendHost(host);
}

/** Refuse production API / lorosync in local dev unless explicitly allowed. */
export function isProductionBackendAllowed(): boolean {
  return readEnv("NEXT_PUBLIC_ALLOW_PRODUCTION_BACKEND") === "true";
}

export function assertBackendUrlSafe(url: string, label: string): void {
  if (process.env.NODE_ENV === "production") return;
  if (!isProductionBackendUrl(url)) return;
  if (isProductionBackendAllowed()) return;
  throw new Error(
    `${label} points at production (${url}). Use staging/dev URLs in .env.local, ` +
      "or set NEXT_PUBLIC_ALLOW_PRODUCTION_BACKEND=true only if you intend to use production data.",
  );
}

export function getAppStorageMode(): AppStorageMode {
  const explicit = readEnv("NEXT_PUBLIC_APP_STORAGE_MODE")?.toLowerCase();
  if (explicit === "aligned" || explicit === "isolated") {
    return explicit;
  }
  // API URL set → project list follows production path (remote API).
  if (readEnv("NEXT_PUBLIC_LAPER_API_URL")) return "aligned";
  return "isolated";
}

export function isRemoteProjectsEnabled(): boolean {
  if (getAppStorageMode() === "isolated") {
    return false;
  }
  return Boolean(readEnv("NEXT_PUBLIC_LAPER_API_URL"));
}

export function isLoroWebSyncEnabled(): boolean {
  return Boolean(readEnv("NEXT_PUBLIC_LORO_SYNC_URL"));
}

/** Baked-in at build/dev-server start — use to debug missing cross-browser sync. */
export function getPublicLoroSyncUrl(): string | null {
  return readEnv("NEXT_PUBLIC_LORO_SYNC_URL");
}

export function getScriptStorageBackend(): ScriptStorageBackend {
  return isLoroWebSyncEnabled() ? "loro-idb-ws" : "loro-idb";
}

export function getProjectsDataMode(): "local" | "remote" {
  return isRemoteProjectsEnabled() ? "remote" : "local";
}

export function getAppStorageProfile(): AppStorageProfile {
  const mode = getAppStorageMode();
  const laperApiUrl = readEnv("NEXT_PUBLIC_LAPER_API_URL");
  const loroSyncUrl = readEnv("NEXT_PUBLIC_LORO_SYNC_URL");

  return {
    mode,
    auth: isSupabaseConfigured() ? "supabase" : "none",
    projects: isRemoteProjectsEnabled() ? "laper-api" : "indexeddb",
    scripts: getScriptStorageBackend(),
    supabaseConfigured: isSupabaseConfigured(),
    laperApiUrl,
    loroSyncUrl,
    usesProductionApi: laperApiUrl ? isProductionBackendUrl(laperApiUrl) : false,
    usesProductionLoro: loroSyncUrl
      ? isProductionBackendUrl(loroSyncUrl)
      : false,
  };
}

export function getAlignedModeConfigError(): string | null {
  if (getAppStorageMode() !== "aligned") return null;
  if (readEnv("NEXT_PUBLIC_LAPER_API_URL")) return null;
  return (
    "NEXT_PUBLIC_APP_STORAGE_MODE=aligned requires NEXT_PUBLIC_LAPER_API_URL " +
    "(staging/dev API — not api.laper.ai unless explicitly allowed)."
  );
}
