import { getSupabaseAdmin } from "./supabase-admin.js";

function periodKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export async function getUsageForUser(userId: string): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");

  const period = periodKey();
  const { data, error } = await sb
    .from("laper_chat_usage")
    .select("count")
    .eq("user_id", userId)
    .eq("period", period)
    .maybeSingle();
  if (error) throw new Error(`getUsageForUser: ${error.message}`);
  return data?.count ?? 0;
}

export async function incrementUsage(userId: string): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");

  const period = periodKey();
  const current = await getUsageForUser(userId);
  const next = current + 1;

  const { error } = await sb.from("laper_chat_usage").upsert(
    { user_id: userId, period, count: next },
    { onConflict: "user_id,period" },
  );
  if (error) throw new Error(`incrementUsage: ${error.message}`);
  return next;
}
