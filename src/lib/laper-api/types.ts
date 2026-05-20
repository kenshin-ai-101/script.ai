/** Project metadata from remote Laper API (`/api/v1/projects/*`). Not used in local-only mode. */
export type LaperProject = {
  id: string;
  title: string;
  description?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  deleted_at?: string | null;
  last_opened_at?: string | null;
  visibility?: "private" | "public" | string;
  cover_url?: string | null;
  author?: string | null;
  [key: string]: unknown;
};

export type PaginatedProjects = {
  items: LaperProject[];
  total: number;
  page: number;
  page_size: number;
};

export type ApiEnvelope<T> = {
  code: number;
  message?: string;
  data: T;
};
