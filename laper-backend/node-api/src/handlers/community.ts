import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate, toLaperProject, type DbProject } from "../db";
import { apiFail, apiOk } from "../response";

function isMissingRelation(error: { code?: string; message?: string }) {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message?.includes("Could not find the table")
  );
}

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
  userId?: string,
) {
  const [likes, comments, copies, views, likedByMe] = await Promise.all([
    countRows(client, "laper_community_likes", projectId),
    countRows(client, "laper_community_comments", projectId),
    countRows(client, "laper_community_copies", projectId),
    countRows(client, "laper_community_views", projectId),
    userId
      ? client
          .from("laper_community_likes")
          .select("user_id", { count: "exact", head: true })
          .eq("project_id", projectId)
          .eq("user_id", userId)
      : Promise.resolve({ count: 0 }),
  ]);
  return {
    view_count: views,
    like_count: likes,
    copy_count: copies,
    comment_count: comments,
    liked_by_me: (likedByMe.count ?? 0) > 0,
  };
}

async function countRows(
  client: SupabaseClient,
  table: string,
  projectId: string,
) {
  const { count, error } = await client
    .from(table)
    .select("project_id", { count: "exact", head: true })
    .eq("project_id", projectId);
  if (error) {
    if (isMissingRelation(error)) return 0;
    throw error;
  }
  return count ?? 0;
}

async function insertCommunityEvent(
  client: SupabaseClient,
  table: "laper_community_views" | "laper_community_copies",
  userId: string,
  projectId: string,
) {
  const { error } = await client.from(table).insert({
    user_id: userId,
    project_id: projectId,
  });
  if (error && !isMissingRelation(error)) throw error;
}

function toCommunityProject(
  row: DbProject,
  counts: Awaited<ReturnType<typeof countsForProject>>,
) {
  const author = row.user_id.replace(/-/g, "").slice(0, 8);
  return {
    ...toLaperProject(row),
    author,
    author_initials: author.slice(0, 2).toUpperCase(),
    ...counts,
  };
}

export async function communityProjectList(
  client: SupabaseClient,
  userId: string,
  body: { sort?: string; page?: number; page_size?: number },
) {
  const rows = await publicProjects(client);
  const projects = await Promise.all(
    rows.map(async (row) =>
      toCommunityProject(row, await countsForProject(client, row.id, userId)),
    ),
  );
  if (body.sort === "latest") {
    const latest = [...projects].sort(
      (a, b) =>
        Date.parse(String(b.updated_at)) - Date.parse(String(a.updated_at)),
    );
    return apiOk(paginate(latest, body.page ?? 1, body.page_size ?? 24));
  }
  const page = paginate(
    projects.sort(
      (a, b) =>
        (b.like_count ?? 0) * 3 +
        (b.comment_count ?? 0) * 2 +
        (b.copy_count ?? 0) -
        ((a.like_count ?? 0) * 3 + (a.comment_count ?? 0) * 2 + (a.copy_count ?? 0)),
    ),
    body.page ?? 1,
    body.page_size ?? 24,
  );
  return apiOk(page);
}

export async function communityProjectDetail(
  client: SupabaseClient,
  userId: string,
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
  await insertCommunityEvent(client, "laper_community_views", userId, body.id);
  const counts = await countsForProject(client, body.id, userId);
  return apiOk(toCommunityProject(data as DbProject, counts));
}

export async function communityLike(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client.from("laper_community_likes").upsert({
    user_id: userId,
    project_id: body.id,
  });
  if (error) throw error;
  return apiOk({});
}

export async function communityUnlike(
  client: SupabaseClient,
  userId: string,
  body: { id?: string },
) {
  if (!body.id) return apiFail("Missing id", 400);
  const { error } = await client
    .from("laper_community_likes")
    .delete()
    .eq("user_id", userId)
    .eq("project_id", body.id);
  if (error) throw error;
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

  const copyTitle = source.title;
  const { data: existing, error: existingError } = await client
    .from("laper_projects")
    .select("*")
    .eq("user_id", userId)
    .eq("title", copyTitle)
    .is("deleted_at", null)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) {
    return apiOk({
      ...toLaperProject(existing as DbProject),
      copied: false,
      already_exists: true,
    });
  }

  const now = new Date().toISOString();
  const { data: copy, error: insertError } = await client
    .from("laper_projects")
    .insert({
      user_id: userId,
      title: copyTitle,
      description: source.description,
      visibility: "private",
      last_opened_at: now,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  await insertCommunityEvent(client, "laper_community_copies", userId, body.id);
  return apiOk({
    ...toLaperProject(copy as DbProject),
    copied: true,
    already_exists: false,
  });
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
