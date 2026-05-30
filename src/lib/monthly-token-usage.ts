/** Production monthly AI token cap (writing tool panel / usage UI). */
export const MONTHLY_TOKEN_CAP = 4_000_000;

const LEGACY_WALLET_BALANCE_THRESHOLD = 10_000;

export function tokenUsedFromCreditBalance(
  balance: number,
  monthlyCredits: number = MONTHLY_TOKEN_CAP,
): number {
  const limit = monthlyCredits > 0 ? monthlyCredits : MONTHLY_TOKEN_CAP;
  if (balance > limit) return 0;
  if (balance > 0 && balance <= LEGACY_WALLET_BALANCE_THRESHOLD) return 0;
  return Math.max(0, limit - balance);
}

export function resolveMonthlyTokenUsage(input: {
  balance: number;
  monthly_credits?: number;
  monthly_used?: number;
}): { used: number; limit: number } {
  const limit =
    typeof input.monthly_credits === "number" && input.monthly_credits > 0
      ? input.monthly_credits
      : MONTHLY_TOKEN_CAP;

  if (typeof input.monthly_used === "number" && input.monthly_used >= 0) {
    return { used: Math.min(limit, input.monthly_used), limit };
  }

  return {
    used: tokenUsedFromCreditBalance(input.balance, limit),
    limit,
  };
}

export function formatTokenCount(value: number) {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${m >= 10 ? m.toFixed(0) : m.toFixed(2)}M`;
  }
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatTokenLimit(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}
