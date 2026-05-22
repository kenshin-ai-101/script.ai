import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

import { isSupabaseConfigured } from "@laper/shared/env";

import { apiFail, apiUnauthorized } from "./response";

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
}

function supabaseAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim();
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(supabaseUrl(), supabaseAnonKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

export async function requireUser(
  request: Request,
): Promise<{ user: User; client: SupabaseClient } | Response> {
  if (!isSupabaseConfigured()) {
    return apiFail("Supabase is not configured", 503, 503);
  }

  const token = bearerToken(request);
  if (!token) {
    return apiUnauthorized();
  }

  const client = createUserClient(token);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    return apiUnauthorized();
  }

  return { user: data.user, client };
}
