import { randomUUID } from "node:crypto";

import type { ChatMessage, ChatSession, ChatSessionSummary } from "../types";

const sessions = new Map<string, ChatSession>();
const messages = new Map<string, ChatMessage[]>();

export function createDevSession(projectId: string, userId = "dev-user"): ChatSession {
  const now = new Date().toISOString();
  const session: ChatSession = {
    id: randomUUID(),
    user_id: userId,
    project_id: projectId,
    title: "Screenwriting copilot",
    title_source: "dev",
    model: "deepseek-chat",
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  sessions.set(session.id, session);
  messages.set(session.id, []);
  return session;
}

export function listDevSessions(projectId: string): ChatSessionSummary[] {
  return [...sessions.values()]
    .filter((s) => s.project_id === projectId && !s.deleted_at)
    .map((s) => ({
      id: s.id,
      title: s.title,
      model: s.model,
      updated_at: s.updated_at,
      msg_count: messages.get(s.id)?.length ?? 0,
    }));
}

export function getDevSession(sessionId: string): ChatSession | undefined {
  return sessions.get(sessionId);
}

export function listDevMessages(sessionId: string): ChatMessage[] {
  return messages.get(sessionId) ?? [];
}

export function appendDevMessage(
  sessionId: string,
  role: ChatMessage["role"],
  content: unknown,
): ChatMessage {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("session not found");
  const row: ChatMessage = {
    id: randomUUID(),
    session_id: sessionId,
    role,
    content,
    created_at: new Date().toISOString(),
  };
  const list = messages.get(sessionId) ?? [];
  list.push(row);
  messages.set(sessionId, list);
  session.updated_at = row.created_at ?? session.updated_at;
  sessions.set(sessionId, session);
  return row;
}
