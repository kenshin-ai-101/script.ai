export type LaperPublicEnv = {
  loroSyncUrl: string | null;
  laperApiUrl: string | null;
  appStorageMode: string | null;
};

declare global {
  interface Window {
    __LAPER_PUBLIC_ENV__?: LaperPublicEnv;
  }
}

/** Client runtime env from server-injected script (preferred over stale bundle inlines). */
export function readRuntimePublicEnv(
  name:
    | "NEXT_PUBLIC_LORO_SYNC_URL"
    | "NEXT_PUBLIC_LAPER_API_URL"
    | "NEXT_PUBLIC_APP_STORAGE_MODE",
): string | null {
  if (typeof window === "undefined") {
    return process.env[name]?.trim() || null;
  }

  const runtime = window.__LAPER_PUBLIC_ENV__;
  if (runtime) {
    const fromRuntime =
      name === "NEXT_PUBLIC_LORO_SYNC_URL"
        ? runtime.loroSyncUrl
        : name === "NEXT_PUBLIC_LAPER_API_URL"
          ? runtime.laperApiUrl
          : runtime.appStorageMode;
    if (fromRuntime?.trim()) {
      return fromRuntime.trim();
    }
  }

  return process.env[name]?.trim() || null;
}
