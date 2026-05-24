import { isSupabaseChatStoreConfigured } from "./supabase-admin.js";
import * as fileStore from "./store-file.js";
import { useSupabaseStoreForProject } from "./store-routing.js";
import * as supabaseStore from "./store-supabase.js";

export type { StoredMessage, StoredSession } from "./types.js";

function supabaseStoreEnabled() {
  return isSupabaseChatStoreConfigured();
}

async function resolveSessionStore(sessionId: string, userId: string) {
  if (!supabaseStoreEnabled()) return "file" as const;
  const fileSession = await fileStore.getSession(sessionId, userId);
  if (fileSession) return "file" as const;
  return "supabase" as const;
}

export async function createSession(
  input: Parameters<typeof fileStore.createSession>[0],
) {
  return useSupabaseStoreForProject(input.projectId)
    ? supabaseStore.createSession(input)
    : fileStore.createSession(input);
}

export async function listSessions(userId: string, projectId: string) {
  return useSupabaseStoreForProject(projectId)
    ? supabaseStore.listSessions(userId, projectId)
    : fileStore.listSessions(userId, projectId);
}

export async function getSession(sessionId: string, userId: string) {
  if (!supabaseStoreEnabled()) {
    return fileStore.getSession(sessionId, userId);
  }
  const fileSession = await fileStore.getSession(sessionId, userId);
  if (fileSession) return fileSession;
  return supabaseStore.getSession(sessionId, userId);
}

export async function deleteSession(sessionId: string, userId: string) {
  const store = await resolveSessionStore(sessionId, userId);
  return store === "supabase"
    ? supabaseStore.deleteSession(sessionId, userId)
    : fileStore.deleteSession(sessionId, userId);
}

export async function renameSession(
  sessionId: string,
  userId: string,
  title: string,
) {
  const store = await resolveSessionStore(sessionId, userId);
  return store === "supabase"
    ? supabaseStore.renameSession(sessionId, userId, title)
    : fileStore.renameSession(sessionId, userId, title);
}

export async function listSessionMessages(sessionId: string) {
  if (!supabaseStoreEnabled()) {
    return fileStore.listSessionMessages(sessionId);
  }
  const fileSession = await fileStore.findSessionById(sessionId);
  if (fileSession) return fileStore.listSessionMessages(sessionId);
  return supabaseStore.listSessionMessages(sessionId);
}

export async function countMessagesForSessions(sessionIds: string[]) {
  if (sessionIds.length === 0) return {};

  if (!supabaseStoreEnabled()) {
    const counts: Record<string, number> = {};
    for (const id of sessionIds) {
      const messages = await fileStore.listSessionMessages(id);
      counts[id] = messages.length;
    }
    return counts;
  }

  const fileIds: string[] = [];
  const remoteIds: string[] = [];
  for (const id of sessionIds) {
    const fileSession = await fileStore.findSessionById(id);
    if (fileSession) fileIds.push(id);
    else remoteIds.push(id);
  }

  const counts: Record<string, number> = {};
  if (remoteIds.length > 0) {
    Object.assign(
      counts,
      await supabaseStore.countMessagesForSessions(remoteIds),
    );
  }
  for (const id of fileIds) {
    const messages = await fileStore.listSessionMessages(id);
    counts[id] = messages.length;
  }
  return counts;
}

export async function appendMessageIfNew(
  message: Parameters<typeof fileStore.appendMessageIfNew>[0],
) {
  if (!supabaseStoreEnabled()) {
    return fileStore.appendMessageIfNew(message);
  }
  const fileSession = await fileStore.findSessionById(message.session_id);
  if (fileSession) return fileStore.appendMessageIfNew(message);
  return supabaseStore.appendMessageIfNew(message);
}

/** Workspace files always live on local disk (dev / single-node). */
export const workspaceDir = fileStore.workspaceDir;
