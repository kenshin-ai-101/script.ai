import type { SupabaseClient } from "@supabase/supabase-js";

import { paginate, toLaperProject, type DbProject } from "../db";
import { ensureProjectCreationAllowed } from "../project-quota";
import { resolveProjectId } from "../resolve-project-id";
import { apiFail, apiOk } from "../response";

type ListBody = {
  page?: number;
  page_size?: number;
  search?: string;
};

async function fetchUserProjects(
  client: SupabaseClient,
  userId: string,
  opts: { deleted?: boolean; order: "updated" | "opened" },
) {
  let q = client
    .from("laper_projects")
    .select("*")
    .eq("user_id", userId);

  if (opts.deleted) {
    q = q.not("deleted_at", "is", null);
  } else {
    q = q.is("deleted_at", null);
  }

  q = q.order(opts.order === "opened" ? "last_opened_at" : "updated_at", {
    ascending: false,
    nullsFirst: false,
  });

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as DbProject[];
}

function filterSearch(rows: DbProject[], search?: string) {
  const q = search?.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (r) =>
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q),
  );
}

export async function projectsList(
  client: SupabaseClient,
  userId: string,
  body: ListBody,
) {
  const rows = filterSearch(
    await fetchUserProjects(client, userId, { order: "updated" }),
    body.search,
  );
  return apiOk(paginate(rows.map(toLaperProject), body.page ?? 1, body.page_size ?? 50));
}

export async function projectsRecents(
  client: SupabaseClient,
  userId: string,
  body: ListBody & { limit?: number },
) {
  const rows = filterSearch(
    await fetchUserProjects(client, userId, { order: "opened" }),
    body.search,
  );
  const sorted = [...rows].sort((a, b) => {
    const ao = a.last_opened_at ? Date.parse(a.last_opened_at) : 0;
    const bo = b.last_opened_at ? Date.parse(b.last_opened_at) : 0;
    return bo - ao;
  });
  const pageSize =
    typeof body.limit === "number" && body.limit > 0
      ? body.limit
      : (body.page_size ?? 50);
  return apiOk(
    paginate(sorted.map(toLaperProject), body.page ?? 1, pageSize),
  );
}

export async function projectsDetail(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const projectId = resolveProjectId(body);
  if (!projectId) return apiFail("Missing project_id", 400);
  const { data, error } = await client
    .from("laper_projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return apiFail("Project not found", 404);
  return apiOk(toLaperProject(data as DbProject));
}

export async function projectsCreate(
  client: SupabaseClient,
  user: import("@supabase/supabase-js").User,
  body: {
    title?: string;
    description?: string;
    visibility?: string;
  },
) {
  const blocked = await ensureProjectCreationAllowed(client, user);
  if (blocked) return blocked;

  const userId = user.id;
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("laper_projects")
    .insert({
      user_id: userId,
      title: body.title?.trim() || "Untitled screenplay",
      description: body.description ?? "",
      visibility: body.visibility === "public" ? "public" : "private",
      last_opened_at: now,
    })
    .select("*")
    .single();
  if (error) throw error;
  return apiOk(toLaperProject(data as DbProject));
}

export async function projectsUpdate(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const projectId = resolveProjectId(body);
  if (!projectId) return apiFail("Missing project_id", 400);
  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (body.title !== undefined && typeof body.title === "string") {
    patch.title = body.title.trim() || "Untitled screenplay";
  }
  if (body.description !== undefined && typeof body.description === "string") {
    patch.description = body.description;
  }
  if (body.visibility !== undefined) {
    patch.visibility = body.visibility === "public" ? "public" : "private";
  }

  const { data, error } = await client
    .from("laper_projects")
    .update(patch)
    .eq("id", projectId)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw error;
  if (!data) return apiFail("Project not found", 404);
  return apiOk(toLaperProject(data as DbProject));
}

export async function projectsDelete(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const projectId = resolveProjectId(body);
  if (!projectId) return apiFail("Missing project_id", 400);
  const now = new Date().toISOString();
  const { error } = await client
    .from("laper_projects")
    .update({ deleted_at: now, updated_at: now })
    .eq("id", projectId)
    .eq("user_id", userId);
  if (error) throw error;
  return apiOk({});
}

export async function projectsRecordOpen(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const projectId = resolveProjectId(body);
  if (!projectId) return apiFail("Missing project_id", 400);
  const now = new Date().toISOString();
  const { error } = await client
    .from("laper_projects")
    .update({ last_opened_at: now, updated_at: now })
    .eq("id", projectId)
    .eq("user_id", userId)
    .is("deleted_at", null);
  if (error) throw error;
  return apiOk({});
}
