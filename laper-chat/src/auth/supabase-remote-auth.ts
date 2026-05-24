import { createClient } from "@supabase/supabase-js";

import type { AuthUser } from "./supabase-jwt.js";

/** Fallback when local JWKS verification is unavailable (network / offline dev). */
export async function verifySupabaseJwtRemote(
  token: string,
): Promise<AuthUser | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return {
      id: data.user.id,
      email: data.user.email ?? null,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.warn("[laper-chat] remote auth.getUser failed:", detail);
    return null;
  }
}
