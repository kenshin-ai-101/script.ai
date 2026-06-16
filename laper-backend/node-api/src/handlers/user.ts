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

  const { data: selfProfile } = await client
    .from("laper_user_profiles")
    .select("referred_by")
    .eq("user_id", user.id)
    .maybeSingle();

  if (selfProfile?.referred_by) {
    return apiFail("Invite code already used", 400);
  }

  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const nickname =
    (typeof meta?.nickname === "string" && meta.nickname) ||
    (typeof meta?.full_name === "string" && meta.full_name) ||
    null;

  await client.from("laper_referral_records").insert({
    referrer_user_id: owner.user_id,
    invitee_user_id: user.id,
    invitee_email: user.email ?? null,
    invitee_nickname: nickname,
  });

  await client
    .from("laper_user_profiles")
    .update({ referred_by: owner.user_id })
    .eq("user_id", user.id);

  await grantCredits(client, user.id, 100, LEDGER_REASON.inviteRedeem);
  await grantCredits(client, owner.user_id, 100, LEDGER_REASON.referralBonus);

  return apiOk({ applied: true });
}

export async function referralList(
  client: SupabaseClient,
  user: User,
  body: { page?: number; page_size?: number },
) {
  await ensureUserProfile(client, user);
  const { data, error } = await client
    .from("laper_referral_records")
    .select(
      "invitee_user_id, invitee_email, invitee_nickname, invited_at",
    )
    .eq("referrer_user_id", user.id)
    .order("invited_at", { ascending: false })
    .limit(500);
  if (error) throw error;

  const items = (data ?? []).map((row) => ({
    user_id: row.invitee_user_id as string,
    email: (row.invitee_email as string | null) ?? "",
    nickname: (row.invitee_nickname as string | null) ?? null,
    avatar_path: null as string | null,
    invited_at: row.invited_at as string,
  }));

  return apiOk(paginate(items, body.page ?? 1, body.page_size ?? 100));
}

/** Production alias: `invite/records` */
export async function inviteRecords(
  client: SupabaseClient,
  user: User,
  body: { page?: number; page_size?: number },
) {
  return referralList(client, user, body);
}
