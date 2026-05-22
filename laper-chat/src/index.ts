/**
 * Laper-Chat stub — replace with Bun + Mastra + @ai-sdk when ready.
 */
import { Hono } from "hono";

const app = new Hono();

app.get("/health", (c) =>
  c.json({ ok: true, service: "laper-chat" }),
);

app.get("/", (c) =>
  c.json({
    message: "Laper-Chat stub — wire Mastra workflows + ai-sdk here.",
  }),
);

const port = Number(process.env.PORT ?? 8091);

console.log(`laper-chat listening on http://127.0.0.1:${port}`);

export default {
  port,
  fetch: app.fetch,
};
