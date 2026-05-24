import { isSupabaseChatStoreConfigured } from "./supabase-admin.js";

/** Matches Postgres `uuid` (remote `laper_projects.id`). */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSupabaseProjectId(projectId: string): boolean {
  return UUID_RE.test(projectId.trim());
}

/** IndexedDB / local-only projects (`local_<uuid>`) must not hit Supabase uuid columns. */
export function useSupabaseStoreForProject(projectId: string): boolean {
  return (
    isSupabaseChatStoreConfigured() && isSupabaseProjectId(projectId)
  );
}
