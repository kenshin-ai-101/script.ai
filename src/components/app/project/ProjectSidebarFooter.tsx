"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type ProjectSidebarFooterProps = {
  planId?: "junior" | "senior" | "master";
};

/** Production sidebar footer — account pill + upgrade CTA. */
export function ProjectSidebarFooter({
  planId = "junior",
}: ProjectSidebarFooterProps) {
  const { dict, locale } = useDictionary();
  const shell = dict.app.shell;
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.nickname as string | undefined) ||
    user?.email?.split("@")[0] ||
    shell.userFallback;
  const planLabel = shell.plans[planId];
  const initial = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="mt-auto shrink-0 space-y-2 border-t border-border/50 px-1 pb-2 pt-3">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-foreground">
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
      </button>
      <Link
        href={localePath(locale, "pricing")}
        className="flex h-9 w-full items-center justify-center rounded-lg bg-[#1a4a35] text-sm font-medium text-white transition-colors hover:brightness-110"
      >
        {shell.upgrade}
      </Link>
    </div>
  );
}
