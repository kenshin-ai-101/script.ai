import {
  DEFAULT_TASK_COST,
  LEDGER_REASON,
} from "./credits-config.js";
import {
  getCreditBalance,
  maybeRefreshCredits,
  spendCredits,
} from "./credits-service.js";
import { resolveUserTier } from "./user-tier.js";

/** Per-message AI chat cost (production default_cost = 50). */
export async function chargeChatCredits(
  userId: string,
  cost = DEFAULT_TASK_COST,
): Promise<
  | { ok: true; balance: number; cost: number }
  | { ok: false; balance: number; cost: number }
> {
  const tier = await resolveUserTier(userId);
  await maybeRefreshCredits(userId, tier);

  const spent = await spendCredits(userId, cost, LEDGER_REASON.aiChat);
  if (!spent.ok) {
    return { ok: false, balance: spent.balance, cost };
  }
  return { ok: true, balance: spent.balance, cost };
}

export async function readChatCreditBalance(userId: string): Promise<number> {
  const tier = await resolveUserTier(userId);
  await maybeRefreshCredits(userId, tier);
  return getCreditBalance(userId);
}
