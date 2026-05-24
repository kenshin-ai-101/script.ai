import { tool } from "ai";
import { z } from "zod";

import { getUsageForUser, incrementUsage } from "../db/usage.js";

export type QuotaTier = "junior" | "senior" | "master";

const LIMITS: Record<QuotaTier, number> = {
  junior: 15,
  senior: 1_000,
  master: 4_000,
};

export function tierFromEnv(): QuotaTier {
  const raw = (process.env.LAPER_CHAT_DEV_TIER ?? "senior").toLowerCase();
  if (raw === "junior" || raw === "master" || raw === "senior") return raw;
  return "senior";
}

export function createGetChatQuotaTool(userId: string) {
  return tool({
    description:
      '查询当前用户本月 AI 对话用量配额 · 用户问"还能聊几次/还剩多少配额"时必调此工具拿实时数据, 严禁凭印象答数字',
    inputSchema: z.object({}),
    execute: async () => {
      const tier = tierFromEnv();
      const limit = LIMITS[tier];
      const count = await getUsageForUser(userId);
      const remaining = Math.max(0, limit - count);
      return {
        tier,
        count,
        limit,
        remaining,
        allowed: remaining > 0,
      };
    },
  });
}

export async function checkQuotaAllowed(userId: string): Promise<{
  allowed: boolean;
  tier: QuotaTier;
  count: number;
  limit: number;
}> {
  const tier = tierFromEnv();
  const limit = LIMITS[tier];
  const count = await getUsageForUser(userId);
  return {
    allowed: count < limit,
    tier,
    count,
    limit,
  };
}

export async function recordChatRound(userId: string): Promise<void> {
  await incrementUsage(userId);
}
