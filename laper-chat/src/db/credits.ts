import { getSupabaseAdmin } from "./supabase-admin.js";

/** Matches node-api MONTHLY_AI_CREDITS — wallet starts at full monthly pool. */
const MONTHLY_AI_CREDITS = 4_000_000;

function tokensFromUsage(usage: {
  totalTokens?: number | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
}): number {
  if (typeof usage.totalTokens === "number" && usage.totalTokens > 0) {
    return usage.totalTokens;
  }
  const input = usage.inputTokens ?? 0;
  const output = usage.outputTokens ?? 0;
  return input + output;
}

/** Deduct chat tokens from wallet + append ledger row (powers monthly_used UI). */
export async function recordChatTokenUsage(
  userId: string,
  usage: {
    totalTokens?: number | null;
    inputTokens?: number | null;
    outputTokens?: number | null;
  },
  reason = "Screenwriting copilot",
): Promise<void> {
  const tokens = Math.ceil(tokensFromUsage(usage));
  if (tokens <= 0) return;

  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: profile, error: readErr } = await sb
    .from("laper_user_profiles")
    .select("credit_balance")
    .eq("user_id", userId)
    .maybeSingle();
  if (readErr) {
    console.error("[laper-chat] recordChatTokenUsage read:", readErr.message);
    return;
  }

  const current = profile?.credit_balance ?? MONTHLY_AI_CREDITS;
  const next = Math.max(0, current - tokens);

  if (profile) {
    const { error } = await sb
      .from("laper_user_profiles")
      .update({ credit_balance: next })
      .eq("user_id", userId);
    if (error) {
      console.error("[laper-chat] recordChatTokenUsage update:", error.message);
      return;
    }
  } else {
    const code = userId.replace(/-/g, "").slice(0, 8).toUpperCase();
    const { error } = await sb.from("laper_user_profiles").insert({
      user_id: userId,
      credit_balance: next,
      referral_code: code,
    });
    if (error) {
      console.error("[laper-chat] recordChatTokenUsage insert:", error.message);
      return;
    }
  }

  const { error: ledgerErr } = await sb.from("laper_credit_ledger").insert({
    user_id: userId,
    amount: -tokens,
    reason,
  });
  if (ledgerErr) {
    console.error("[laper-chat] recordChatTokenUsage ledger:", ledgerErr.message);
  }
}
