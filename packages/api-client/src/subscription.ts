import { laperApi } from "./client";

export type UserRule = {
  level: string;
  project_count: number;
  invite_count: number;
  used_project: number;
  used_invite: number;
  acquired_days: number;
};

export type SubscriptionStatus = {
  user_rule: UserRule;
  invite_record_count?: number;
};

export type SubscriptionPlanItem = {
  id: string;
  name: string;
  price_month: number;
  project_limit: number;
};

export async function getSubscriptionStatus() {
  return laperApi.post<SubscriptionStatus>("subscription/status", {});
}

export async function listSubscriptionPlans() {
  return laperApi.post<{ items: SubscriptionPlanItem[] }>(
    "subscription/list",
    {},
  );
}
