import type { ApiEnvelope } from "./types";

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

function publicApiBase(): string {
  const base = process.env.NEXT_PUBLIC_LAPER_API_URL?.trim();
  if (base) return base.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

/** Public credit economy config (no auth). */
export async function fetchPublicCreditConfig(): Promise<CreditConfig> {
  const origin = publicApiBase();
  const url = `${origin}/api/v1/public/credit-config`;
  const res = await fetch(url, { method: "GET" });
  const body = (await res.json()) as ApiEnvelope<CreditConfig>;
  if (!res.ok || body.code !== 200 || !body.data) {
    throw new Error(body.message ?? "Failed to load credit config");
  }
  return body.data;
}
