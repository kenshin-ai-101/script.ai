"use client";

import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export async function signInWithGoogle(locale: string) {
  if (!isSupabaseConfigured()) {
    alert(
      "Supabase is not configured. Copy .env.example to .env.local and add your project keys.",
    );
    return;
  }

  const supabase = createClient();
  const origin = window.location.origin;

  await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=/${locale}/app`,
    },
  });
}

export async function signOut() {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();
  await supabase.auth.signOut();
  window.location.href = "/";
}
