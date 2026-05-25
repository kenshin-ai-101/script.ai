export type LaperPublicEnv = {
  loroSyncUrl: string | null;
  laperApiUrl: string | null;
  laperChatUrl: string | null;
  appStorageMode: string | null;
};

declare global {
  interface Window {
    __LAPER_PUBLIC_ENV__?: LaperPublicEnv;
  }
}

/** Installs server-read public env before client workspace components render. */
export function installRuntimePublicEnv(publicEnv: LaperPublicEnv): void {
  if (typeof window === "undefined") return;
  window.__LAPER_PUBLIC_ENV__ = publicEnv;
}

/** Client runtime env from the server payload (preferred over stale bundle inlines). */
export function readRuntimePublicEnv(
  name:
    | "NEXT_PUBLIC_LORO_SYNC_URL"
    | "NEXT_PUBLIC_LAPER_API_URL"
    | "NEXT_PUBLIC_LAPER_CHAT_URL"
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
          : name === "NEXT_PUBLIC_LAPER_CHAT_URL"
            ? runtime.laperChatUrl
            : runtime.appStorageMode;
    if (fromRuntime?.trim()) {
      return fromRuntime.trim();
    }
  }

  return process.env[name]?.trim() || null;
}
