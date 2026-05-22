import { laperApi } from "./client";
import type { LaperProject, PaginatedProjects } from "./types";

export type CommunitySort = "hot" | "latest";

export async function listCommunityProjects(params: {
  sort?: CommunitySort;
  page?: number;
  page_size?: number;
}) {
  return laperApi.post<PaginatedProjects>("community/project/list", {
    sort: params.sort ?? "hot",
    page: params.page ?? 1,
    page_size: params.page_size ?? 24,
  });
}

export async function getCommunityProjectDetail(id: string) {
  return laperApi.post<LaperProject & { like_count?: number; comment_count?: number }>(
    "community/project/detail",
    { id },
  );
}

export async function likeCommunityProject(id: string) {
  return laperApi.post<unknown>("community/like", { id });
}

export async function unlikeCommunityProject(id: string) {
  return laperApi.post<unknown>("community/unlike", { id });
}

export async function copyCommunityProject(id: string) {
  return laperApi.post<LaperProject>("community/copy", { id });
}

export type CommunityComment = {
  id: string;
  content: string;
  author?: string | null;
  created_at?: string | null;
};

export async function listCommunityComments(projectId: string) {
  return laperApi.post<{ items: CommunityComment[] }>("community/comment/list", {
    project_id: projectId,
  });
}

export async function createCommunityComment(projectId: string, content: string) {
  return laperApi.post<CommunityComment>("community/comment/create", {
    project_id: projectId,
    content,
  });
}

export async function deleteCommunityComment(id: string) {
  return laperApi.post<unknown>("community/comment/delete", { id });
}
