import { tool } from "ai";
import { z } from "zod";

import { DEFAULT_TASK_COST, type PlanTier } from "../db/credits-config.js";
import { readChatCreditBalance } from "../db/credits.js";
import {
  chatLimitForTier,
  resolveUserTier,
} from "../db/user-tier.js";
import { getUsageForUser, incrementUsage } from "../db/usage.js";

export type QuotaTier = PlanTier;

export function createGetChatQuotaTool(userId: string) {
  return tool({
    description:
      '查询当前用户本月 AI 对话用量配额 · 用户问"还能聊几次/还剩多少配额"时必调此工具拿实时数据, 严禁凭印象答数字',
    inputSchema: z.object({}),
    execute: async () => {
      const tier = await resolveUserTier(userId);
      const limit = chatLimitForTier(tier);
      const count = await getUsageForUser(userId);
      const balance = await readChatCreditBalance(userId);
      const remaining = Math.max(0, limit - count);
      return {
        tier,
        count,
        limit,
        remaining,
        balance,
        chat_cost: DEFAULT_TASK_COST,
        allowed: remaining > 0 && balance >= DEFAULT_TASK_COST,
      };
    },
  });
}

export async function checkQuotaAllowed(userId: string): Promise<{
  allowed: boolean;
  tier: QuotaTier;
  count: number;
  limit: number;
  balance: number;
  chatCost: number;
  insufficientCredits: boolean;
}> {
  const tier = await resolveUserTier(userId);
  const limit = chatLimitForTier(tier);
  const count = await getUsageForUser(userId);
  const balance = await readChatCreditBalance(userId);
  const chatCost = DEFAULT_TASK_COST;
  const quotaOk = count < limit;
  const creditsOk = balance >= chatCost;

  return {
    allowed: quotaOk && creditsOk,
    tier,
    count,
    limit,
    balance,
    chatCost,
    insufficientCredits: quotaOk && !creditsOk,
  };
}

export async function recordChatRound(userId: string): Promise<void> {
  await incrementUsage(userId);
}
