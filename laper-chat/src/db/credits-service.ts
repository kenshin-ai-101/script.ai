import {
  currentDayStartIsoShanghai,
  currentMonthStartIsoShanghai,
  LEDGER_REASON,
  TIER_CREDITS,
  type PlanTier,
} from "./credits-config.js";
import { getSupabaseAdmin } from "./supabase-admin.js";

async function hasLedgerGrantSince(
  userId: string,
  reason: string,
  sinceIso: string,
): Promise<boolean> {
  const sb = getSupabaseAdmin();
  if (!sb) return false;

  const { data, error } = await sb
    .from("laper_credit_ledger")
    .select("id")
    .eq("user_id", userId)
    .eq("reason", reason)
    .gte("created_at", sinceIso)
    .gt("amount", 0)
    .limit(1);
  if (error) throw new Error(`hasLedgerGrantSince: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");
  if (amount <= 0) return 0;

  const { data: profile, error: readErr } = await sb
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .single();
  if (readErr) throw new Error(`grantCredits read: ${readErr.message}`);

  const next = (profile?.credit_balance ?? 0) + amount;
  const { error: updateErr } = await sb
    .from("laper_user_profiles")
    .update({ credit_balance: next })
    .eq("user_id", userId);
  if (updateErr) throw new Error(`grantCredits update: ${updateErr.message}`);

  const { error: ledgerErr } = await sb.from("laper_credit_ledger").insert({
    user_id: userId,
    amount,
    reason,
  });
  if (ledgerErr) throw new Error(`grantCredits ledger: ${ledgerErr.message}`);

  return next;
}

export async function maybeRefreshCredits(
  userId: string,
  tier: PlanTier,
): Promise<void> {
  const allowances = TIER_CREDITS[tier];
  const dayStart = currentDayStartIsoShanghai();
  const monthStart = currentMonthStartIsoShanghai();

  const hasDaily = await hasLedgerGrantSince(
    userId,
    LEDGER_REASON.dailyRefresh,
    dayStart,
  );
  if (!hasDaily && allowances.daily > 0) {
    await grantCredits(userId, allowances.daily, LEDGER_REASON.dailyRefresh);
  }

  const hasMonthly = await hasLedgerGrantSince(
    userId,
    LEDGER_REASON.monthlyRefresh,
    monthStart,
  );
  if (!hasMonthly && allowances.monthly > 0) {
    await grantCredits(
      userId,
      allowances.monthly,
      LEDGER_REASON.monthlyRefresh,
    );
  }
}

export async function spendCredits(
  userId: string,
  amount: number,
  reason: string,
): Promise<{ ok: true; balance: number } | { ok: false; balance: number }> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");
  if (amount <= 0) {
    const { data } = await sb
      .from("laper_user_profiles")
      .select("credit_balance")
      .eq("user_id", userId)
      .maybeSingle();
    return { ok: true, balance: data?.credit_balance ?? 0 };
  }

  const { data: profile, error: readErr } = await sb
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .single();
  if (readErr) throw new Error(`spendCredits read: ${readErr.message}`);

  const current = profile?.credit_balance ?? 0;
  if (current < amount) {
    return { ok: false, balance: current };
  }

  const next = current - amount;
  const { error: updateErr } = await sb
    .from("laper_user_profiles")
    .update({ credit_balance: next })
    .eq("user_id", userId);
  if (updateErr) throw new Error(`spendCredits update: ${updateErr.message}`);

  const { error: ledgerErr } = await sb.from("laper_credit_ledger").insert({
    user_id: userId,
    amount: -amount,
    reason,
  });
  if (ledgerErr) throw new Error(`spendCredits ledger: ${ledgerErr.message}`);

  return { ok: true, balance: next };
}

export async function getCreditBalance(userId: string): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");

  const { data, error } = await sb
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`getCreditBalance: ${error.message}`);
  return data?.credit_balance ?? 0;
}
