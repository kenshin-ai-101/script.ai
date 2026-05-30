"use client";

import { useCallback, useEffect, useState } from "react";

import { useHydrated } from "@/hooks/use-hydrated";
import { CHAT_USAGE_CHANGED_EVENT } from "@/lib/chat-usage-events";
import {
  MONTHLY_TOKEN_CAP,
  resolveMonthlyTokenUsage,
} from "@/lib/monthly-token-usage";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

export function useMonthlyTokenUsage() {
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [tokenUsed, setTokenUsed] = useState(0);
  const [tokenLimit, setTokenLimit] = useState(MONTHLY_TOKEN_CAP);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!hydrated || !apiEnabled) return;
    setLoading(true);
    try {
      await bindLaperApiSession();
      const bal = await getCreditBalance();
      if (typeof bal.balance === "number") {
        const { used, limit } = resolveMonthlyTokenUsage({
          balance: bal.balance,
          monthly_credits: bal.monthly_credits,
          monthly_used: bal.monthly_used,
        });
        setTokenUsed(used);
        setTokenLimit(limit);
      }
    } catch {
      /* keep last snapshot */
    } finally {
      setLoading(false);
    }
  }, [apiEnabled, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (!apiEnabled) {
      setLoading(false);
      return;
    }
    void refresh();
  }, [apiEnabled, hydrated, refresh]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    const onRefresh = () => {
      void refresh();
    };
    window.addEventListener(CHAT_USAGE_CHANGED_EVENT, onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      window.removeEventListener(CHAT_USAGE_CHANGED_EVENT, onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [hydrated, refresh]);

  const limit = tokenLimit > 0 ? tokenLimit : MONTHLY_TOKEN_CAP;
  const ratio = limit > 0 ? Math.min(1, tokenUsed / limit) : 0;

  return {
    tokenUsed,
    limit,
    ratio,
    pending: !hydrated || loading,
    refresh,
  };
}
