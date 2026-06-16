"use client";

import { useEffect, useState } from "react";

import {
  DEFAULT_CHAT_CREDIT_COST,
  fetchPublicCreditConfig,
  type CreditConfig,
} from "@/lib/laper-api";

export function useCreditConfig() {
  const [config, setConfig] = useState<CreditConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await fetchPublicCreditConfig();
        if (!cancelled) setConfig(next);
      } catch {
        if (!cancelled) {
          setConfig({
            default_cost: DEFAULT_CHAT_CREDIT_COST,
            task_costs: {},
            tier_credits: {
              junior: { daily: 60, monthly: 0 },
              senior: { daily: 80, monthly: 500 },
              master: { daily: 160, monthly: 4000 },
            },
            chat_limits: { junior: 15, senior: 500, master: 9999 },
            project_limits: { free: 2, junior: 2, senior: 3, master: -1 },
            shot_limits: { junior: 10, senior: 50, master: -1 },
            aspect_ratios: {},
            junior_script_line_limit: 300,
            tiers: ["junior", "senior", "master"],
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    config,
    defaultCost: config?.default_cost ?? DEFAULT_CHAT_CREDIT_COST,
    loading,
  };
}
