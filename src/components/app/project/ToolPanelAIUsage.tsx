"use client";

import { useMonthlyTokenUsage } from "@/hooks/use-monthly-token-usage";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  formatTokenCount,
  formatTokenLimit,
} from "@/lib/monthly-token-usage";

function usageBarColor(ratio: number) {
  if (ratio >= 0.9) return "#dc2626";
  if (ratio >= 0.7) return "#f59e0b";
  return "#1a4a35";
}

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

/** Production `ka` — inline AI usage block in the writing tool panel. */
export function ToolPanelAIUsage() {
  const { dict } = useDictionary();
  const tp = dict.app.project.toolPanel;
  const { tokenUsed, limit, ratio, pending } = useMonthlyTokenUsage();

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
              <>
                {formatTokenCount(tokenUsed)}
                <span className="text-muted-foreground">
                  {" "}
                  / {formatTokenLimit(limit)}
                </span>
              </>
            )}
          </span>
        </div>
        {!pending && limit > 0 ? (
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${ratio * 100}%`,
                backgroundColor: usageBarColor(ratio),
              }}
            />
          </div>
        ) : null}
      </div>
      <ToolStatRow label={tp.aiUsageTier} value={tp.planJunior} />
    </div>
  );
}
