"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ChatApiError,
  createChatSession,
  deleteChatSession,
  listChatSessions,
  renameChatSession,
} from "../client";
import type { ChatSessionSummary } from "../types";

export function useChatSessions(projectId: string, enabled: boolean) {
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSessions = useCallback(async () => {
    if (!projectId) return [];
    setLoading(true);
    setError(null);
    try {
      const list = await listChatSessions(projectId);
      setSessions(list);
      return list;
    } catch (err) {
      const message =
        err instanceof ChatApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to load sessions";
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (!enabled || !projectId) {
      setSessions([]);
      setCurrentSessionId(null);
      setError(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      const list = await refreshSessions();
      if (cancelled) return;

      if (list.length === 0) {
        try {
          const created = await createChatSession(projectId);
          if (cancelled) return;
          setSessions([toSummary(created)]);
          setCurrentSessionId(created.id);
        } catch (err) {
          if (cancelled) return;
          setError(
            err instanceof ChatApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to create session",
          );
        }
        return;
      }

      setCurrentSessionId((prev) =>
        prev && list.some((s) => s.id === prev) ? prev : list[0].id,
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, projectId, refreshSessions]);

  const createSession = useCallback(async () => {
    const session = await createChatSession(projectId);
    const summary = toSummary(session);
    setSessions((prev) => [summary, ...prev]);
    setCurrentSessionId(session.id);
    return session.id;
  }, [projectId]);

  const switchSession = useCallback((sessionId: string) => {
    setCurrentSessionId(sessionId);
  }, []);

  const removeSession = useCallback(
    async (sessionId: string) => {
      await deleteChatSession(sessionId);
      const list = await refreshSessions();
      if (currentSessionId === sessionId) {
        setCurrentSessionId(list[0]?.id ?? null);
        if (list.length === 0) {
          const id = await createSession();
          return id;
        }
      }
    },
    [createSession, currentSessionId, refreshSessions],
  );

  const renameSession = useCallback(
    async (sessionId: string, title: string) => {
      await renameChatSession(sessionId, title);
      const trimmed = title.trim().slice(0, 64);
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, title: trimmed } : s)),
      );
    },
    [],
  );

  const currentSession = sessions.find((s) => s.id === currentSessionId) ?? null;

  return {
    sessions,
    currentSessionId,
    currentSession,
    loading,
    error,
    refreshSessions,
    createSession,
    switchSession,
    removeSession,
    renameSession,
  };
}

function toSummary(session: {
  id: string;
  title: string;
  model: string;
  updated_at: string;
}): ChatSessionSummary {
  return {
    id: session.id,
    title: session.title,
    model: session.model,
    updated_at: session.updated_at,
    msg_count: 0,
  };
}
