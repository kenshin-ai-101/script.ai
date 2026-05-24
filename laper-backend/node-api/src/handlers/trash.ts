import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate, toLaperProject, type DbProject } from "../db";
import { resolveTrashItems } from "../resolve-project-id";
import { apiFail, apiOk } from "../response";

export async function trashList(
  client: SupabaseClient,
  userId: string,
  body: { page?: number; page_size?: number; search?: string },
) {
  const q = client
    .from("laper_projects")
    .select("*")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });

  const { data, error } = await q;
  if (error) throw error;
  let rows = (data ?? []) as DbProject[];
  const search = body.search?.trim().toLowerCase();
  if (search) {
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(search) ||
        r.description.toLowerCase().includes(search),
    );
  }
  return apiOk(paginate(rows.map(toLaperProject), body.page ?? 1, body.page_size ?? 50));
}

export async function trashRestore(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const items = resolveTrashItems(body);
  if (items.length === 0) return apiFail("Missing items", 400);
  const now = new Date().toISOString();
  for (const item of items) {
    if (item.type !== "project") continue;
    const { error } = await client
      .from("laper_projects")
      .update({ deleted_at: null, updated_at: now, last_opened_at: now })
      .eq("id", item.target_id)
      .eq("user_id", userId);
    if (error) throw error;
  }
  return apiOk({});
}

export async function trashEmpty(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown> = {},
) {
  const items = resolveTrashItems(body);
  if (items.length > 0) {
    const ids = items
      .filter((item) => item.type === "project")
      .map((item) => item.target_id);
    if (ids.length === 0) return apiOk({});
    const { error } = await client
      .from("laper_projects")
      .delete()
      .eq("user_id", userId)
      .in("id", ids);
    if (error) throw error;
    return apiOk({});
  }

  const { error } = await client
    .from("laper_projects")
    .delete()
    .eq("user_id", userId)
    .not("deleted_at", "is", null);
  if (error) throw error;
  return apiOk({});
}
