import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate } from "../db";
import { apiFail, apiOk } from "../response";

export async function designList(
  client: SupabaseClient,
  userId: string,
  body: { page?: number; page_size?: number },
) {
  const { data, error } = await client
    .from("laper_design_tasks")
    .select("id, type, status, preview_url, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const items = data ?? [];
  return apiOk(paginate(items, body.page ?? 1, body.page_size ?? 24));
}

export async function designRetry(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client
    .from("laper_design_tasks")
    .update({ status: "pending" })
    .eq("id", body.id)
    .eq("user_id", userId);
  if (error) throw error;
  return apiOk({});
}

export async function designDelete(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client
    .from("laper_design_tasks")
    .delete()
    .eq("id", body.id)
    .eq("user_id", userId);
  if (error) throw error;
  return apiOk({});
}
