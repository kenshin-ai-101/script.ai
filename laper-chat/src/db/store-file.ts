import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

import type { StoredMessage, StoredSession } from "./types.js";

type SessionsFile = { sessions: StoredSession[] };

const here = dirname(fileURLToPath(import.meta.url));
const dataRoot = resolve(here, "../../../dev-data/laper-chat");

function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}

function sessionsPath() {
  ensureDir(dataRoot);
  return resolve(dataRoot, "sessions.json");
}

function messagesPath(sessionId: string) {
  const dir = resolve(dataRoot, "messages");
  ensureDir(dir);
  return resolve(dir, `${sessionId}.json`);
}

function readSessionsFile(): SessionsFile {
  const path = sessionsPath();
  if (!existsSync(path)) return { sessions: [] };
  try {
    return JSON.parse(readFileSync(path, "utf8")) as SessionsFile;
  } catch {
    return { sessions: [] };
  }
}

function writeSessionsFile(data: SessionsFile) {
  writeFileSync(sessionsPath(), JSON.stringify(data, null, 2), "utf8");
}

function readMessages(sessionId: string): StoredMessage[] {
  const path = messagesPath(sessionId);
  if (!existsSync(path)) return [];
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as {
      messages?: StoredMessage[];
    };
    return parsed.messages ?? [];
  } catch {
    return [];
  }
}

function writeMessages(sessionId: string, messages: StoredMessage[]) {
  writeFileSync(
    messagesPath(sessionId),
    JSON.stringify({ messages }, null, 2),
    "utf8",
  );
}

export async function createSession(input: {
  userId: string;
  projectId: string;
  model?: string;
}): Promise<StoredSession> {
  const now = new Date().toISOString();
  const session: StoredSession = {
    id: randomUUID(),
    user_id: input.userId,
    project_id: input.projectId,
    title: "Screenwriting copilot",
    title_source: "auto",
    model: input.model ?? "deepseek-chat",
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  const file = readSessionsFile();
  file.sessions.unshift(session);
  writeSessionsFile(file);
  return session;
}

export async function listSessions(
  userId: string,
  projectId: string,
): Promise<StoredSession[]> {
  return readSessionsFile().sessions.filter(
    (s) =>
      s.user_id === userId &&
      s.project_id === projectId &&
      s.deleted_at === null,
  );
}

export async function getSession(
  sessionId: string,
  userId: string,
): Promise<StoredSession | undefined> {
  return readSessionsFile().sessions.find(
    (s) => s.id === sessionId && s.user_id === userId && s.deleted_at === null,
  );
}

export async function findSessionById(
  sessionId: string,
): Promise<StoredSession | undefined> {
  return readSessionsFile().sessions.find(
    (s) => s.id === sessionId && s.deleted_at === null,
  );
}

export async function deleteSession(
  sessionId: string,
  userId: string,
): Promise<boolean> {
  const file = readSessionsFile();
  const session = file.sessions.find(
    (s) => s.id === sessionId && s.user_id === userId,
  );
  if (!session) return false;
  session.deleted_at = new Date().toISOString();
  session.updated_at = session.deleted_at;
  writeSessionsFile(file);
  return true;
}

export async function renameSession(
  sessionId: string,
  userId: string,
  title: string,
): Promise<boolean> {
  const file = readSessionsFile();
  const session = file.sessions.find(
    (s) => s.id === sessionId && s.user_id === userId,
  );
  if (!session || session.deleted_at) return false;
  session.title = title;
  session.updated_at = new Date().toISOString();
  writeSessionsFile(file);
  return true;
}

export async function listSessionMessages(
  sessionId: string,
): Promise<StoredMessage[]> {
  return readMessages(sessionId);
}

export async function appendMessageIfNew(
  message: StoredMessage,
): Promise<void> {
  const list = readMessages(message.session_id);
  if (list.some((m) => m.id === message.id)) return;
  list.push(message);
  writeMessages(message.session_id, list);

  const file = readSessionsFile();
  const session = file.sessions.find((s) => s.id === message.session_id);
  if (session) {
    session.updated_at = message.created_at;
    writeSessionsFile(file);
  }
}

export function workspaceDir(
  userId: string,
  projectId: string,
  sessionId: string,
): string {
  const dir = resolve(dataRoot, "workspace", userId, projectId, sessionId);
  ensureDir(dir);
  return dir;
}
