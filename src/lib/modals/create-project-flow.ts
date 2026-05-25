"use client";

import { fetchProjectQuota } from "@/lib/projects/project-quota";
import { Dl } from "@/lib/modals/dl";

export type CreateProjectSuccess = (
  projectId: string,
  options?: { initialPrompt?: string },
) => void;

/** Production: quota check first, then name modal; over limit opens subscription. */
export async function beginCreateProject(onSuccess: CreateProjectSuccess) {
  try {
    const quota = await fetchProjectQuota();
    if (!quota.allowed) {
      Dl.open("subscription", { reason: "project_limit" });
      return;
    }
    Dl.open("new-project", { onSuccess });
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
