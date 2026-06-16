import type { ApiEnvelope } from "./types";
import { resolveLaperApiRequestUrl } from "./urls";

export const DEFAULT_CHAT_CREDIT_COST = 50;

export type CreditConfig = {
  task_costs: Record<string, number>;
  default_cost: number;
  tier_credits: Record<
    "junior" | "senior" | "master",
    { daily: number; monthly: number }
  >;
  tiers: readonly ("junior" | "senior" | "master")[];
  aspect_ratios: Record<string, string>;
  junior_script_line_limit: number;
  shot_limits: Record<"junior" | "senior" | "master", number>;
  chat_limits: Record<"junior" | "senior" | "master", number>;
  project_limits: Record<"free" | "junior" | "senior" | "master", number>;
};

/** Public credit economy config (no auth). */
export async function fetchPublicCreditConfig(): Promise<CreditConfig> {
  const url = resolveLaperApiRequestUrl("public/credit-config");
  let res: Response;
  try {
    res = await fetch(url, { method: "GET" });
  } catch (err) {
    if (
      err instanceof TypeError &&
      /failed to fetch|networkerror|load failed/i.test(err.message)
    ) {
      throw new Error("Failed to load credit config");
    }
    throw err;
  }
  const body = (await res.json()) as ApiEnvelope<CreditConfig>;
  if (!res.ok || body.code !== 200 || !body.data) {
    throw new Error(body.message ?? "Failed to load credit config");
  }
  return body.data;
}
