"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { signInWithGoogle } from "@/lib/auth";
import { localePath } from "@/lib/paths";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthButtons() {
  const { dict, locale } = useDictionary();
  const router = useRouter();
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
      <Button
        variant="prismatic"
        className="!h-9 !px-4 !text-sm xl:!h-10 xl:!px-5"
        onClick={() => router.push(localePath(locale, "app"))}
      >
        {dict.nav.open}
      </Button>
    );
  }

  return (
    <Button
      variant="prismatic"
      className="!h-9 !px-4 !text-sm xl:!h-10 xl:!px-5"
      onClick={() => signInWithGoogle(locale)}
    >
      {dict.nav.open}
    </Button>
  );
}
