import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import * as ai from "./handlers/ai";
import * as collab from "./handlers/collab";
import * as community from "./handlers/community";
import * as projects from "./handlers/projects";
import * as publicHandlers from "./handlers/public";
import * as subscription from "./handlers/subscription";
import * as trash from "./handlers/trash";
import * as user from "./handlers/user";
import { apiFail } from "./response";

type Handler = (
  client: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
) => Promise<Response>;

const PROJECT_ID =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function matchProjectRoute(path: string, suffix: string): string | null {
  const re = new RegExp(`^projects/(${PROJECT_ID})${suffix}$`, "i");
  const match = path.match(re);
  return match?.[1] ?? null;
}

const routes: Record<string, Handler> = {
  "projects/list": (c, u, b) => projects.projectsList(c, u.id, b),
  "projects/recents": (c, u, b) => projects.projectsRecents(c, u.id, b),
  "projects/detail": (c, u, b) => projects.projectsDetail(c, u.id, b),
  "projects/create": (c, u, b) => projects.projectsCreate(c, u, b),
  "projects/update": (c, u, b) => projects.projectsUpdate(c, u.id, b),
  "projects/delete": (c, u, b) => projects.projectsDelete(c, u.id, b),
  "projects/record-open": (c, u, b) => projects.projectsRecordOpen(c, u.id, b),

  "subscription/status": (c, u) => subscription.subscriptionStatus(c, u),
  "subscription/list": () => subscription.subscriptionList(),

  "trash/list": (c, u, b) => trash.trashList(c, u.id, b),
  "trash/restore": (c, u, b) => trash.trashRestore(c, u.id, b),
  "trash/empty": (c, u) => trash.trashEmpty(c, u.id),

  "user/credits/balance": (c, u) => user.creditsBalance(c, u),
  "user/credits/list": (c, u, b) => user.creditsList(c, u, b),
  "user/referral/info": (c, u) => user.referralInfo(c, u),
  "user/referral/redeem": (c, u, b) => user.referralRedeem(c, u, b),
  "user/referral/list": (c, u, b) => user.referralList(c, u, b),
  "invite/records": (c, u, b) => user.inviteRecords(c, u, b),

  "community/project/list": (c, u, b) => community.communityProjectList(c, u.id, b),
  "community/project/detail": (c, u, b) =>
    community.communityProjectDetail(c, u.id, b),
  "community/like": (c, u, b) => community.communityLike(c, u.id, b),
  "community/unlike": (c, u, b) => community.communityUnlike(c, u.id, b),
  "community/copy": (c, u, b) => community.communityCopy(c, u.id, b),
  "community/comment/list": (c, _u, b) => community.communityCommentList(c, b),
  "community/comment/create": (c, u, b) =>
    community.communityCommentCreate(c, u.id, b),
  "community/comment/delete": (c, u, b) =>
    community.communityCommentDelete(c, u.id, b),

  "ai/design/list": (c, u, b) => ai.designList(c, u.id, b),
  "ai/design/retry": (c, u, b) => ai.designRetry(c, u.id, b),
  "ai/design/delete": (c, u, b) => ai.designDelete(c, u.id, b),
  "ai/character-portrait/generate": (c, u, b) =>
    ai.characterPortraitGenerate(c, u.id, b),
  "ai/gen-tasks/create": (c, u, b) => ai.genTasksCreate(c, u.id, b),
  "ai/gen-tasks/list": (c, u, b) => ai.genTasksList(c, u.id, b),
  "ai/gen-tasks/retry": (c, u, b) => ai.genTasksRetry(c, u.id, b),
  "ai/gen-tasks/delete": (c, u, b) => ai.genTasksDelete(c, u.id, b),
};

export async function dispatchLaperPublic(
  path: string,
  method: string = "GET",
): Promise<Response> {
  if (path === "public/credit-config" && method === "GET") {
    return publicHandlers.creditConfig();
  }
  return apiFail(`Unknown public endpoint: ${path}`, 404);
}

export async function dispatchLaperApi(
  path: string,
  client: SupabaseClient,
  user: User,
  body: Record<string, unknown>,
  method: string = "POST",
): Promise<Response> {
  const projectIdCollab = matchProjectRoute(path, "/collab");
  if (projectIdCollab && method === "GET") {
    try {
      return await collab.collabGetState(client, user, projectIdCollab);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const accessModeProjectId = matchProjectRoute(path, "/collab/access-mode");
  if (accessModeProjectId) {
    try {
      return await collab.collabSetAccessMode(
        client,
        user.id,
        accessModeProjectId,
        body,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const viewerExportProjectId = matchProjectRoute(path, "/collab/viewer-export");
  if (viewerExportProjectId) {
    try {
      return await collab.collabSetViewerCanExport(
        client,
        user.id,
        viewerExportProjectId,
        body,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const memberUpdateProjectId = matchProjectRoute(
    path,
    "/collab/members/update",
  );
  if (memberUpdateProjectId) {
    try {
      return await collab.collabUpdateMemberRole(
        client,
        user.id,
        memberUpdateProjectId,
        body,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const memberRemoveProjectId = matchProjectRoute(
    path,
    "/collab/members/remove",
  );
  if (memberRemoveProjectId) {
    try {
      return await collab.collabRemoveMember(
        client,
        user.id,
        memberRemoveProjectId,
        body,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const joinProjectId = matchProjectRoute(path, "/join");
  if (joinProjectId) {
    try {
      return await collab.collabJoinProject(client, user, joinProjectId);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      console.error(`[laper-api] ${path}`, err);
      return apiFail(message, 500, 500);
    }
  }

  const handler = routes[path];
  if (!handler) {
    return apiFail(`Unknown endpoint: ${path}`, 404);
  }
  try {
    return await handler(client, user, body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    console.error(`[laper-api] ${path}`, err);
    return apiFail(message, 500, 500);
  }
}

export function listLaperApiRoutes(): string[] {
  return Object.keys(routes).sort();
}
