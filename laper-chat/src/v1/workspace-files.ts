import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Hono } from "hono";

import { getSession, workspaceDir } from "../db/store.js";
import type { V1Variables } from "./auth.js";
import { err, ok } from "./envelope.js";

const MAX_FILE_BYTES = 2_000_000;
const MAX_FILES_PER_REQUEST = 8;

function safeFilename(name: string): string {
  const trimmed = name.trim().replace(/[/\\]/g, "_");
  const base = trimmed.replace(/[^\w.\- ()[\]（）]/g, "_").slice(0, 180);
  return base || "upload";
}

function uniquePath(dir: string, filename: string): string {
  const abs = join(dir, filename);
  if (!existsSync(abs)) return abs;
  const dot = filename.lastIndexOf(".");
  const stem = dot > 0 ? filename.slice(0, dot) : filename;
  const ext = dot > 0 ? filename.slice(dot) : "";
  return uniquePath(dir, `${stem}-${Date.now()}${ext}`);
}

export function createWorkspaceFilesApp() {
  const app = new Hono<{ Variables: V1Variables }>();

  app.post("/sessions/:id/files", async (c) => {
    const sessionId = c.req.param("id");
    const userId = c.get("userId");
    const session = await getSession(sessionId, userId);
    if (!session) {
      const { body: e, status } = err("not_found", "session not found", 404);
      return c.json(e, status);
    }

    const form = await c.req.formData().catch(() => null);
    if (!form) {
      const { body: e, status } = err("bad_request", "multipart form required", 400);
      return c.json(e, status);
    }

    const entries = [...form.entries()].filter(
      ([, value]) => value instanceof File && value.size > 0,
    ) as [string, File][];

    if (entries.length === 0) {
      const { body: e, status } = err("bad_request", "no files in form", 400);
      return c.json(e, status);
    }
    if (entries.length > MAX_FILES_PER_REQUEST) {
      const { body: e, status } = err(
        "bad_request",
        `at most ${MAX_FILES_PER_REQUEST} files per upload`,
        400,
      );
      return c.json(e, status);
    }

    const root = workspaceDir(userId, session.project_id, sessionId);
    mkdirSync(root, { recursive: true });

    const saved: { name: string; path: string; size: number }[] = [];

    for (const [, file] of entries) {
      if (file.size > MAX_FILE_BYTES) {
        const { body: e, status } = err(
          "bad_request",
          `file too large (max ${MAX_FILE_BYTES} bytes): ${file.name}`,
          400,
        );
        return c.json(e, status);
      }
      const filename = safeFilename(file.name);
      const abs = uniquePath(root, filename);
      const rel = abs.slice(root.length + 1);
      const buf = Buffer.from(await file.arrayBuffer());
      writeFileSync(abs, buf);
      saved.push({ name: file.name, path: rel, size: file.size });
    }

    return c.json(ok({ files: saved }));
  });

  return app;
}
