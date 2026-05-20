"use client";

import type { Session } from "@supabase/supabase-js";
import { isLaperApiEnabled, laperApi } from "@/lib/laper-api";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export async function getSupabaseSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  return data.session;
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
