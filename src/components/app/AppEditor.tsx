"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { FileText, Plus, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { signOut } from "@/lib/auth";
import { localePath } from "@/lib/paths";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AppEditor({ authOptional }: { authOptional?: boolean }) {
  const { dict, locale } = useDictionary();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-14 items-center justify-between border-b border-border px-4">
        <Link
          href={localePath(locale)}
          className="flex items-center gap-2"
        >
          <Logo size={24} className="shrink-0" />
          <span className="font-semibold">{dict.app.title}</span>
        </Link>
        <div className="flex items-center gap-3">
          {authOptional && (
            <p className="hidden text-xs text-amber-700 md:block">
              {dict.app.configureAuth}
            </p>
          )}
          {user && (
            <span className="text-sm text-muted-foreground">
              {user.email}
            </span>
          )}
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
          >
            <LogOut className="h-4 w-4" />
            {dict.app.signOut}
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-56 shrink-0 border-r border-border bg-muted/30 p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {dict.app.projects}
          </p>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm hover:bg-muted"
          >
            <Plus className="h-4 w-4" />
            {dict.app.newProject}
          </button>
          <button
            type="button"
            className="mt-2 flex w-full items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-left text-sm font-medium text-primary"
          >
            <FileText className="h-4 w-4" />
            Untitled screenplay
          </button>
        </aside>

        <main className="flex flex-1 flex-col">
          <div className="border-b border-border px-6 py-2 text-xs text-muted-foreground">
            SCREENPLAY · Courier Prime
          </div>
          <textarea
            className="flex-1 resize-none bg-[#fcfdfc] p-8 font-mono text-sm leading-relaxed outline-none"
            defaultValue={dict.app.editorPlaceholder}
            spellCheck={false}
          />
        </main>
      </div>
    </div>
  );
}
