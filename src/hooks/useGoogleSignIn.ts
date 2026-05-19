"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { signInWithGoogle } from "@/lib/auth";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { isSupabaseConfigured } from "@/lib/supabase/client";

/** Starts Google OAuth when Supabase is configured; otherwise opens the login page. */
export function useGoogleSignIn() {
  const router = useRouter();
  const { locale } = useDictionary();

  return useCallback(
    (nextPath?: string) => {
      if (!isSupabaseConfigured()) {
        router.push(localePath(locale, "login"));
        return;
      }
      void signInWithGoogle(locale, nextPath);
    },
    [router, locale],
  );
}
