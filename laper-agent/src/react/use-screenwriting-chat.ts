"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { sanitizeUiMessagesForModel } from "../chat/sanitize-ui-messages";
import { getLaperChatApiUrl } from "../config";
import {
  ChatApiError,
  createAuthenticatedChatFetch,
  createChatSession,
  formatChatApiError,
  listSessionMessages,
  uploadChatWorkspaceFiles,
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
  onToolCallFinished?: (event: {
    toolName: string;
    input: unknown;
    output: unknown;
  }) => void | Promise<void>;
  /** Bump to reload messages for the active session (switch / new chat). */
  historyKey?: number;
  quotaExceededMessage?: string;
  onUsageChanged?: () => void;
}) {
  const {
    projectId,
    sessionId,
    enabled,
    toolContext,
    onToolCallFinished,
    historyKey = 0,
    quotaExceededMessage = "Monthly chat limit reached. Upgrade your plan to continue.",
    onUsageChanged,
  } = options;
  const [bootError, setBootError] = useState<string | null>(null);
  const [booting, setBooting] = useState(false);
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>(null);

  const toolContextRef = useRef(toolContext);
  useEffect(() => {
    toolContextRef.current = toolContext;
  }, [toolContext]);

  const editScriptQueueRef = useRef<Promise<unknown>>(Promise.resolve());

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
    onFinish: () => {
      onUsageChanged?.();
    },
    async onToolCall({ toolCall }) {
      const run = () =>
        executeScreenplayToolCall(
          toolContextRef.current,
          toolCall.toolName,
          toolCall.input,
        );

      let result;
      if (toolCall.toolName === "edit_script") {
        const queuedResult = editScriptQueueRef.current.then(run, run);
        editScriptQueueRef.current = queuedResult.then(
          () => undefined,
          () => undefined,
        );
        result = await queuedResult;
      } else {
        result = await run();
      }
      const addToolOutput = addToolOutputRef.current;
      if (addToolOutput) {
        if (result.ok) {
          void addToolOutput({
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            output: toolOutputForModel(result),
          }).catch(() => {});
        } else {
          void addToolOutput({
            state: "output-error",
            tool: toolCall.toolName,
            toolCallId: toolCall.toolCallId,
            errorText: result.summary,
          }).catch(() => {});
        }
      }
      try {
        await onToolCallFinished?.({
          toolName: toolCall.toolName,
          input: toolCall.input,
          output: result,
        });
      } catch {
        // UI navigation after a tool should never break the model's next step.
      }
    },
  });

  useEffect(() => {
    addToolOutputRef.current = chat.addToolOutput;
  }, [chat.addToolOutput]);

  useEffect(() => {
    if (!enabled || !sessionId) {
      chat.setMessages([]);
      setBootError(null);
      setBooting(false);
      setLoadedSessionId(null);
      return;
    }

    let cancelled = false;
    chat.setMessages([]);
    setBooting(true);
    setBootError(null);
    setLoadedSessionId(null);

    void (async () => {
      try {
        const history = await listSessionMessages(sessionId);
        if (cancelled) return;
        chat.setMessages(
          sanitizeUiMessagesForModel(historyToUiMessages(history)),
        );
        setLoadedSessionId(sessionId);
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
        setLoadedSessionId(sessionId);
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
    async (text: string, files: File[] = []) => {
      const trimmed = text.trim();
      const hasFiles = files.length > 0;
      if (!trimmed && !hasFiles) return;
      if (!sessionId) {
        setBootError("Chat session is not ready yet. Wait a moment or start a new chat.");
        return;
      }
      setBootError(null);
      try {
        let message = trimmed;
        if (hasFiles) {
          const uploaded = await uploadChatWorkspaceFiles(sessionId, files);
          const names = uploaded.map((f) => f.name).join("、");
          const uploadLine = names
            ? `我已上传文件：${names}。请先 list_files / read_file 阅读后再回答。`
            : "我已上传附件，请先阅读 workspace 中的文件后再回答。";
          message = [message, uploadLine].filter(Boolean).join("\n\n");
        }
        await chat.sendMessage({ text: message });
      } catch (err: unknown) {
        setBootError(formatChatApiError(err, quotaExceededMessage));
      }
    },
    [chat, quotaExceededMessage, sessionId],
  );

  const ensureSession = useCallback(async () => {
    if (sessionId) return sessionId;
    const session = await createChatSession(projectId);
    return session.id;
  }, [projectId, sessionId]);

  return {
    ...chat,
    sessionId,
    historyReady: enabled && !!sessionId && loadedSessionId === sessionId,
    booting,
    bootError,
    sendUserMessage,
    getUiMessageText,
    ensureSession,
  };
}
