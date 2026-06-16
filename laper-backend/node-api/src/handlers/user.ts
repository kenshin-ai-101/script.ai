import type { SupabaseClient, User } from "@supabase/supabase-js";

import { TIER_CREDITS } from "../credits-config";
import {
  grantCredits,
  maybeRefreshCredits,
  resolveUserTier,
  seedWelcomeBonusIfNeeded,
  sumMonthlyCreditsUsed,
} from "../credits-service";
import { LEDGER_REASON } from "../credits-config";
import { ensureUserProfile, paginate, referralUrl } from "../db";
import { apiFail, apiOk } from "../response";

export async function creditsBalance(client: SupabaseClient, user: User) {
  await ensureUserProfile(client, user);
  await seedWelcomeBonusIfNeeded(client, user.id);

  const tier = resolveUserTier(user);
  const issued = await maybeRefreshCredits(client, user.id, tier);

  const { data, error } = await client
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", user.id)
    .single();
  if (error) throw error;

  const balance = data.credit_balance ?? 0;
  const tierCredits = TIER_CREDITS[tier];
  const monthly_used = await sumMonthlyCreditsUsed(client, user.id);

  const payload: Record<string, unknown> = {
    balance,
    daily_credits: tierCredits.daily,
    daily_refresh: tierCredits.daily,
    monthly_credits: tierCredits.monthly,
    monthly_bonus: tierCredits.monthly,
    monthly_used,
  };

  if (
    issued.daily ||
    issued.monthly ||
    issued.daily_amount ||
    issued.monthly_amount
  ) {
    payload.issued = issued;
  }

  return apiOk(payload);
}

export async function creditsList(
  client: SupabaseClient,
  user: User,
  body: { page?: number; page_size?: number },
) {
  await ensureUserProfile(client, user);
  const { data, error } = await client
    .from("laper_credit_ledger")
    .select("id, amount, reason, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const items = (data ?? []).map((row) => ({
    id: row.id as string,
    amount: row.amount as number,
    reason: row.reason as string | undefined,
    created_at: row.created_at as string,
  }));
  return apiOk(paginate(items, body.page ?? 1, body.page_size ?? 20));
}

export async function referralInfo(client: SupabaseClient, user: User) {
  await ensureUserProfile(client, user);
  const { data, error } = await client
    .from("laper_user_profiles")
    .select("referral_code")
    .eq("user_id", user.id)
    .single();
  if (error) throw error;
  const code = data.referral_code as string;
  return apiOk({
    referral_code: code,
    referral_url: referralUrl(code),
    invite_code: code,
  });
}

export async function referralRedeem(
  client: SupabaseClient,
  user: User,
  body: { code?: string },
) {
  const code = body.code?.trim();
  if (!code) return apiFail("Missing code", 400);
  await ensureUserProfile(client, user);

  const { data: owner } = await client
    .from("laper_user_profiles")
    .select("user_id")
    .eq("referral_code", code)
    .maybeSingle();

  if (!owner || owner.user_id === user.id) {
    return apiFail("Invalid invite code", 400);
  }

  await grantCredits(
    client,
    user.id,
    100,
    LEDGER_REASON.inviteRedeem,
  );

  return apiOk({ applied: true });
}

export async function referralList(
  client: SupabaseClient,
  _user: User,
  body: { page?: number; page_size?: number },
) {
  return apiOk(paginate([], body.page ?? 1, body.page_size ?? 20));
}
