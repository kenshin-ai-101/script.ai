"use client";

import { useEffect, useState } from "react";

import { useCreditConfig } from "@/hooks/use-credit-config";
import { useMonthlyTokenUsage } from "@/hooks/use-monthly-token-usage";
import { useDictionary } from "@/i18n/dictionary-context";
import { formatCreditCount } from "@/lib/monthly-token-usage";
import {
  normalizeUserLevel,
  type UserPlanLevel,
} from "@/lib/subscription/plan-limits";
import { bindLaperApiSession, getSupabaseSession } from "@/lib/projects";

function ToolStatRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex h-9 items-center justify-between border-b border-border/50">
      <span className="text-base text-muted-foreground">{label}</span>
      <span className="text-base text-foreground">{value}</span>
    </div>
  );
}

function planLabelForLevel(
  level: UserPlanLevel,
  labels: { planJunior: string; planSenior?: string; planMaster?: string },
) {
  if (level === "master") return labels.planMaster ?? "Master";
  if (level === "senior") return labels.planSenior ?? "Senior";
  return labels.planJunior;
}

/** Production-aligned AI usage block in the writing tool panel. */
export function ToolPanelAIUsage() {
  const { dict } = useDictionary();
  const tp = dict.app.project.toolPanel;
  const { creditsUsed, balance, pending } = useMonthlyTokenUsage();
  const { defaultCost } = useCreditConfig();
  const [planLevel, setPlanLevel] = useState<UserPlanLevel>("junior");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await bindLaperApiSession();
        const session = await getSupabaseSession();
        const meta = session?.user?.user_metadata as
          | Record<string, unknown>
          | undefined;
        const level = normalizeUserLevel(
          meta?.subscription_level ?? meta?.plan_level,
        );
        if (!cancelled) setPlanLevel(level === "free" ? "junior" : level);
      } catch {
        /* keep default */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const planLabel = planLabelForLevel(planLevel, {
    planJunior: tp.planJunior,
    planSenior: tp.planSenior,
    planMaster: tp.planMaster,
  });

  return (
    <div>
      <div className="flex h-9 flex-col justify-center gap-1.5 border-b border-border/50">
        <div className="flex items-center justify-between">
          <span className="text-base text-muted-foreground">
            {tp.aiUsageThisMonth}
          </span>
          <span className="text-base text-foreground tabular-nums">
            {pending ? (
              <span className="text-muted-foreground/60">…</span>
            ) : (
              formatCreditCount(creditsUsed)
            )}
          </span>
        </div>
      </div>
      <ToolStatRow
        label={tp.aiUsageCreditsDeducted}
        value={
          pending ? (
            <span className="text-muted-foreground/60">…</span>
          ) : (
            <span className="tabular-nums">{formatCreditCount(balance)}</span>
          )
        }
      />
      <ToolStatRow
        label={tp.aiEstimateCost ?? "Per message"}
        value={
          pending ? (
            <span className="text-muted-foreground/60">…</span>
          ) : (
            <span className="tabular-nums">{formatCreditCount(defaultCost)}</span>
          )
        }
      />
      <ToolStatRow label={tp.aiUsageTier} value={planLabel} />
    </div>
  );
}
