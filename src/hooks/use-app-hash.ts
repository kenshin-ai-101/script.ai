"use client";

import { useEffect } from "react";

import { Dl, type SettingsTab } from "@/lib/modals/dl";

function tabFromHash(hash: string): SettingsTab {
  const segment = hash.replace(/^#/, "").split("/").filter(Boolean);
  if (segment[0] === "gift") return "gift";
  if (segment[0] === "referrals") return "referrals";
  if (segment[0] === "settings") {
    const sub = segment[1];
    if (sub === "gift" || sub === "referrals" || sub === "credits") {
      return sub;
    }
    return "account";
  }
  if (segment[0] === "credits") return "credits";
  return "account";
}

function applyHash(hash: string) {
  const normalized = hash.replace(/^#/, "").trim();
  if (!normalized) {
    return;
  }

  if (normalized === "import" || normalized === "fdx-import") {
    Dl.open("fdx-import", {});
    return;
  }

  if (
    normalized === "settings" ||
    normalized.startsWith("settings/") ||
    normalized === "gift" ||
    normalized === "referrals" ||
    normalized === "credits"
  ) {
    Dl.open("settings", { tab: tabFromHash(normalized) });
  }
}

/** Mirror production hash overlays: `#settings/gift`, `#referrals`, `#import`. */
export function useAppHash() {
  useEffect(() => {
    const run = () => applyHash(window.location.hash);
    run();
    window.addEventListener("hashchange", run);
    return () => window.removeEventListener("hashchange", run);
  }, []);
}

export function openSettingsHash(tab: SettingsTab) {
  if (typeof window === "undefined") return;
  const segment =
    tab === "account" ? "settings" : tab === "gift" ? "gift" : tab === "referrals" ? "referrals" : "settings/credits";
  window.location.hash = segment;
  Dl.open("settings", { tab });
}
