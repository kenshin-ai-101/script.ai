import { Hono } from "hono";

import { storedMessageId } from "../db/message-id.js";
import {
  appendMessageIfNew,
  countMessagesForSessions,
  createSession,
  deleteSession,
  getSession,
  listSessionMessages,
  listSessions,
  renameSession,
  type StoredMessage,
} from "../db/store.js";
import { ok, err } from "./envelope.js";
import type { V1Variables } from "./auth.js";

export function createSessionsApp() {
  const app = new Hono<{ Variables: V1Variables }>();

  app.post("/sessions", async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as {
      project_id?: string;
    };
    const projectId = body.project_id?.trim();
    if (!projectId) {
      const { body: e, status } = err("bad_request", "project_id required", 400);
      return c.json(e, status);
    }
    const userId = c.get("userId");
    const session = await createSession({ userId, projectId });
    return c.json(ok(session));
  });

  app.get("/sessions", async (c) => {
    const projectId = c.req.query("project_id")?.trim();
    if (!projectId) {
      const { body: e, status } = err("bad_request", "project_id required", 400);
      return c.json(e, status);
    }
    const userId = c.get("userId");
    const sessions = await listSessions(userId, projectId);
    const counts = await countMessagesForSessions(sessions.map((s) => s.id));
    const payload = sessions.map((s) => ({
      id: s.id,
      title: s.title,
      model: s.model,
      updated_at: s.updated_at,
      msg_count: counts[s.id] ?? 0,
    }));
    return c.json(ok({ sessions: payload }));
  });

  app.patch("/sessions/:id", async (c) => {
    const sessionId = c.req.param("id");
    const body = (await c.req.json().catch(() => ({}))) as { title?: string };
    const title = body.title?.trim().slice(0, 64);
    if (!title) {
      const { body: e, status } = err("bad_request", "title required", 400);
      return c.json(e, status);
    }
    const okRenamed = await renameSession(sessionId, c.get("userId"), title);
    if (!okRenamed) {
      const { body: e, status } = err("not_found", "session not found", 404);
      return c.json(e, status);
    }
    return c.json(ok({}));
  });

  app.delete("/sessions/:id", async (c) => {
    const sessionId = c.req.param("id");
    const deleted = await deleteSession(sessionId, c.get("userId"));
    if (!deleted) {
      const { body: e, status } = err("not_found", "session not found", 404);
      return c.json(e, status);
    }
    return c.json(ok({}));
  });

  app.get("/sessions/:id/messages", async (c) => {
    const sessionId = c.req.param("id");
    const session = await getSession(sessionId, c.get("userId"));
    if (!session) {
      const { body: e, status } = err("not_found", "session not found", 404);
      return c.json(e, status);
    }
    const messages = await listSessionMessages(sessionId);
    return c.json(ok({ messages }));
  });

  return app;
}

export async function persistIncomingUserMessages(
  sessionId: string,
  messages: { id?: string; role?: string; parts?: unknown[] }[],
) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser?.id) return;
  const parts = Array.isArray(lastUser.parts) ? lastUser.parts : [];
  const row: StoredMessage = {
    id: storedMessageId(lastUser.id),
    session_id: sessionId,
    role: "user",
    content: parts,
    created_at: new Date().toISOString(),
  };
  await appendMessageIfNew(row);
}
