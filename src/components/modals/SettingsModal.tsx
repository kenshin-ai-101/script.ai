"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import { isLaperApiEnabled } from "@/lib/laper-api";
import type { SettingsPanelTab } from "@/lib/modals/dl";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";

import { GiftSettingsTab } from "./settings/GiftSettingsTab";
import { SettingsPanelContent } from "./settings/SettingsPanelContent";

type SettingsModalProps = {
  initialTab: SettingsPanelTab;
  onClose: () => void;
};

const SIDEBAR_TABS: SettingsPanelTab[] = [
  "profile",
  "account",
  "subscription",
  "billing",
  "gift",
];

export function SettingsModal({ initialTab, onClose }: SettingsModalProps) {
  const { dict } = useDictionary();
  const m = dict.app.modals.settings;
  const e = dict.app.earn;
  const shell = dict.app.shell;
  const [tab, setTab] = useState<SettingsPanelTab>(initialTab);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        setEmail(data.user?.email ?? null);
      });
    }
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const panelTitle =
    tab === "gift"
      ? m.gift.title
      : tab === "profile"
        ? m.profile.title
        : tab === "account"
          ? m.account.title
          : tab === "subscription"
            ? m.subscription.title
            : m.billing.title;

  const renderPanel = () => {
    if (tab === "gift") {
      if (!isLaperApiEnabled()) {
        return (
          <SettingsPanelContent title={panelTitle}>
            <p className="text-sm text-muted-foreground">{e.apiRequired}</p>
          </SettingsPanelContent>
        );
      }
      return (
        <SettingsPanelContent title={panelTitle}>
          <GiftSettingsTab />
        </SettingsPanelContent>
      );
    }

    if (tab === "profile") {
      return (
        <SettingsPanelContent title={panelTitle}>
          <p className="text-sm text-muted-foreground">{m.profile.generalDesc}</p>
        </SettingsPanelContent>
      );
    }

    if (tab === "account") {
      return (
        <SettingsPanelContent title={panelTitle}>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">{email ?? shell.userFallback}</p>
            <p className="text-xs text-muted-foreground">{shell.earnDescription}</p>
          </div>
        </SettingsPanelContent>
      );
    }

    if (tab === "subscription") {
      return (
        <SettingsPanelContent title={panelTitle}>
          <p className="mb-4 text-sm text-muted-foreground">
            {m.subscription.planDesc}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              openSubscriptionUpgradeModal();
            }}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            {m.subscription.upgradeButton}
          </button>
        </SettingsPanelContent>
      );
    }

    return (
      <SettingsPanelContent title={panelTitle}>
        <p className="text-sm text-muted-foreground">{m.billing.planDesc}</p>
      </SettingsPanelContent>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={dict.app.modals.close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        className="relative z-10 flex h-[600px] w-[900px] max-w-[92vw] overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
      >
        <div className="flex w-[200px] shrink-0 flex-col border-r border-border bg-muted">
          <div className="border-b border-border px-4 py-4">
            <h2 className="text-xl font-semibold leading-10 text-foreground">
              {m.title}
            </h2>
          </div>
          <div className="flex-1 p-2">
            {SIDEBAR_TABS.map((id) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`mb-1 flex w-full items-center rounded-lg px-3 py-2 text-left transition-all ${
                    active
                      ? "bg-accent/[0.08] font-semibold text-foreground"
                      : "font-normal text-muted-foreground hover:bg-accent/[0.03]"
                  }`}
                >
                  <span className="text-sm leading-snug">{m.tabs[id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="absolute right-6 top-4 z-10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={dict.app.modals.close}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {renderPanel()}
        </div>
      </div>
    </div>
  );
}
