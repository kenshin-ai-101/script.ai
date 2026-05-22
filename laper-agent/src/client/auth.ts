import { createClient, isSupabaseConfigured } from "@laper/shared/supabase/client";

export async function getChatAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
