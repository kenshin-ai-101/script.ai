import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

import {
  getProjectLimitForLevel,
  isProjectQuotaExceeded,
  normalizeUserLevel,
} from "@/lib/subscription/plan-limits";

import { apiFail } from "./response";

export async function countActiveProjectsForUser(
  client: SupabaseClient,
  userId: string,
): Promise<number> {
  const { count, error } = await client
    .from("laper_projects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null);
  if (error) throw error;
  return count ?? 0;
}

export function resolveUserPlanLevel(user: User) {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  return normalizeUserLevel(meta?.subscription_level ?? meta?.plan_level);
}

export async function ensureProjectCreationAllowed(
  client: SupabaseClient,
  user: User,
) {
  const level = resolveUserPlanLevel(user);
  const limit = getProjectLimitForLevel(level);
  const used = await countActiveProjectsForUser(client, user.id);
  if (isProjectQuotaExceeded(used, limit)) {
    return apiFail("Project limit reached · upgrade for more projects", 400, 10101);
  }
  return null;
}
