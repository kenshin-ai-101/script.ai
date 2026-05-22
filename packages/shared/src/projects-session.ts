"use client";

import type { Session } from "@supabase/supabase-js";
import { isLaperApiEnabled, laperApi } from "@laper/api-client";
import { createClient, isSupabaseConfigured } from "@laper/shared/supabase/client";

const LOCAL_SCRIPT_USER_KEY = "laper_local_script_user_id";

export function getLocalScriptUserId(): string {
  if (typeof window === "undefined") return "local_anonymous";
  try {
    let id = localStorage.getItem(LOCAL_SCRIPT_USER_KEY);
    if (!id) {
      id = `local_${crypto.randomUUID()}`;
      localStorage.setItem(LOCAL_SCRIPT_USER_KEY, id);
    }
    return id;
  } catch {
    return "local_anonymous";
  }
}

export async function getSupabaseSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** JWT for lorosync — waits for client session hydration (same as resolveScriptUserId). */
export async function getSupabaseAccessToken(
  maxWaitMs = 4000,
): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = createClient();
  const deadline = Date.now() + maxWaitMs;

  while (Date.now() < deadline) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) return token;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Script/Loro storage user id — waits briefly for client session hydration. */
export async function resolveScriptUserId(maxWaitMs = 4000): Promise<string> {
  if (!isSupabaseConfigured()) {
    return getLocalScriptUserId();
  }

  const supabase = createClient();
  const deadline = Date.now() + maxWaitMs;

  while (Date.now() < deadline) {
    const { data } = await supabase.auth.getSession();
    const userId = getUserId(data.session);
    if (userId) return userId;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  const { data } = await supabase.auth.getSession();
  const userId = getUserId(data.session);
  if (userId) return userId;

  throw new Error("Not signed in");
}

export async function bindLaperApiSession(): Promise<Session | null> {
  const session = await getSupabaseSession();
  if (isLaperApiEnabled()) {
    laperApi.setSession(session);
  } else {
    laperApi.setSession(null);
  }
  return session;
}

export function getUserId(session: Session | null): string | null {
  return session?.user?.id ?? null;
}
