"use client";

import { useCallback, useEffect, useState } from "react";

import { useHydrated } from "@/hooks/use-hydrated";
import { CHAT_USAGE_CHANGED_EVENT } from "@/lib/chat-usage-events";
import {
  DEFAULT_CHAT_CREDIT_COST,
  resolveMonthlyCreditUsage,
} from "@/lib/monthly-token-usage";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

export function useMonthlyTokenUsage() {
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [creditsUsed, setCreditsUsed] = useState(0);
  const [balance, setBalance] = useState(0);
  const [chatCost, setChatCost] = useState(DEFAULT_CHAT_CREDIT_COST);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!hydrated || !apiEnabled) return;
    setLoading(true);
    try {
      await bindLaperApiSession();
      const bal = await getCreditBalance();
      if (typeof bal.balance === "number") {
        const { used, balance: nextBalance } = resolveMonthlyCreditUsage({
          balance: bal.balance,
          monthly_used: bal.monthly_used,
        });
        setCreditsUsed(used);
        setBalance(nextBalance);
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

  return {
    /** Credits consumed this calendar month (Asia/Shanghai). */
    creditsUsed,
    /** Alias for legacy token-based call sites. */
    tokenUsed: creditsUsed,
    balance,
    chatCost,
    setChatCost,
    limit: 0,
    ratio: 0,
    pending: !hydrated || loading,
    refresh,
  };
}
