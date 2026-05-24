import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { MastraServer } from "@mastra/hono";

import "./env.js";
import { isSupabaseChatStoreConfigured } from "./db/supabase-admin.js";
import { mastra } from "./mastra/index.js";
import { createV1App } from "./v1/router.js";

const port = Number(
  process.env.PORT ?? process.env.LAPER_CHAT_PORT ?? 8090,
);

const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => origin ?? "*",
    allowHeaders: ["Authorization", "Content-Type"],
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  }),
);

app.get("/health", (c) => c.json({ success: true, service: "laper-chat" }));

app.route("/v1", createV1App());

const server = new MastraServer({ app, mastra });
await server.init();

console.log(`laper-chat (Mastra + /v1) http://127.0.0.1:${port}`);
console.log(
  `[laper-chat] persistence: ${isSupabaseChatStoreConfigured() ? "supabase" : "dev-data/laper-chat (files)"}`,
);
console.log(
  `Set NEXT_PUBLIC_LAPER_CHAT_URL=http://127.0.0.1:${port} in .env.local`,
);

const hasLlmKey = Boolean(
  process.env.DEEPSEEK_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim(),
);
if (!hasLlmKey) {
  console.warn(
    "[laper-chat] DEEPSEEK_API_KEY is missing — POST /v1/chat will fail.",
  );
}

const hasJwt =
  Boolean(process.env.SUPABASE_JWT_SECRET?.trim()) ||
  Boolean(process.env.JWT_SECRET?.trim());
if (!hasJwt && !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) {
  console.warn(
    "[laper-chat] Set NEXT_PUBLIC_SUPABASE_URL (JWKS) and/or SUPABASE_JWT_SECRET — otherwise JWT signature is not verified.",
  );
}

serve({ fetch: app.fetch, port });
