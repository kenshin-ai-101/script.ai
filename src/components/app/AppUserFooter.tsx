"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Gift, Wallet } from "lucide-react";
import {
  SidebarUserAvatar,
  UpgradeUserSection,
} from "@/components/app/sidebar/UpgradeUserSection";
import { UserMenuPanel } from "@/components/app/sidebar/UserMenuPanel";
import { openReferralsHash, openSettingsHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession, isRemoteProjectsEnabled } from "@/lib/projects";
import { Button } from "@/components/ui/Button";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";

type AppUserFooterProps = {
  user: User | null;
  credits?: number;
  planId?: "junior" | "senior" | "master";
  expanded: boolean;
};

export function AppUserFooter({
  user,
  credits = 60,
  planId = "junior",
  expanded,
}: AppUserFooterProps) {
  const { dict } = useDictionary();
  const shell = dict.app.shell;
  const settings = dict.app.modals.settings.tabs;
  const [menuOpen, setMenuOpen] = useState(false);
  const [liveCredits, setLiveCredits] = useState<number | null>(null);
  const menuAnchorRef = useRef<HTMLButtonElement>(null);

  const displayCredits = liveCredits ?? credits;

  useEffect(() => {
    if (!isLaperApiEnabled() || !isRemoteProjectsEnabled()) return;
    let cancelled = false;
    void (async () => {
      try {
        await bindLaperApiSession();
        const bal = await getCreditBalance();
        if (!cancelled && typeof bal.balance === "number") {
          setLiveCredits(bal.balance);
        }
      } catch {
        /* keep fallback credits */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    (typeof meta?.nickname === "string" && meta.nickname) ||
    user?.email?.split("@")[0] ||
    shell.userFallback;
  const metaPlan =
    typeof meta?.subscription_level === "string"
      ? meta.subscription_level
      : typeof meta?.plan_level === "string"
        ? meta.plan_level
        : null;
  const resolvedPlanId: "junior" | "senior" | "master" =
    metaPlan === "senior" || metaPlan === "master" || metaPlan === "junior"
      ? metaPlan
      : planId;

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div
      className={`relative mt-auto flex flex-col pb-6 ${expanded ? "px-4" : "items-center"}`}
    >
      <div
        className={`mb-4 flex flex-col ${expanded ? "w-full gap-1" : "items-center gap-2"}`}
      >
        <button
          type="button"
          onClick={() => openSettingsHash("gift")}
          className={
            expanded
              ? "relative flex w-full flex-row items-center justify-start gap-2.5 overflow-hidden rounded-lg border border-border/50 bg-background px-2.5 py-1.5 transition-all duration-300 hover:bg-accent"
              : "flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent"
          }
          aria-label={shell.gift}
        >
          <Gift className="h-4 w-4 shrink-0 text-foreground" />
          {expanded && (
            <span className="whitespace-nowrap text-base text-muted-foreground">
              {shell.gift}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => openReferralsHash()}
          className={
            expanded
              ? "relative flex w-full flex-row items-center justify-start gap-2.5 overflow-hidden rounded-lg border border-border/50 bg-background px-2.5 py-1.5 transition-all duration-300 hover:bg-accent"
              : "flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent"
          }
          aria-label={shell.earn}
        >
          <Wallet className="h-4 w-4 shrink-0 text-foreground" />
          {expanded && (
            <span className="whitespace-nowrap text-base text-muted-foreground">
              {shell.earn}
            </span>
          )}
        </button>
      </div>

      {expanded ? (
        <UpgradeUserSection
          user={user}
          credits={displayCredits}
          planLevel={resolvedPlanId}
          menuOpen={menuOpen}
          profileAnchorRef={menuAnchorRef}
          onUpgradeClick={() => openSubscriptionUpgradeModal()}
          onUserClick={() => setMenuOpen((v) => !v)}
        />
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-1">
            <Button
              variant="prismatic"
              size="small"
              className="h-10 w-10 shrink-0 bg-muted px-0 text-xs font-semibold"
              onClick={() => openSubscriptionUpgradeModal()}
              title={shell.upgrade}
              aria-label={shell.upgrade}
            >
              ↑
            </Button>
            <span className="text-xs leading-tight text-foreground">
              {shell.upgrade}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              ref={menuAnchorRef}
              onClick={() => setMenuOpen((v) => !v)}
              className="overflow-hidden rounded-full bg-foreground/[0.04]"
              title={displayName}
              aria-label={settings.account}
            >
              <SidebarUserAvatar
                user={user}
                nickname={displayName}
                email={user?.email}
                size={40}
              />
            </button>
            <span className="text-xs leading-tight text-foreground">
              {settings.account}
            </span>
          </div>
        </div>
      )}

      {menuOpen ? (
        <UserMenuPanel
          user={user}
          nickname={displayName}
          planLevel={resolvedPlanId}
          planId={resolvedPlanId}
          anchorRef={menuAnchorRef}
          onClose={() => setMenuOpen(false)}
        />
      ) : null}
    </div>
  );
}
