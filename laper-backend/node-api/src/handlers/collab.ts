import type { SupabaseClient, User } from "@supabase/supabase-js";

import type { DbProject } from "../db";
import { apiFail, apiOk } from "../response";

type CollabAccessMode =
  | "ANYONE_CAN_VIEW"
  | "ANYONE_CAN_EDIT"
  | "INVITED_ONLY";

type CollabMemberRole = "ADMIN" | "EDITOR" | "VIEWER";

type DbProjectCollab = DbProject & {
  collab_access_mode?: CollabAccessMode | null;
  collab_viewer_can_export?: boolean | null;
};

type MemberRow = {
  user_id: string;
  role: CollabMemberRole;
};

const ACCESS_MODES = new Set<CollabAccessMode>([
  "ANYONE_CAN_VIEW",
  "ANYONE_CAN_EDIT",
  "INVITED_ONLY",
]);

const MEMBER_ROLES = new Set<CollabMemberRole>(["ADMIN", "EDITOR", "VIEWER"]);

async function loadProject(
  client: SupabaseClient,
  projectId: string,
): Promise<DbProjectCollab | null> {
  const { data, error } = await client
    .from("laper_projects")
    .select("*")
    .eq("id", projectId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return (data as DbProjectCollab | null) ?? null;
}

async function loadMemberRole(
  client: SupabaseClient,
  projectId: string,
  userId: string,
): Promise<CollabMemberRole | null> {
  const { data, error } = await client
    .from("laper_project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  const role = data?.role;
  return typeof role === "string" && MEMBER_ROLES.has(role as CollabMemberRole)
    ? (role as CollabMemberRole)
    : null;
}

function profileFromUser(user: User) {
  const meta = user.user_metadata ?? {};
  return {
    nickname:
      (typeof meta.nickname === "string" && meta.nickname) ||
      (typeof meta.full_name === "string" && meta.full_name) ||
      null,
    email: user.email ?? null,
    avatar_path:
      (typeof meta.avatar_url === "string" && meta.avatar_url) || null,
  };
}

async function buildMembersList(
  client: SupabaseClient,
  project: DbProjectCollab,
  ownerUser: User | null,
) {
  const { data, error } = await client
    .from("laper_project_members")
    .select("user_id, role")
    .eq("project_id", project.id);
  if (error) throw error;

  const ownerProfile = ownerUser ? profileFromUser(ownerUser) : null;
  const members = [
    {
      user_id: project.user_id,
      role: "ADMIN" as CollabMemberRole,
      is_owner: true,
      nickname: ownerProfile?.nickname ?? null,
      email: ownerProfile?.email ?? null,
      avatar_path: ownerProfile?.avatar_path ?? null,
    },
    ...((data ?? []) as MemberRow[])
      .filter((row) => row.user_id !== project.user_id)
      .map((row) => ({
        user_id: row.user_id,
        role: row.role,
        is_owner: false,
        nickname: null,
        email: null,
        avatar_path: null,
      })),
  ];

  return members;
}

async function assertProjectAccess(
  client: SupabaseClient,
  user: User,
  projectId: string,
) {
  const project = await loadProject(client, projectId);
  if (!project) return null;

  if (project.user_id === user.id) {
    return { project, isOwner: true, role: "ADMIN" as CollabMemberRole };
  }

  const role = await loadMemberRole(client, projectId, user.id);
  if (role) {
    return { project, isOwner: false, role };
  }

  return null;
}

async function assertProjectOwner(
  client: SupabaseClient,
  userId: string,
  projectId: string,
) {
  const project = await loadProject(client, projectId);
  if (!project || project.user_id !== userId) return null;
  return project;
}

export async function collabGetState(
  client: SupabaseClient,
  user: User,
  projectId: string,
) {
  const access = await assertProjectAccess(client, user, projectId);
  if (!access) {
    return apiFail("Forbidden", 403, 403);
  }

  let ownerUser: User | null = null;
  if (access.project.user_id === user.id) {
    ownerUser = user;
  }

  const members = await buildMembersList(client, access.project, ownerUser);

  return apiOk({
    access_mode:
      access.project.collab_access_mode ?? ("ANYONE_CAN_VIEW" as const),
    viewer_can_export: !!access.project.collab_viewer_can_export,
    members,
    my_role: access.role,
    is_owner: access.isOwner,
  });
}

export async function collabSetAccessMode(
  client: SupabaseClient,
  userId: string,
  projectId: string,
  body: Record<string, unknown>,
) {
  const project = await assertProjectOwner(client, userId, projectId);
  if (!project) return apiFail("Forbidden", 403, 403);

  const mode = body.mode;
  if (typeof mode !== "string" || !ACCESS_MODES.has(mode as CollabAccessMode)) {
    return apiFail("Invalid access mode", 400, 400);
  }

  const { error } = await client
    .from("laper_projects")
    .update({ collab_access_mode: mode })
    .eq("id", projectId);
  if (error) throw error;

  return apiOk({ ok: true });
}

export async function collabSetViewerCanExport(
  client: SupabaseClient,
  userId: string,
  projectId: string,
  body: Record<string, unknown>,
) {
  const project = await assertProjectOwner(client, userId, projectId);
  if (!project) return apiFail("Forbidden", 403, 403);

  const enabled = body.enabled;
  if (typeof enabled !== "boolean") {
    return apiFail("Invalid enabled flag", 400, 400);
  }

  const { error } = await client
    .from("laper_projects")
    .update({ collab_viewer_can_export: enabled })
    .eq("id", projectId);
  if (error) throw error;

  return apiOk({ ok: true });
}

export async function collabUpdateMemberRole(
  client: SupabaseClient,
  userId: string,
  projectId: string,
  body: Record<string, unknown>,
) {
  const project = await assertProjectOwner(client, userId, projectId);
  if (!project) return apiFail("Forbidden", 403, 403);

  const targetUserId = body.user_id;
  const role = body.role;
  if (typeof targetUserId !== "string" || !targetUserId.trim()) {
    return apiFail("Missing user_id", 400, 400);
  }
  if (typeof role !== "string" || !MEMBER_ROLES.has(role as CollabMemberRole)) {
    return apiFail("Invalid role", 400, 400);
  }
  if (targetUserId === project.user_id) {
    return apiFail("Cannot change owner role", 400, 400);
  }

  const { error } = await client
    .from("laper_project_members")
    .upsert(
      {
        project_id: projectId,
        user_id: targetUserId,
        role,
      },
      { onConflict: "project_id,user_id" },
    );
  if (error) throw error;

  return apiOk({ ok: true });
}

export async function collabRemoveMember(
  client: SupabaseClient,
  userId: string,
  projectId: string,
  body: Record<string, unknown>,
) {
  const project = await assertProjectOwner(client, userId, projectId);
  if (!project) return apiFail("Forbidden", 403, 403);

  const targetUserId = body.user_id;
  if (typeof targetUserId !== "string" || !targetUserId.trim()) {
    return apiFail("Missing user_id", 400, 400);
  }
  if (targetUserId === project.user_id) {
    return apiFail("Cannot remove owner", 400, 400);
  }

  const { error } = await client
    .from("laper_project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", targetUserId);
  if (error) throw error;

  return apiOk({ ok: true });
}

export async function collabJoinProject(
  client: SupabaseClient,
  user: User,
  projectId: string,
) {
  const project = await loadProject(client, projectId);
  if (!project) return apiFail("Not found", 404, 404);

  if (project.user_id === user.id) {
    return apiOk({ role: "ADMIN", joined: false });
  }

  const existing = await loadMemberRole(client, projectId, user.id);
  if (existing) {
    return apiOk({ role: existing, joined: false });
  }

  const mode = project.collab_access_mode ?? "ANYONE_CAN_VIEW";
  if (mode === "INVITED_ONLY") {
    return apiFail("Invite required", 403, 403);
  }

  const role: CollabMemberRole =
    mode === "ANYONE_CAN_EDIT" ? "EDITOR" : "VIEWER";

  const { error } = await client.from("laper_project_members").insert({
    project_id: projectId,
    user_id: user.id,
    role,
  });
  if (error) throw error;

  return apiOk({ role, joined: true });
}
