import { laperApi } from "./client";

export type DesignTask = {
  id: string;
  type?: string;
  status?: string;
  preview_url?: string | null;
  title?: string | null;
  created_at?: string | null;
};

export async function listDesignTasks(params: { page?: number; page_size?: number } = {}) {
  return laperApi.post<{ items: DesignTask[]; total: number }>("ai/design/list", {
    page: params.page ?? 1,
    page_size: params.page_size ?? 24,
  });
}

export async function retryDesignTask(id: string) {
  return laperApi.post<unknown>("ai/design/retry", { id });
}

export async function deleteDesignTask(id: string) {
  return laperApi.post<unknown>("ai/design/delete", { id });
}

export type CharacterPortraitResult = {
  project_id: string;
  character_id: string;
  result_url: string;
  prompt?: string;
};

export async function generateCharacterPortrait(body: {
  project_id: string;
  character_id: string;
  payload: {
    projectTitle?: string;
    name?: string;
    gender?: string;
    age?: string;
    occupation?: string;
    bio?: string;
    imageNote?: string;
  };
}) {
  return laperApi.post<CharacterPortraitResult>(
    "ai/character-portrait/generate",
    body,
  );
}
