/** Mirrors laper-backend/node-api credits-config (production api.laper.ai). */

export type PlanTier = "junior" | "senior" | "master";

export const SIGNUP_CREDITS = 100;
export const DEFAULT_TASK_COST = 50;

export const TIER_CREDITS: Record<PlanTier, { daily: number; monthly: number }> =
  {
    junior: { daily: 60, monthly: 0 },
    senior: { daily: 80, monthly: 500 },
    master: { daily: 160, monthly: 4000 },
  };

export const CHAT_LIMITS: Record<PlanTier, number> = {
  junior: 15,
  senior: 500,
  master: 9999,
};

export const LEDGER_REASON = {
  dailyRefresh: "Daily Refresh",
  monthlyRefresh: "Monthly Refresh",
  welcomeBonus: "Welcome Bonus",
  aiChat: "AI Chat",
} as const;

export function currentMonthStartIsoShanghai(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}-01T00:00:00+08:00`;
}

export function currentDayStartIsoShanghai(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}T00:00:00+08:00`;
}

export function chatPeriodKeyShanghai(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export function normalizeUserTier(raw: unknown): PlanTier {
  if (raw === "senior" || raw === "master") return raw;
  return "junior";
}
