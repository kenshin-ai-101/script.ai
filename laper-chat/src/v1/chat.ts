import { createOpenAI } from "@ai-sdk/openai";
import { randomUUID } from "node:crypto";
import { stepCountIs, streamText, type UIMessage } from "ai";
import { Hono } from "hono";

import {
  contentHasModelText,
  stripToolCallsFromContent,
} from "@laper/agent/chat/sanitize-ui-messages";
import { buildDeepSeekMessages } from "@laper/agent/server/deepseek-messages";

import { chargeChatCredits } from "../db/credits.js";
import { appendMessageIfNew, getSession, type StoredMessage } from "../db/store.js";
import { incrementUsage, getUsageForUser } from "../db/usage.js";
import { loadScriptAgentInstructions } from "../mastra/agents/load-script-agent-instructions.js";
import { createChatToolDefinitions } from "../tools/chat-tools.js";
import { checkQuotaAllowed } from "../tools/get-chat-quota.js";
import { chatLimitForTier, resolveUserTier } from "../db/user-tier.js";
import type { V1Variables } from "./auth.js";
import { err, ok } from "./envelope.js";
import { persistIncomingUserMessages } from "./sessions.js";

function getOpenAIProvider() {
  const apiKey =
    process.env.DEEPSEEK_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Set DEEPSEEK_API_KEY (or OPENAI_API_KEY) in the repo root .env.local",
    );
  }
  const baseURL =
    process.env.DEEPSEEK_BASE_URL ??
    process.env.OPENAI_BASE_URL ??
    "https://api.deepseek.com";
  return createOpenAI({ apiKey, baseURL });
}

export function createChatApp() {
  const app = new Hono<{ Variables: V1Variables }>();

  app.post("/chat", async (c) => {
    try {
      const body = (await c.req.json()) as {
        messages?: UIMessage[];
        session_id?: string;
        project_id?: string;
      };

      const sessionId = body.session_id?.trim();
      const projectId = body.project_id?.trim();
      if (!sessionId || !projectId) {
        const { body: e, status } = err(
          "bad_request",
          "session_id and project_id required",
          400,
        );
        return c.json(e, status);
      }

      const userId = c.get("userId");
      const session = await getSession(sessionId, userId);
      if (!session) {
        const { body: e, status } = err("not_found", "session not found", 404);
        return c.json(e, status);
      }
      if (session.project_id !== projectId) {
        const { body: e, status } = err("bad_request", "project_id mismatch", 400);
        return c.json(e, status);
      }

      const quota = await checkQuotaAllowed(userId);
      if (!quota.allowed) {
        if (quota.insufficientCredits) {
          const { body: e, status } = err(
            "insufficient_credits",
            `Insufficient credits (${quota.balance}/${quota.chatCost} required for AI chat)`,
            402,
          );
          return c.json(e, status);
        }
        const { body: e, status } = err(
          "quota_exceeded",
          `Monthly chat limit reached (${quota.count}/${quota.limit}, tier ${quota.tier})`,
          429,
        );
        return c.json(e, status);
      }

      const incoming = Array.isArray(body.messages) ? body.messages : [];
      await persistIncomingUserMessages(sessionId, incoming);

      const charged = await chargeChatCredits(userId, quota.chatCost);
      if (!charged.ok) {
        const { body: e, status } = err(
          "insufficient_credits",
          `Insufficient credits (${charged.balance}/${charged.cost} required for AI chat)`,
          402,
        );
        return c.json(e, status);
      }

      await incrementUsage(userId);

      const systemPrompt = loadScriptAgentInstructions();
      const modelMessages = buildDeepSeekMessages(systemPrompt, incoming);

      const openai = getOpenAIProvider();
      const modelId = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";
      const tools = createChatToolDefinitions({
        userId,
        projectId,
        sessionId,
      });

      const maxAgentSteps = Math.min(
        200,
        Math.max(20, Number(process.env.CHAT_MAX_AGENT_STEPS ?? "100") || 100),
      );

      const result = streamText({
        model: openai.chat(modelId),
        messages: modelMessages,
        tools,
        stopWhen: stepCountIs(maxAgentSteps),
        onFinish: async ({ text, response }) => {
          const assistant = response.messages.find((m) => m.role === "assistant");
          const raw =
            assistant && typeof assistant.content !== "string"
              ? assistant.content
              : text?.trim()
                ? [{ type: "text", text }]
                : [];
          const content = stripToolCallsFromContent(raw);

          if (!contentHasModelText(content)) {
            return;
          }

          const row: StoredMessage = {
            id: randomUUID(),
            session_id: sessionId,
            role: "assistant",
            content,
            created_at: new Date().toISOString(),
          };
          await appendMessageIfNew(row);
        },
      });

      return result.toUIMessageStreamResponse();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Chat request failed";
      console.error("[laper-chat] POST /v1/chat:", message);
      const { body: errBody, status } = err("error", message, 500);
      return c.json(errBody, status);
    }
  });

  return app;
}

export function createUsageApp() {
  const app = new Hono<{ Variables: V1Variables }>();

  app.get("/usage/me", async (c) => {
    const userId = c.get("userId");
    const tier = await resolveUserTier(userId);
    const count = await getUsageForUser(userId);
    const limit = chatLimitForTier(tier);
    const remaining = Math.max(0, limit - count);
    return c.json(
      ok({
        period: "month",
        tier,
        count,
        limit,
        remaining,
        allowed: remaining > 0,
        model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
      }),
    );
  });

  return app;
}
