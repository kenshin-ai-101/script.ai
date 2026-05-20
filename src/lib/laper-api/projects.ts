import { laperApi } from "./client";
import type { LaperProject, PaginatedProjects } from "./types";

export type ListProjectsParams = {
  page?: number;
  page_size?: number;
  search?: string;
};

export async function listProjects(params: ListProjectsParams = {}) {
  return laperApi.post<PaginatedProjects>("projects/list", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

export async function listRecentProjects(params: ListProjectsParams = {}) {
  return laperApi.post<PaginatedProjects>("projects/recents", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

export async function getProjectDetail(id: string) {
  return laperApi.post<LaperProject>("projects/detail", { id });
}

export async function createProject(input: {
  title: string;
  description?: string;
  visibility?: string;
}) {
  return laperApi.post<LaperProject>("projects/create", input);
}

export async function updateProject(input: {
  id: string;
  title?: string;
  description?: string;
  visibility?: string;
}) {
  return laperApi.post<LaperProject>("projects/update", input);
}

export async function deleteProject(id: string) {
  return laperApi.post<unknown>("projects/delete", { id });
}

export async function recordProjectOpen(id: string) {
  return laperApi.post<unknown>("projects/record-open", { id });
}

export async function listTrash(params: ListProjectsParams = {}) {
  return laperApi.post<PaginatedProjects>("trash/list", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 50,
    search: params.search ?? "",
  });
}

export async function restoreFromTrash(id: string) {
  return laperApi.post<unknown>("trash/restore", { id });
}

export async function emptyTrash() {
  return laperApi.post<unknown>("trash/empty", {});
}
