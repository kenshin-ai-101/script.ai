export type StoredSession = {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  title_source: string;
  model: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type StoredMessage = {
  id: string;
  session_id: string;
  role: "system" | "user" | "assistant" | "tool";
  content: unknown;
  created_at: string;
};
