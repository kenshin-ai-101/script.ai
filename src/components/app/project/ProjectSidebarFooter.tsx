"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";

import { SidebarUserAvatar } from "@/components/app/sidebar/UpgradeUserSection";
import { UserMenuPanel } from "@/components/app/sidebar/UserMenuPanel";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type ProjectSidebarFooterProps = {
  planId?: "junior" | "senior" | "master";
};

/** Project sidebar footer — account pill + prismatic upgrade CTA. */
export function ProjectSidebarFooter({
  planId = "junior",
}: ProjectSidebarFooterProps) {
  const { dict } = useDictionary();
  const shell = dict.app.shell;
  const settings = dict.app.modals.settings.tabs;
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAnchorRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    (typeof meta?.nickname === "string" && meta.nickname) ||
    (typeof meta?.full_name === "string" && meta.full_name) ||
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
  const planLabel = shell.plans[resolvedPlanId];

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="relative mt-auto shrink-0 space-y-2 border-t border-border/50 px-1 pb-2 pt-3">
      <button
        type="button"
        ref={menuAnchorRef}
        onClick={() => setMenuOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent"
        aria-expanded={menuOpen}
        aria-label={settings.account}
      >
        <SidebarUserAvatar
          user={user}
          nickname={displayName}
          email={user?.email}
          size={32}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">
            {displayName}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {planLabel}
          </span>
        </span>
      </button>
      <Button
        variant="prismatic"
        size="small"
        className="w-full"
        onClick={() => openSubscriptionUpgradeModal()}
      >
        {shell.upgrade}
      </Button>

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
