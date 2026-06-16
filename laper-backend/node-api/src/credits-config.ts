/** Production-aligned credit economy (from api.laper.ai/public/credit-config). */

export type PlanTier = "junior" | "senior" | "master";

export const SIGNUP_CREDITS = 100;

export const DEFAULT_TASK_COST = 50;

/** Legacy wallet constants kept for older route modules during migration. */
export const MONTHLY_AI_CREDITS = 4_000_000;
export const DAILY_AI_CREDITS = 10;
export const LEGACY_WALLET_BALANCE_THRESHOLD = 10_000;

export const TIER_CREDITS: Record<
  PlanTier,
  { daily: number; monthly: number }
> = {
  junior: { daily: 60, monthly: 0 },
  senior: { daily: 80, monthly: 500 },
  master: { daily: 160, monthly: 4000 },
};

export const CHAT_LIMITS: Record<PlanTier, number> = {
  junior: 15,
  senior: 500,
  master: 9999,
};

export const PROJECT_LIMITS: Record<PlanTier | "free", number> = {
  free: 2,
  junior: 2,
  senior: 3,
  master: -1,
};

export const SHOT_LIMITS: Record<PlanTier, number> = {
  junior: 10,
  senior: 50,
  master: -1,
};

export const TASK_COSTS: Record<string, number> = {
  CastingPoster: 100,
  CharacterPortrait: 25,
  DirectorRoundtable: 200,
  LocationScouting: 25,
  MoviePoster: 40,
  OnePageOutline: 5,
  OnePager: 25,
  PropImage: 25,
  SceneStill: 25,
  ScreenshotLocalize: 50,
  ScriptTableRead: 80,
  StoryboardFrame: 25,
};

export const ASPECT_RATIOS: Record<string, string> = {
  CastingPoster: "9:16",
  CharacterPortrait: "1:1",
  DirectorRoundtable: "1:1",
  LocationScouting: "16:9",
  MoviePoster: "3:4",
  OnePager: "21:9",
  PropImage: "1:1",
  SceneStill: "16:9",
  ScreenshotLocalize: "1242:2688",
  ScriptTableRead: "1:1",
  StoryboardFrame: "16:9",
};

export const JUNIOR_SCRIPT_LINE_LIMIT = 300;

export const LEDGER_REASON = {
  dailyRefresh: "Daily Refresh",
  monthlyRefresh: "Monthly Refresh",
  welcomeBonus: "Welcome Bonus",
  aiChat: "AI Chat",
  inviteRedeem: "Invite code redeemed",
  referralBonus: "Referral Bonus",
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

export function publicCreditConfigPayload() {
  return {
    task_costs: TASK_COSTS,
    default_cost: DEFAULT_TASK_COST,
    tier_credits: TIER_CREDITS,
    tiers: ["junior", "senior", "master"] as const,
    aspect_ratios: ASPECT_RATIOS,
    junior_script_line_limit: JUNIOR_SCRIPT_LINE_LIMIT,
    shot_limits: SHOT_LIMITS,
    chat_limits: CHAT_LIMITS,
    project_limits: PROJECT_LIMITS,
  };
}

export function taskCost(taskType?: string | null): number {
  if (!taskType) return DEFAULT_TASK_COST;
  return TASK_COSTS[taskType] ?? DEFAULT_TASK_COST;
}
