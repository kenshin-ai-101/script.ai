import { Hono } from "hono";
import { cors } from "hono/cors";

import type { V1Variables } from "./auth.js";
import { v1AuthMiddleware } from "./auth.js";
import { createChatApp, createUsageApp } from "./chat.js";
import { err } from "./envelope.js";
import { createSessionsApp } from "./sessions.js";
import { createWorkspaceFilesApp } from "./workspace-files.js";

export function createV1App() {
  const app = new Hono<{ Variables: V1Variables }>();

  app.onError((error, c) => {
    const message =
      error instanceof Error ? error.message : "Request failed";
    console.error(`[laper-chat] ${c.req.method} ${c.req.path}:`, message);
    const { body, status } = err("error", message, 500);
    return c.json(body, status);
  });

  app.use(
    "*",
    cors({
      origin: (origin) => origin ?? "*",
      allowHeaders: ["Authorization", "Content-Type"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  app.use("*", v1AuthMiddleware);

  app.route("/", createSessionsApp());
  app.route("/", createWorkspaceFilesApp());
  app.route("/", createChatApp());
  app.route("/", createUsageApp());

  return app;
}
