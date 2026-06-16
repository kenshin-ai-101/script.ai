/** Production-aligned credit usage helpers for UI. */

import { DEFAULT_CHAT_CREDIT_COST } from "@laper/api-client";

export { DEFAULT_CHAT_CREDIT_COST };

export function resolveMonthlyCreditUsage(input: {
  balance: number;
  monthly_used?: number;
}): { used: number; balance: number } {
  const used =
    typeof input.monthly_used === "number" && input.monthly_used >= 0
      ? input.monthly_used
      : 0;
  return {
    used,
    balance: Math.max(0, input.balance),
  };
}

export function formatCreditCount(value: number) {
  return value.toLocaleString();
}

/** @deprecated Use formatCreditCount — kept for call sites migrating from token UI. */
export const formatTokenCount = formatCreditCount;

/** @deprecated Kept for sidebar quota display during migration. */
export function formatTokenLimit(value: number) {
  return formatCreditCount(value);
}

/** @deprecated Legacy token cap constant; credits have no single monthly cap. */
export const MONTHLY_TOKEN_CAP = 4_000_000;

/** @deprecated Use resolveMonthlyCreditUsage */
export function resolveMonthlyTokenUsage(input: {
  balance: number;
  monthly_credits?: number;
  monthly_used?: number;
}): { used: number; limit: number } {
  const { used } = resolveMonthlyCreditUsage(input);
  return { used, limit: input.monthly_credits ?? 0 };
}

export function tokenUsedFromCreditBalance(): number {
  return 0;
}
