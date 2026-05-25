"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { motion } from "framer-motion";
import { ChevronDown, Gift, LogOut, Wallet } from "lucide-react";
import { openSettingsHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession, isRemoteProjectsEnabled } from "@/lib/projects";
import { localePath } from "@/lib/paths";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth";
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
  const { dict, locale } = useDictionary();
  const shell = dict.app.shell;
  const [menuOpen, setMenuOpen] = useState(false);
  const [liveCredits, setLiveCredits] = useState<number | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState({ left: 0, bottom: 0 });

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

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.nickname as string | undefined) ||
    user?.email?.split("@")[0] ||
    shell.userFallback;
  const planLabel = shell.plans[planId];
  const initial = displayName.slice(0, 2).toUpperCase();

  useLayoutEffect(() => {
    if (!menuOpen || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setMenuPos({
      left: rect.left,
      bottom: window.innerHeight - rect.top + 8,
    });
  }, [menuOpen, expanded]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const earnHref = localePath(locale, "app/earn");

  return (
    <div
      ref={anchorRef}
      className={`mt-auto flex flex-col pb-6 ${expanded ? "px-1" : "items-center"}`}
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
        <Link
          href={earnHref}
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
        </Link>
      </div>

      {expanded ? (
        <div
          className="relative overflow-hidden rounded-2xl"
          style={{
            boxShadow:
              "0 2px 8px -1px rgba(0, 0, 0, 0.08), 0 4px 16px -2px rgba(0, 0, 0, 0.06)",
          }}
        >
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: "linear-gradient(to right, #7a8a7d, #95a198)",
            }}
          />
          <div className="relative z-10 flex flex-col gap-2 px-3 pb-2 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-primary-foreground">
                {displayCredits.toLocaleString()}
                <span className="ml-0.5 font-medium">
                  {shell.creditsUnit}
                </span>
              </span>
              <Button
                variant="prismatic"
                size="small"
                className="shrink-0 text-xs"
                onClick={() => openSubscriptionUpgradeModal()}
              >
                {shell.upgrade}
              </Button>
            </div>
            <p className="text-xs leading-tight text-primary-foreground/80">
              {shell.creditsInviteHint}
            </p>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex w-full items-center gap-2 rounded-full bg-white/95 px-2.5 py-2 text-left shadow-sm ring-1 ring-black/5 transition hover:bg-white"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3d8f62] text-xs font-semibold text-white">
                {initial}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {displayName}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {planLabel}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <Button
            variant="prismatic"
            size="small"
            className="h-10 w-10 shrink-0 px-0 text-xs font-semibold"
            onClick={() => openSubscriptionUpgradeModal()}
            title={shell.upgrade}
            aria-label={shell.upgrade}
          >
            ↑
          </Button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/[0.04] text-xs font-semibold text-primary"
            title={displayName}
          >
            {initial}
          </button>
        </div>
      )}

      {menuOpen && (
        <UserMenu
          menuPos={menuPos}
          onClose={() => setMenuOpen(false)}
          displayName={displayName}
          planLabel={planLabel}
          signOutLabel={dict.app.signOut}
        />
      )}
    </div>
  );
}

function UserMenu({
  menuPos,
  onClose,
  displayName,
  planLabel,
  signOutLabel,
}: {
  menuPos: { left: number; bottom: number };
  onClose: () => void;
  displayName: string;
  planLabel: string;
  signOutLabel: string;
}) {
  return (
    <>
      <div className="fixed inset-0 z-[60]" onClick={onClose} aria-hidden />
      <div
        className="fixed z-[70] min-w-[200px] rounded-xl border border-border bg-card p-2 shadow-lg"
        style={{ left: menuPos.left, bottom: menuPos.bottom }}
      >
        <p className="px-2 py-1 text-sm font-medium text-foreground">
          {displayName}
        </p>
        <p className="px-2 pb-2 text-xs text-muted-foreground">{planLabel}</p>
        <button
          type="button"
          onClick={() => {
            onClose();
            void signOut();
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          {signOutLabel}
        </button>
      </div>
    </>
  );
}
