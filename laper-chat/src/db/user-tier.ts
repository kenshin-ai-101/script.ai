import {
  CHAT_LIMITS,
  normalizeUserTier,
  type PlanTier,
} from "./credits-config.js";
import { getSupabaseAdmin } from "./supabase-admin.js";

export function tierFromEnv(): PlanTier {
  const raw = (process.env.LAPER_CHAT_DEV_TIER ?? "").toLowerCase();
  if (raw === "junior" || raw === "master" || raw === "senior") return raw;
  return "junior";
}

/** Dev override via LAPER_CHAT_DEV_TIER, otherwise Supabase user metadata. */
export async function resolveUserTier(userId: string): Promise<PlanTier> {
  const override = process.env.LAPER_CHAT_DEV_TIER?.trim().toLowerCase();
  if (
    override === "junior" ||
    override === "senior" ||
    override === "master"
  ) {
    return override;
  }

  const sb = getSupabaseAdmin();
  if (!sb) return tierFromEnv();

  const { data, error } = await sb.auth.admin.getUserById(userId);
  if (error || !data.user) return tierFromEnv();

  const meta = data.user.user_metadata as Record<string, unknown> | undefined;
  return normalizeUserTier(meta?.subscription_level ?? meta?.plan_level);
}

export function chatLimitForTier(tier: PlanTier): number {
  return CHAT_LIMITS[tier];
}
