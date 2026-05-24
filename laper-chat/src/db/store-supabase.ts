import { randomUUID } from "node:crypto";

import { getSupabaseAdmin } from "./supabase-admin.js";
import type { StoredMessage, StoredSession } from "./types.js";

function client() {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Supabase admin client not configured");
  return sb;
}

function rowToSession(row: Record<string, unknown>): StoredSession {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    project_id: String(row.project_id),
    title: String(row.title),
    title_source: String(row.title_source),
    model: String(row.model),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    deleted_at: row.deleted_at ? String(row.deleted_at) : null,
  };
}

function rowToMessage(row: Record<string, unknown>): StoredMessage {
  return {
    id: String(row.id),
    session_id: String(row.session_id),
    role: row.role as StoredMessage["role"],
    content: row.content,
    created_at: String(row.created_at),
  };
}

export async function createSession(input: {
  userId: string;
  projectId: string;
  model?: string;
}): Promise<StoredSession> {
  const id = randomUUID();
  const now = new Date().toISOString();
  const row = {
    id,
    user_id: input.userId,
    project_id: input.projectId,
    title: "Screenwriting copilot",
    title_source: "auto",
    model: input.model ?? "deepseek-chat",
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  const { data, error } = await client()
    .from("laper_chat_sessions")
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(`createSession: ${error.message}`);
  return rowToSession(data as Record<string, unknown>);
}

export async function listSessions(
  userId: string,
  projectId: string,
): Promise<StoredSession[]> {
  const { data, error } = await client()
    .from("laper_chat_sessions")
    .select()
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`listSessions: ${error.message}`);
  return (data ?? []).map((r) => rowToSession(r as Record<string, unknown>));
}

export async function getSession(
  sessionId: string,
  userId: string,
): Promise<StoredSession | undefined> {
  const { data, error } = await client()
    .from("laper_chat_sessions")
    .select()
    .eq("id", sessionId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`getSession: ${error.message}`);
  if (!data) return undefined;
  return rowToSession(data as Record<string, unknown>);
}

export async function deleteSession(
  sessionId: string,
  userId: string,
): Promise<boolean> {
  const now = new Date().toISOString();
  const { data, error } = await client()
    .from("laper_chat_sessions")
    .update({ deleted_at: now, updated_at: now })
    .eq("id", sessionId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`deleteSession: ${error.message}`);
  return Boolean(data);
}

export async function renameSession(
  sessionId: string,
  userId: string,
  title: string,
): Promise<boolean> {
  const now = new Date().toISOString();
  const { data, error } = await client()
    .from("laper_chat_sessions")
    .update({ title, updated_at: now })
    .eq("id", sessionId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`renameSession: ${error.message}`);
  return Boolean(data);
}

export async function listSessionMessages(
  sessionId: string,
): Promise<StoredMessage[]> {
  const { data, error } = await client()
    .from("laper_chat_messages")
    .select()
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`listSessionMessages: ${error.message}`);
  return (data ?? []).map((r) => rowToMessage(r as Record<string, unknown>));
}

export async function countMessagesForSessions(
  sessionIds: string[],
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  if (sessionIds.length === 0) return counts;

  const { data, error } = await client()
    .from("laper_chat_messages")
    .select("session_id")
    .in("session_id", sessionIds);
  if (error) throw new Error(`countMessagesForSessions: ${error.message}`);

  for (const id of sessionIds) counts[id] = 0;
  for (const row of data ?? []) {
    const sid = String((row as { session_id: string }).session_id);
    counts[sid] = (counts[sid] ?? 0) + 1;
  }
  return counts;
}

export async function appendMessageIfNew(
  message: StoredMessage,
): Promise<void> {
  const { data: existing } = await client()
    .from("laper_chat_messages")
    .select("id")
    .eq("id", message.id)
    .maybeSingle();
  if (existing) return;

  const { error: insertError } = await client()
    .from("laper_chat_messages")
    .insert({
      id: message.id,
      session_id: message.session_id,
      role: message.role,
      content: message.content,
      created_at: message.created_at,
    });
  if (insertError) throw new Error(`appendMessageIfNew: ${insertError.message}`);

  await client()
    .from("laper_chat_sessions")
    .update({ updated_at: message.created_at })
    .eq("id", message.session_id);
}
