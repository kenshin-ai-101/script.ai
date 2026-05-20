"use client";

import { getSubscriptionStatus, isLaperApiEnabled } from "@/lib/laper-api";
import { LaperApiError } from "@/lib/laper-api/errors";
import {
  getProjectLimitForLevel,
  isProjectQuotaExceeded,
  normalizeUserLevel,
  type UserPlanLevel,
} from "@/lib/subscription/plan-limits";
import { listAppProjects } from "@/lib/projects/app-projects";
import {
  bindLaperApiSession,
  getSupabaseSession,
  getUserId,
} from "@/lib/projects/session";

export type ProjectQuotaSnapshot = {
  level: UserPlanLevel;
  limit: number;
  used: number;
  allowed: boolean;
};

async function countLocalActiveProjects(): Promise<number> {
  const rows = await listAppProjects("projects");
  return rows.filter((p) => p.deletedAt == null).length;
}

export async function fetchProjectQuota(): Promise<ProjectQuotaSnapshot> {
  if (isLaperApiEnabled()) {
    await bindLaperApiSession();
    const status = await getSubscriptionStatus();
    const rule = status.user_rule;
    const level = normalizeUserLevel(rule.level);
    const limit =
      typeof rule.project_count === "number" && rule.project_count !== 0
        ? rule.project_count
        : getProjectLimitForLevel(level);
    const used = rule.used_project ?? 0;
    return {
      level,
      limit,
      used,
      allowed: !isProjectQuotaExceeded(used, limit),
    };
  }

  const session = await getSupabaseSession();
  const userId = getUserId(session);
  if (!userId) {
    return {
      level: "junior",
      limit: getProjectLimitForLevel("junior"),
      used: 0,
      allowed: true,
    };
  }

  const meta = session?.user?.user_metadata as Record<string, unknown> | undefined;
  const level = normalizeUserLevel(meta?.subscription_level ?? meta?.plan_level);
  const limit = getProjectLimitForLevel(level);
  const used = await countLocalActiveProjects();
  return {
    level,
    limit,
    used,
    allowed: !isProjectQuotaExceeded(used, limit),
  };
}

export async function assertCanCreateProject(): Promise<ProjectQuotaSnapshot> {
  const quota = await fetchProjectQuota();
  if (!quota.allowed) {
    throw new LaperApiError(
      "Project limit reached",
      400,
      10101,
      quota,
    );
  }
  return quota;
}
