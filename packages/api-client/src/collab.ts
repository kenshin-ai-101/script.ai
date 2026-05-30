import { laperApi } from "./client";

export type CollabAccessMode =
  | "ANYONE_CAN_VIEW"
  | "ANYONE_CAN_EDIT"
  | "INVITED_ONLY";

export type CollabMemberRole = "ADMIN" | "EDITOR" | "VIEWER";

export type CollabMember = {
  user_id: string;
  role: CollabMemberRole;
  is_owner: boolean;
  nickname?: string | null;
  email?: string | null;
  avatar_path?: string | null;
};

export type CollabState = {
  access_mode: CollabAccessMode;
  viewer_can_export: boolean;
  members: CollabMember[];
  my_role: CollabMemberRole;
  is_owner: boolean;
};

export const CollabAccessModes = {
  AnyoneCanView: "ANYONE_CAN_VIEW",
  AnyoneCanEdit: "ANYONE_CAN_EDIT",
  InvitedOnly: "INVITED_ONLY",
} as const satisfies Record<string, CollabAccessMode>;

export function buildCollabShareUrl(projectId: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://laper.ai";
  return `${origin}/script/${projectId}`;
}

function normalizeState(raw: CollabState | null | undefined): CollabState {
  const accessMode = raw?.access_mode ?? CollabAccessModes.AnyoneCanView;
  return {
    access_mode: accessMode,
    viewer_can_export: !!raw?.viewer_can_export,
    members: Array.isArray(raw?.members) ? raw.members : [],
    my_role: raw?.my_role ?? "VIEWER",
    is_owner: !!raw?.is_owner,
  };
}

export async function getProjectCollabState(
  projectId: string,
): Promise<CollabState> {
  const data = await laperApi.get<CollabState>(`projects/${projectId}/collab`);
  return normalizeState(data);
}

export async function setProjectCollabAccessMode(
  projectId: string,
  mode: CollabAccessMode,
): Promise<void> {
  await laperApi.post(`projects/${projectId}/collab/access-mode`, { mode });
}

export async function setProjectCollabViewerCanExport(
  projectId: string,
  enabled: boolean,
): Promise<void> {
  await laperApi.post(`projects/${projectId}/collab/viewer-export`, {
    enabled,
  });
}

export async function updateProjectCollabMemberRole(
  projectId: string,
  userId: string,
  role: CollabMemberRole,
): Promise<void> {
  await laperApi.post(`projects/${projectId}/collab/members/update`, {
    user_id: userId,
    role,
  });
}

export async function removeProjectCollabMember(
  projectId: string,
  userId: string,
): Promise<void> {
  await laperApi.post(`projects/${projectId}/collab/members/remove`, {
    user_id: userId,
  });
}

export async function joinProjectAsMember(
  projectId: string,
): Promise<unknown> {
  return laperApi.post(`projects/${projectId}/join`, {});
}
