"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchChatUsage } from "@laper/agent/client";

import { CHAT_USAGE_CHANGED_EVENT } from "@/lib/chat-usage-events";
import { useHydrated } from "@/hooks/use-hydrated";

export type ChatUsageSnapshot = {
  tier: "junior" | "senior" | "master";
  count: number;
  limit: number;
  remaining: number;
  allowed: boolean;
  model?: string;
};

const DEFAULT_USAGE: ChatUsageSnapshot = {
  tier: "senior",
  count: 0,
  limit: 1_000,
  remaining: 1_000,
  allowed: true,
};

export function useChatUsage() {
  const hydrated = useHydrated();
  const [usage, setUsage] = useState<ChatUsageSnapshot>(DEFAULT_USAGE);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!hydrated) return;
    setLoading(true);
    try {
      const data = await fetchChatUsage();
      if (!data) return;
      const count = data.count ?? 0;
      const limit = data.limit ?? DEFAULT_USAGE.limit;
      setUsage({
        tier: data.tier ?? DEFAULT_USAGE.tier,
        count,
        limit,
        remaining: data.remaining ?? Math.max(0, limit - count),
        allowed: data.allowed ?? count < limit,
        model: data.model,
      });
    } catch {
      /* Usage is best-effort; keep the last known snapshot. */
    } finally {
      setLoading(false);
    }
  }, [hydrated]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
    usage,
    pending: !hydrated || loading,
    refresh,
  };
}
