"use client";

import { useEffect } from "react";

import { Dl, type SettingsPanelTab } from "@/lib/modals/dl";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";

const SETTINGS_TABS = new Set<SettingsPanelTab>([
  "profile",
  "account",
  "subscription",
  "billing",
  "gift",
]);

function settingsTabFromHash(hash: string): SettingsPanelTab {
  const segment = hash.replace(/^#/, "").split("/").filter(Boolean);
  if (segment[0] === "settings") {
    const sub = segment[1] as SettingsPanelTab | undefined;
    if (sub && SETTINGS_TABS.has(sub)) return sub;
    return "profile";
  }
  if (segment[0] === "gift") return "gift";
  return "profile";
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
    normalized === "gift"
  ) {
    Dl.open("settings", { tab: settingsTabFromHash(normalized) });
    return;
  }

  if (normalized === "referrals") {
    Dl.open("referrals", {});
    return;
  }

  if (normalized === "credits" || normalized === "settings/credits") {
    Dl.open("credits", {});
    return;
  }

  if (normalized === "upgrade") {
    openSubscriptionUpgradeModal();
    return;
  }

  if (normalized === "feedback") {
    Dl.open("feedback", {});
    return;
  }

  if (normalized === "community") {
    Dl.open("community", {});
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

export function openSettingsHash(tab: SettingsPanelTab) {
  if (typeof window === "undefined") return;
  window.location.hash = `settings/${tab}`;
  Dl.open("settings", { tab });
}

export function openReferralsHash() {
  if (typeof window === "undefined") return;
  window.location.hash = "referrals";
  Dl.open("referrals", {});
}

export function openCreditsHash() {
  if (typeof window === "undefined") return;
  window.location.hash = "credits";
  Dl.open("credits", {});
}

export function openFeedbackHash() {
  if (typeof window === "undefined") return;
  window.location.hash = "feedback";
  Dl.open("feedback", {});
}

export function openCommunityHash() {
  if (typeof window === "undefined") return;
  window.location.hash = "community";
  Dl.open("community", {});
}
