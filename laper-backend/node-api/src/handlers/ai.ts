import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate } from "../db";
import { apiFail, apiOk } from "../response";

function scoutingStubUrl(entityId: string) {
  return `https://picsum.photos/seed/laper-loc-${entityId}/960/540`;
}

function scheduleGenTaskCompletion(
  client: SupabaseClient,
  taskId: string,
  entityId: string,
) {
  setTimeout(() => {
    void client
      .from("laper_gen_tasks")
      .update({
        status: "succeeded",
        result_url: scoutingStubUrl(entityId),
      })
      .eq("id", taskId);
  }, 2000);
}

export async function genTasksCreate(
  client: SupabaseClient,
  userId: string,
  body: {
    task_type?: string;
    project_id?: string;
    entity_type?: string;
    entity_id?: string;
    payload?: Record<string, unknown>;
  },
) {
  if (!body.task_type || !body.project_id || !body.entity_type || !body.entity_id) {
    return apiFail("Missing task fields", 400);
  }

  const { data, error } = await client
    .from("laper_gen_tasks")
    .insert({
      user_id: userId,
      task_type: body.task_type,
      project_id: body.project_id,
      entity_type: body.entity_type,
      entity_id: body.entity_id,
      payload: body.payload ?? {},
      status: "processing",
    })
    .select(
      "id, task_type, project_id, entity_type, entity_id, status, result_url, payload, created_at",
    )
    .single();
  if (error) throw error;

  scheduleGenTaskCompletion(client, data.id, body.entity_id);
  return apiOk(data);
}

export async function genTasksList(
  client: SupabaseClient,
  userId: string,
  body: {
    project_id?: string;
    entity_id?: string;
    active_only?: boolean;
  },
) {
  let query = client
    .from("laper_gen_tasks")
    .select(
      "id, task_type, project_id, entity_type, entity_id, status, result_url, payload, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (body.project_id) {
    query = query.eq("project_id", body.project_id);
  }
  if (body.entity_id) {
    query = query.eq("entity_id", body.entity_id);
  }
  if (body.active_only) {
    query = query.in("status", ["pending", "processing"]);
  }

  const { data, error } = await query.limit(20);
  if (error) throw error;
  return apiOk({ items: data ?? [] });
}

export async function genTasksRetry(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { data: row, error: fetchError } = await client
    .from("laper_gen_tasks")
    .select("id, entity_id")
    .eq("id", body.id)
    .eq("user_id", userId)
    .maybeSingle();
  if (fetchError) throw fetchError;
  if (!row) return apiFail("Task not found", 404);

  const { error } = await client
    .from("laper_gen_tasks")
    .update({ status: "processing", result_url: null })
    .eq("id", body.id)
    .eq("user_id", userId);
  if (error) throw error;

  scheduleGenTaskCompletion(client, row.id, row.entity_id);
  return apiOk({});
}

export async function genTasksDelete(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client
    .from("laper_gen_tasks")
    .delete()
    .eq("id", body.id)
    .eq("user_id", userId);
  if (error) throw error;
  return apiOk({});
}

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
