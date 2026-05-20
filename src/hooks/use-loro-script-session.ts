"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Descendant } from "slate";

import {
  LoroProjectSession,
  releaseLoroProjectSession,
  type LoroScriptSyncStatus,
} from "@/lib/loro-sync";
import { plateToSlateValue, plainTextToPlateRoot } from "@/lib/laper-script";
import { getSupabaseSession, getUserId } from "@/lib/projects/session";

const EMPTY: Descendant[] = plateToSlateValue(plainTextToPlateRoot(""));

export function useLoroScriptSession(projectId: string) {
  const [plateValue, setPlateValue] = useState<Descendant[]>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<LoroScriptSyncStatus>("local");
  const [remoteTick, setRemoteTick] = useState(0);
  const sessionRef = useRef<LoroProjectSession | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  const pullFromSession = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    setPlateValue(session.getPlateValue());
    setSyncStatus(session.getSyncStatus());
    setRemoteTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setError(null);
      setSyncStatus("CONNECTING");
      try {
        const session = await getSupabaseSession();
        const userId = getUserId(session);
        if (!userId) throw new Error("Not signed in");

        const loroSession = await LoroProjectSession.open(userId, projectId);
        if (cancelled) {
          loroSession.release();
          return;
        }
        sessionRef.current = loroSession;
        unsubRef.current = loroSession.subscribe(() => {
          if (!cancelled) pullFromSession();
        });
        pullFromSession();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load script");
          setSyncStatus("error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubRef.current?.();
      unsubRef.current = null;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const session = sessionRef.current;
      sessionRef.current = null;
      if (session) {
        void session.flush().finally(() => session.release());
      }
    };
  }, [projectId, pullFromSession]);

  const savePlate = useCallback((nodes: Descendant[]) => {
    setPlateValue(nodes);
    const session = sessionRef.current;
    if (!session) return;

    setSyncStatus(session.getSyncStatus() === "local" ? "local" : "SYNCING");

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void (async () => {
        try {
          await session.setPlateValue(nodes);
          await session.flush();
          setSyncStatus(session.getSyncStatus());
        } catch {
          setSyncStatus("error");
        }
      })();
    }, 400);
  }, []);

  return {
    plateValue,
    loading,
    error,
    syncStatus,
    remoteTick,
    savePlate,
  };
}
