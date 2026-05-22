"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getLaperChatApiUrl } from "../config";
import {
  ChatApiError,
  createAuthenticatedChatFetch,
  createChatSession,
  listSessionMessages,
} from "../client";
import {
  executeScreenplayToolCall,
  toolOutputForModel,
  type ScreenplayToolContext,
} from "../tools";

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text?: string }).text ?? "");
        }
        return "";
      })
      .join("");
  }
  return "";
}

function contentToParts(content: unknown): UIMessage["parts"] {
  if (Array.isArray(content)) {
    const parts = content as UIMessage["parts"];
    if (
      parts.length > 0 &&
      parts.every((p) => p && typeof p === "object" && "type" in p)
    ) {
      return parts;
    }
  }
  const text = messageText(content).trim();
  return text ? [{ type: "text", text }] : [];
}

export function getUiMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

function historyToUiMessages(
  history: Awaited<ReturnType<typeof listSessionMessages>>,
): UIMessage[] {
  return history
    .filter(
      (m) =>
        m.role === "user" ||
        m.role === "assistant" ||
        m.role === "system",
    )
    .map((m) => ({
      id: m.id,
      role: m.role as "user" | "assistant" | "system",
      parts: contentToParts(m.content),
    }));
}

export function useScreenwritingChat(options: {
  projectId: string;
  sessionId: string | null;
  enabled: boolean;
  toolContext: ScreenplayToolContext;
  /** Bump to reload messages for the active session (switch / new chat). */
  historyKey?: number;
}) {
  const { projectId, sessionId, enabled, toolContext, historyKey = 0 } =
    options;
  const [bootError, setBootError] = useState<string | null>(null);
  const [booting, setBooting] = useState(false);

  const toolContextRef = useRef(toolContext);
  toolContextRef.current = toolContext;

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: getLaperChatApiUrl("/v1/chat"),
        fetch: createAuthenticatedChatFetch(),
        body: {
          session_id: sessionId,
          project_id: projectId,
        },
      }),
    [projectId, sessionId],
  );

  const addToolOutputRef = useRef<
    ReturnType<typeof useChat>["addToolOutput"] | null
  >(null);

  const chat = useChat({
    id: sessionId ? `laper-session-${sessionId}` : undefined,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      const result = await executeScreenplayToolCall(
        toolContextRef.current,
        toolCall.toolName,
        toolCall.input,
      );
      addToolOutputRef.current?.({
        tool: toolCall.toolName,
        toolCallId: toolCall.toolCallId,
        output: toolOutputForModel(result),
      });
    },
  });

  addToolOutputRef.current = chat.addToolOutput;

  useEffect(() => {
    if (!enabled || !sessionId) {
      chat.setMessages([]);
      setBootError(null);
      setBooting(false);
      return;
    }

    let cancelled = false;
    setBooting(true);
    setBootError(null);

    void (async () => {
      try {
        const history = await listSessionMessages(sessionId);
        if (cancelled) return;
        chat.setMessages(historyToUiMessages(history));
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ChatApiError) {
          setBootError(err.message);
        } else {
          setBootError(
            err instanceof Error ? err.message : "Failed to load messages",
          );
        }
        chat.setMessages([]);
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on session switch
  }, [enabled, sessionId, historyKey]);

  const sendUserMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (!sessionId) {
        setBootError("Chat session is not ready yet. Wait a moment or start a new chat.");
        return;
      }
      setBootError(null);
      void chat.sendMessage({ text: trimmed }).catch((err: unknown) => {
        setBootError(
          err instanceof Error ? err.message : "Failed to send message",
        );
      });
    },
    [chat, sessionId],
  );

  const ensureSession = useCallback(async () => {
    if (sessionId) return sessionId;
    const session = await createChatSession(projectId);
    return session.id;
  }, [projectId, sessionId]);

  return {
    ...chat,
    sessionId,
    booting,
    bootError,
    sendUserMessage,
    getUiMessageText,
    ensureSession,
  };
}
