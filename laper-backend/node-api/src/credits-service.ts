import type { SupabaseClient, User } from "@supabase/supabase-js";

import {
  currentDayStartIsoShanghai,
  currentMonthStartIsoShanghai,
  LEDGER_REASON,
  SIGNUP_CREDITS,
  TIER_CREDITS,
  type PlanTier,
} from "./credits-config";
import { normalizeUserLevel } from "./subscription/plan-limits";

export type CreditIssued = {
  daily?: boolean;
  monthly?: boolean;
  daily_amount?: number;
  monthly_amount?: number;
};

export function resolveUserTier(user: User): PlanTier {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const level = normalizeUserLevel(meta?.subscription_level ?? meta?.plan_level);
  if (level === "senior" || level === "master") return level;
  return "junior";
}

async function hasLedgerGrantSince(
  client: SupabaseClient,
  userId: string,
  reason: string,
  sinceIso: string,
): Promise<boolean> {
  const { data, error } = await client
    .from("laper_credit_ledger")
    .select("id")
    .eq("user_id", userId)
    .eq("reason", reason)
    .gte("created_at", sinceIso)
    .gt("amount", 0)
    .limit(1);
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export async function grantCredits(
  client: SupabaseClient,
  userId: string,
  amount: number,
  reason: string,
): Promise<number> {
  if (amount <= 0) return 0;

  const { data: profile, error: readErr } = await client
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .single();
  if (readErr) throw readErr;

  const next = (profile?.credit_balance ?? 0) + amount;
  const { error: updateErr } = await client
    .from("laper_user_profiles")
    .update({ credit_balance: next })
    .eq("user_id", userId);
  if (updateErr) throw updateErr;

  const { error: ledgerErr } = await client.from("laper_credit_ledger").insert({
    user_id: userId,
    amount,
    reason,
  });
  if (ledgerErr) throw ledgerErr;

  return next;
}

export async function sumMonthlyCreditsUsed(
  client: SupabaseClient,
  userId: string,
): Promise<number> {
  const monthStart = currentMonthStartIsoShanghai();
  const { data, error } = await client
    .from("laper_credit_ledger")
    .select("amount")
    .eq("user_id", userId)
    .gte("created_at", monthStart)
    .lt("amount", 0);
  if (error) throw error;
  return (data ?? []).reduce(
    (sum, row) => sum + Math.abs(Number(row.amount) || 0),
    0,
  );
}

export async function maybeRefreshCredits(
  client: SupabaseClient,
  userId: string,
  tier: PlanTier,
): Promise<CreditIssued> {
  const allowances = TIER_CREDITS[tier];
  const issued: CreditIssued = {};

  const dayStart = currentDayStartIsoShanghai();
  const monthStart = currentMonthStartIsoShanghai();

  const hasDaily = await hasLedgerGrantSince(
    client,
    userId,
    LEDGER_REASON.dailyRefresh,
    dayStart,
  );
  if (!hasDaily && allowances.daily > 0) {
    await grantCredits(
      client,
      userId,
      allowances.daily,
      LEDGER_REASON.dailyRefresh,
    );
    issued.daily = true;
    issued.daily_amount = allowances.daily;
  }

  const hasMonthly = await hasLedgerGrantSince(
    client,
    userId,
    LEDGER_REASON.monthlyRefresh,
    monthStart,
  );
  if (!hasMonthly && allowances.monthly > 0) {
    await grantCredits(
      client,
      userId,
      allowances.monthly,
      LEDGER_REASON.monthlyRefresh,
    );
    issued.monthly = true;
    issued.monthly_amount = allowances.monthly;
  }

  return issued;
}

export async function spendCredits(
  client: SupabaseClient,
  userId: string,
  amount: number,
  reason: string,
): Promise<{ ok: true; balance: number } | { ok: false; balance: number }> {
  if (amount <= 0) {
    const { data } = await client
      .from("laper_user_profiles")
      .select("credit_balance")
      .eq("user_id", userId)
      .maybeSingle();
    return { ok: true, balance: data?.credit_balance ?? 0 };
  }

  const { data: profile, error: readErr } = await client
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .single();
  if (readErr) throw readErr;

  const current = profile?.credit_balance ?? 0;
  if (current < amount) {
    return { ok: false, balance: current };
  }

  const next = current - amount;
  const { error: updateErr } = await client
    .from("laper_user_profiles")
    .update({ credit_balance: next })
    .eq("user_id", userId);
  if (updateErr) throw updateErr;

  const { error: ledgerErr } = await client.from("laper_credit_ledger").insert({
    user_id: userId,
    amount: -amount,
    reason,
  });
  if (ledgerErr) throw ledgerErr;

  return { ok: true, balance: next };
}

export async function seedWelcomeBonusIfNeeded(
  client: SupabaseClient,
  userId: string,
): Promise<void> {
  const { count, error } = await client
    .from("laper_credit_ledger")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw error;
  if ((count ?? 0) > 0) return;

  const { data: profile, error: readErr } = await client
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .single();
  if (readErr) throw readErr;

  const balance = profile?.credit_balance ?? SIGNUP_CREDITS;
  if (balance !== SIGNUP_CREDITS) return;

  await client.from("laper_credit_ledger").insert({
    user_id: userId,
    amount: SIGNUP_CREDITS,
    reason: LEDGER_REASON.welcomeBonus,
  });
}
