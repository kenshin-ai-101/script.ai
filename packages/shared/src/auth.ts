"use client";

import type { AuthError, Provider } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@laper/shared/supabase/client";

export type OAuthProvider = "google" | "wechat";

function requireSupabase(): void {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and add your project keys.",
    );
  }
}

function authCallbackUrl(nextPath: string) {
  const origin = window.location.origin;
  return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
}

export function defaultPostAuthPath(_locale: string) {
  return "/app/recents";
}

export async function signInWithOAuth(
  provider: OAuthProvider,
  locale: string,
  nextPath = defaultPostAuthPath(locale),
) {
  requireSupabase();
  const supabase = createClient();

  await supabase.auth.signInWithOAuth({
    // WeChat is configured as a custom OAuth provider on the production Supabase project.
    provider: provider as Provider,
    options: {
      redirectTo: authCallbackUrl(nextPath),
    },
  });
}

export async function signInWithGoogle(
  locale: string,
  nextPath?: string,
) {
  return signInWithOAuth("google", locale, nextPath);
}

export async function signInWithWeChat(
  locale: string,
  nextPath?: string,
) {
  return signInWithOAuth("wechat", locale, nextPath);
}

export async function signInWithEmail(
  email: string,
  password: string,
  locale: string,
  nextPath = defaultPostAuthPath(locale),
): Promise<{ error: AuthError | null }> {
  requireSupabase();
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (!error) {
    window.location.href = nextPath;
  }

  return { error };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  locale: string,
): Promise<{ error: AuthError | null }> {
  requireSupabase();
  const supabase = createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: authCallbackUrl(defaultPostAuthPath(locale)),
    },
  });

  return { error };
}

export async function signOut() {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();
  await supabase.auth.signOut();
  window.location.href = "/";
}
