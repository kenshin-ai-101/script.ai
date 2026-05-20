import type { PlanId } from "@/lib/plans";

export type UserPlanLevel = PlanId | "free";

/** Production plan caps (Junior 2 · Senior 3 · Master unlimited). */
export const PROJECT_LIMIT_BY_LEVEL: Record<UserPlanLevel, number> = {
  free: 2,
  junior: 2,
  senior: 3,
  master: -1,
};

export function normalizeUserLevel(raw: unknown): UserPlanLevel {
  if (raw === "senior" || raw === "master" || raw === "junior") return raw;
  if (raw === "free") return "free";
  return "junior";
}

/** `-1` means unlimited. */
export function getProjectLimitForLevel(level: UserPlanLevel): number {
  return PROJECT_LIMIT_BY_LEVEL[level] ?? PROJECT_LIMIT_BY_LEVEL.junior;
}

export function isProjectQuotaExceeded(
  used: number,
  limit: number,
): boolean {
  if (limit < 0) return false;
  return used >= limit;
}
