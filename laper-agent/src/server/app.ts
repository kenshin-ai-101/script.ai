import { createOpenAI } from "@ai-sdk/openai";
import { stepCountIs, streamText, type UIMessage } from "ai";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { buildScreenwritingSystemPrompt } from "../prompts/screenwriting-copilot";
import { buildDeepSeekMessages } from "./deepseek-messages";
import { createScreenplayToolDefinitions } from "../tools/ai-sdk-tools";
import {
  appendDevMessage,
  createDevSession,
  getDevSession,
  listDevMessages,
  listDevSessions,
} from "./store";

function ok<T>(data: T) {
  return { code: "ok" as const, data };
}

function getOpenAIProvider() {
  const apiKey = process.env.DEEPSEEK_API_KEY ?? process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Set DEEPSEEK_API_KEY (or OPENAI_API_KEY) to run the local chat dev server.",
    );
  }
  const baseURL =
    process.env.DEEPSEEK_BASE_URL ??
    process.env.OPENAI_BASE_URL ??
    "https://api.deepseek.com";
  return createOpenAI({ apiKey, baseURL });
}

function uiMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export function createLaperAgentDevApp() {
  const app = new Hono();

  app.use(
    "*",
    cors({
      origin: (origin) => origin ?? "*",
      allowHeaders: ["Authorization", "Content-Type"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  app.get("/health", (c) =>
    c.json({ ok: true, service: "laper-agent-dev", chat: true }),
  );

  app.post("/v1/sessions", async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as {
      project_id?: string;
    };
    const projectId = body.project_id?.trim();
    if (!projectId) {
      return c.json({ code: "bad_request", message: "project_id required" }, 400);
    }
    return c.json(ok(createDevSession(projectId)));
  });

  app.get("/v1/sessions", async (c) => {
    const projectId = c.req.query("project_id")?.trim();
    if (!projectId) {
      return c.json({ code: "bad_request", message: "project_id required" }, 400);
    }
    return c.json(ok({ sessions: listDevSessions(projectId) }));
  });

  app.get("/v1/sessions/:id/messages", (c) => {
    const sessionId = c.req.param("id");
    if (!getDevSession(sessionId)) {
      return c.json({ code: "not_found", message: "session not found" }, 404);
    }
    return c.json(ok({ messages: listDevMessages(sessionId) }));
  });

  app.get("/v1/usage/me", (c) =>
    c.json(
      ok({
        period: "dev",
        total_tokens: 0,
        model: "deepseek-chat",
      }),
    ),
  );

  app.post("/v1/chat", async (c) => {
    try {
      const body = (await c.req.json()) as {
        messages?: UIMessage[];
        session_id?: string;
        project_id?: string;
      };

      const sessionId = body.session_id?.trim();
      if (!sessionId || !getDevSession(sessionId)) {
        return c.json({ code: "not_found", message: "session not found" }, 404);
      }

      const incoming = Array.isArray(body.messages) ? body.messages : [];
      const systemPrompt = buildScreenwritingSystemPrompt({
        persona: "laper-default",
      });
      const modelMessages = buildDeepSeekMessages(systemPrompt, incoming);

      const lastUser = [...incoming].reverse().find((m) => m.role === "user");
      if (lastUser) {
        const text = uiMessageText(lastUser);
        if (text.trim()) {
          appendDevMessage(sessionId, "user", text);
        }
      }

      const openai = getOpenAIProvider();
      const modelId = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

      // DeepSeek: Chat Completions only (openai.chat), not Responses API (openai()).
      const result = streamText({
        model: openai.chat(modelId),
        messages: modelMessages,
        tools: createScreenplayToolDefinitions(),
        stopWhen: stepCountIs(20),
        onFinish: async ({ text }) => {
          if (text?.trim()) {
            appendDevMessage(sessionId, "assistant", text);
          }
        },
      });

      return result.toUIMessageStreamResponse();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Chat request failed";
      console.error("[laper-agent] POST /v1/chat:", message);
      return c.json({ code: "error", message }, 500);
    }
  });

  return app;
}
