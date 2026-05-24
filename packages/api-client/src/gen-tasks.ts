import { laperApi } from "./client";

export type GenTaskStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed";

export type GenTask = {
  id: string;
  task_type?: string;
  project_id?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  status?: GenTaskStatus;
  result_url?: string | null;
  payload?: Record<string, unknown> | null;
  created_at?: string | null;
};

export async function createGenTask(body: {
  task_type: string;
  project_id: string;
  entity_type: string;
  entity_id: string;
  payload?: Record<string, unknown>;
}) {
  return laperApi.post<GenTask>("ai/gen-tasks/create", body);
}

export async function listGenTasks(params: {
  project_id?: string;
  entity_id?: string;
  active_only?: boolean;
}) {
  return laperApi.post<{ items: GenTask[] }>("ai/gen-tasks/list", params);
}

export async function retryGenTask(id: string) {
  return laperApi.post<unknown>("ai/gen-tasks/retry", { id });
}

export async function deleteGenTask(id: string) {
  return laperApi.post<unknown>("ai/gen-tasks/delete", { id });
}
