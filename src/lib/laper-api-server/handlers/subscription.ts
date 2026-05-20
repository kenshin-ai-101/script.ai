import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

import { PLANS } from "@/lib/plans";
import { getProjectLimitForLevel } from "@/lib/subscription/plan-limits";

import { apiOk } from "../response";

import {
  countActiveProjectsForUser,
  resolveUserPlanLevel,
} from "../project-quota";

export async function subscriptionStatus(client: SupabaseClient, user: User) {
  const level = resolveUserPlanLevel(user);
  const used_project = await countActiveProjectsForUser(client, user.id);
  const project_count = getProjectLimitForLevel(level);

  return apiOk({
    user_rule: {
      level,
      project_count,
      invite_count: 10,
      used_invite: 0,
      used_project,
      acquired_days: 0,
    },
    invite_record_count: 0,
  });
}

export async function subscriptionList() {
  const items = PLANS.map((plan) => ({
    id: plan.id,
    name: plan.id,
    price_month: plan.priceMonth,
    project_limit: getProjectLimitForLevel(plan.id),
  }));
  return apiOk({ items });
}
