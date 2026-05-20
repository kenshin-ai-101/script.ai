import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate, toLaperProject, type DbProject } from "../db";
import { apiFail, apiOk } from "../response";

async function publicProjects(client: SupabaseClient) {
  const { data, error } = await client
    .from("laper_projects")
    .select("*")
    .eq("visibility", "public")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbProject[];
}

async function countsForProject(
  client: SupabaseClient,
  projectId: string,
) {
  const [likes, comments] = await Promise.all([
    client
      .from("laper_community_likes")
      .select("user_id", { count: "exact", head: true })
      .eq("project_id", projectId),
    client
      .from("laper_community_comments")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId),
  ]);
  return {
    like_count: likes.count ?? 0,
    comment_count: comments.count ?? 0,
  };
}

export async function communityProjectList(
  client: SupabaseClient,
  body: { sort?: string; page?: number; page_size?: number },
) {
  let rows = await publicProjects(client);
  if (body.sort === "latest") {
    rows = [...rows].sort(
      (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
    );
  }
  const page = paginate(rows.map(toLaperProject), body.page ?? 1, body.page_size ?? 24);
  return apiOk(page);
}

export async function communityProjectDetail(
  client: SupabaseClient,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { data, error } = await client
    .from("laper_projects")
    .select("*")
    .eq("id", body.id)
    .eq("visibility", "public")
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return apiFail("Project not found", 404);
  const counts = await countsForProject(client, body.id);
  return apiOk({ ...toLaperProject(data as DbProject), ...counts });
}

export async function communityLike(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  await client.from("laper_community_likes").upsert({
    user_id: userId,
    project_id: body.id,
  });
  return apiOk({});
}

export async function communityUnlike(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  await client
    .from("laper_community_likes")
    .delete()
    .eq("user_id", userId)
    .eq("project_id", body.id);
  return apiOk({});
}

export async function communityCopy(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { data: source, error } = await client
    .from("laper_projects")
    .select("*")
    .eq("id", body.id)
    .eq("visibility", "public")
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!source) return apiFail("Project not found", 404);

  const now = new Date().toISOString();
  const { data: copy, error: insertError } = await client
    .from("laper_projects")
    .insert({
      user_id: userId,
      title: `${source.title} (copy)`,
      description: source.description,
      visibility: "private",
      last_opened_at: now,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return apiOk(toLaperProject(copy as DbProject));
}

export async function communityCommentList(
  client: SupabaseClient,
  body: { project_id?: string },
) {
  if (!body.project_id) return apiFail("Missing project_id", 400);
  const { data, error } = await client
    .from("laper_community_comments")
    .select("id, content, created_at, user_id")
    .eq("project_id", body.project_id)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const items = (data ?? []).map((row) => ({
    id: row.id as string,
    content: row.content as string,
    author: (row.user_id as string).slice(0, 8),
    created_at: row.created_at as string,
  }));
  return apiOk({ items });
}

export async function communityCommentCreate(
  client: SupabaseClient,
  userId: string,
  body: { project_id?: string; content?: string },
) {
  if (!body.project_id || !body.content?.trim()) {
    return apiFail("Missing project_id or content", 400);
  }
  const { data, error } = await client
    .from("laper_community_comments")
    .insert({
      project_id: body.project_id,
      user_id: userId,
      content: body.content.trim(),
    })
    .select("id, content, created_at, user_id")
    .single();
  if (error) throw error;
  return apiOk({
    id: data.id,
    content: data.content,
    author: (data.user_id as string).slice(0, 8),
    created_at: data.created_at,
  });
}

export async function communityCommentDelete(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client
    .from("laper_community_comments")
    .delete()
    .eq("id", body.id)
    .eq("user_id", userId);
  if (error) throw error;
  return apiOk({});
}
