"use client";

import { useEffect, useState } from "react";

import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

const MONTHLY_TOKEN_CAP = 4_000_000;

function formatTokenCount(value: number) {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${m >= 10 ? m.toFixed(0) : m.toFixed(2)}M`;
  }
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

function formatLimit(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

function usageBarColor(ratio: number) {
  if (ratio >= 0.9) return "#dc2626";
  if (ratio >= 0.7) return "#f59e0b";
  return "#1a4a35";
}

function ToolStatRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex h-9 items-center justify-between border-b border-border/50">
      <span className="text-base text-muted-foreground">{label}</span>
      <span
        className={[
          "text-base text-foreground",
          mono ? "tabular-nums" : "",
        ].join(" ")}
      >
        {value}
      </span>
    </div>
  );
}

/** Production `ka` — inline AI usage block in the writing tool panel. */
export function ToolPanelAIUsage() {
  const { dict } = useDictionary();
  const tp = dict.app.project.toolPanel;
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [tokenUsed, setTokenUsed] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!apiEnabled) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await bindLaperApiSession();
        const bal = await getCreditBalance();
        if (!cancelled && typeof bal.balance === "number") {
          setTokenUsed(Math.max(0, MONTHLY_TOKEN_CAP - bal.balance));
        }
      } catch {
        /* keep defaults */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, apiEnabled]);

  const pending = !hydrated || loading;

  const limit = MONTHLY_TOKEN_CAP;
  const ratio = limit > 0 ? Math.min(1, tokenUsed / limit) : 0;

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
                  / {formatLimit(limit)}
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
      <ToolStatRow label={tp.aiUsageCreditsDeducted} value={0} mono />
    </div>
  );
}
