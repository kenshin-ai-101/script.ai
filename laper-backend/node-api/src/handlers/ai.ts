import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate } from "../db";
import { buildCharacterPortraitPrompt } from "../prompts/character-portrait";
import { apiFail, apiOk } from "../response";

const OPENAI_IMAGES_URL = "https://api.openai.com/v1/images/generations";

function scoutingStubUrl(entityId: string) {
  return `https://picsum.photos/seed/laper-loc-${entityId}/960/540`;
}

async function callImageModel(prompt: string) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for character portrait generation");
  }

  const baseURL = process.env.OPENAI_BASE_URL?.replace(/\/$/, "");
  const url = baseURL ? `${baseURL}/images/generations` : OPENAI_IMAGES_URL;
  const model = process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-1";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      size: "1024x1024",
      n: 1,
    }),
  });

  const body = (await response.json().catch(() => null)) as {
    data?: { url?: string; b64_json?: string }[];
    error?: { message?: string };
  } | null;

  if (!response.ok) {
    throw new Error(body?.error?.message ?? `Image model HTTP ${response.status}`);
  }

  const image = body?.data?.[0];
  if (image?.url) return image.url;
  if (image?.b64_json) return `data:image/png;base64,${image.b64_json}`;
  throw new Error("Image model returned no image");
}

export async function characterPortraitGenerate(
  _client: SupabaseClient,
  _userId: string,
  body: {
    project_id?: string;
    character_id?: string;
    payload?: Record<string, unknown>;
  },
) {
  if (!body.project_id || !body.character_id) {
    return apiFail("project_id and character_id required", 400);
  }
  const prompt = buildCharacterPortraitPrompt(body.payload ?? {});
  const resultUrl = await callImageModel(prompt);
  return apiOk({
    project_id: body.project_id,
    character_id: body.character_id,
    result_url: resultUrl,
    prompt,
  });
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
