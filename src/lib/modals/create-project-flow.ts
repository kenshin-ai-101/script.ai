"use client";

import { fetchProjectQuota } from "@/lib/projects/project-quota";
import { Dl } from "@/lib/modals/dl";
import type { AfterCreateProjectOptions } from "@/lib/navigate-after-create-project";

export type CreateProjectSuccess = (
  projectId: string,
  options?: AfterCreateProjectOptions,
) => void;

/** Production: quota check first, then name modal; over limit opens subscription. */
export async function beginCreateProject(onSuccess: CreateProjectSuccess) {
  try {
    const quota = await fetchProjectQuota();
    if (!quota.allowed) {
      Dl.open("subscription", { reason: "project_limit" });
      return;
    }
    Dl.open("new-project", { onSuccess, quotaPrechecked: true });
  } catch {
    Dl.open("new-project", { onSuccess });
  }
}

export function openSubscriptionLimitModal(
  reason: "project_limit" | "invite_limit" = "project_limit",
) {
  Dl.open("subscription", { reason });
}

/** App / project sidebars — subscription plans with dismissible modal. */
export function openSubscriptionUpgradeModal() {
  Dl.open("subscription", { reason: "upgrade" });
}
