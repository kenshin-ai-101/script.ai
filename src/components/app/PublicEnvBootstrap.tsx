import type { LaperPublicEnv } from "@/lib/app-storage/runtime-env";

/**
 * Reads public env on the server so client components can avoid stale
 * NEXT_PUBLIC_* values in Turbopack chunks after .env.local changes.
 */
export function getPublicEnv(): LaperPublicEnv {
  return {
    loroSyncUrl: process.env.NEXT_PUBLIC_LORO_SYNC_URL?.trim() || null,
    laperApiUrl: process.env.NEXT_PUBLIC_LAPER_API_URL?.trim() || null,
    laperChatUrl:
      process.env.NEXT_PUBLIC_LAPER_CHAT_URL?.trim() ||
      process.env.LAPER_CHAT_URL?.trim() ||
      null,
    appStorageMode: process.env.NEXT_PUBLIC_APP_STORAGE_MODE?.trim() || null,
  };
}
