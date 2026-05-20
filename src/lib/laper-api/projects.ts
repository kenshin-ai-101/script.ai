import { laperApi } from "./client";
import type { LaperProject, PaginatedProjects } from "./types";

export type ListProjectsParams = {
  page?: number;
  page_size?: number;
  limit?: number;
  search?: string;
};

export type ProjectUpdatePatch = {
  title?: string;
  description?: string;
  visibility?: "private" | "public" | string;
};

export type TrashItem = {
  target_id: string;
  type: "project" | string;
};

export async function listProjects(params: ListProjectsParams = {}) {
  return laperApi.post<PaginatedProjects>("projects/list", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

/** Production uses `{ limit }` on recents; keep page_size for local API stub. */
export async function listRecentProjects(params: ListProjectsParams = {}) {
  if (params.limit != null) {
    return laperApi.post<PaginatedProjects>("projects/recents", {
      limit: params.limit,
    });
  }
  return laperApi.post<PaginatedProjects>("projects/recents", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

export async function getProjectDetail(projectId: string) {
  return laperApi.post<LaperProject>("projects/detail", { project_id: projectId });
}

export async function createProject(input: {
  title: string;
  description?: string;
  visibility?: string;
}) {
  return laperApi.post<LaperProject>("projects/create", input);
}

/** Matches production: POST projects/update { project_id, title?, visibility?, ... } */
export async function updateProject(
  projectId: string,
  patch: ProjectUpdatePatch,
) {
  return laperApi.post<LaperProject>("projects/update", {
    project_id: projectId,
    ...patch,
  });
}

/** Soft-delete → trash (production shape). */
export async function deleteProject(projectId: string) {
  return laperApi.post<unknown>("projects/delete", { project_id: projectId });
}

export async function recordProjectOpen(projectId: string) {
  return laperApi.post<unknown>("projects/record-open", {
    project_id: projectId,
  });
}

export async function listTrash(params: ListProjectsParams = {}) {
  return laperApi.post<PaginatedProjects>("trash/list", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

export async function restoreFromTrash(projectIds: string | string[]) {
  const ids = Array.isArray(projectIds) ? projectIds : [projectIds];
  return laperApi.post<unknown>("trash/restore", {
    items: ids.map((target_id) => ({ target_id, type: "project" as const })),
  });
}

/** Permanent delete from trash when `items` provided (production). */
export async function emptyTrash(projectIds?: string[]) {
  if (projectIds?.length) {
    return laperApi.post<unknown>("trash/empty", {
      items: projectIds.map((target_id) => ({
        target_id,
        type: "project" as const,
      })),
    });
  }
  return laperApi.post<unknown>("trash/empty", {});
}
