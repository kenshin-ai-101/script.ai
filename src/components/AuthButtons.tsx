"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { signInWithGoogle, signOut } from "@/lib/auth";
import { localePath } from "@/lib/paths";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthButtons() {
  const { dict, locale } = useDictionary();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (user) {
    return (
      <>
        <Link
          href={localePath(locale, "app")}
          className="hidden items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
        >
          {dict.nav.app}
        </Link>
        <Button variant="ghost" onClick={() => signOut()}>
          {dict.app.signOut}
        </Button>
      </>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        className="hidden sm:inline-flex"
        onClick={() => signInWithGoogle(locale)}
      >
        {dict.nav.login}
      </Button>
      <Button onClick={() => signInWithGoogle(locale)}>
        {dict.nav.getStarted}
      </Button>
    </>
  );
}
