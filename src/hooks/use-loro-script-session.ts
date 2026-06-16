"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Descendant } from "slate";

import {
  LoroProjectSession,
  type LoroScriptSyncStatus,
} from "@/lib/laper-lorosync";
import {
  isPlaceholderSceneHeading,
  stripLeadingPlaceholderScriptBlocks,
} from "@/lib/laper-loro";
import {
  createDefaultPlateRoot,
  extractPlateText,
  plateToSlateValue,
  plainTextToPlateRoot,
  slatePlateFingerprint,
} from "@/lib/laper-script";
import { getPublicLoroSyncUrl, isLoroWebSyncEnabled } from "@/lib/app-storage";
import { getLocalProject } from "@/lib/projects/local-projects";
import { DEFAULT_PROJECT_EPISODE_ID } from "@/lib/project-routes";
import { resolveScriptUserId } from "@/lib/projects/session";

const EMPTY: Descendant[] = plateToSlateValue(createDefaultPlateRoot());

async function seedLocalPreviewIfEmpty(
  userId: string,
  projectId: string,
  session: LoroProjectSession,
) {
  if (!projectId.startsWith("local_")) return;

  const hasContent =
    extractPlateText(session.projectDoc.getPlateRoot(session.episodeId)).trim()
      .length > 0;
  if (hasContent) return;

  const row = await getLocalProject(userId, projectId);
  const preview = row?.contentPreview?.trim();
  if (!preview) return;

  await session.setPlateValue(plateToSlateValue(plainTextToPlateRoot(preview)));
  await session.flush();
}

/** One-time repair for legacy default plate (empty scene_heading → blank Scene 1). */
async function repairLegacyPlaceholderScenes(session: LoroProjectSession) {
  const nodes = session.getPlateValue();
  const hasPlaceholder = nodes.some((node) => isPlaceholderSceneHeading(node));
  if (!hasPlaceholder) return;

  const sanitized = stripLeadingPlaceholderScriptBlocks(nodes);
  await session.setPlateValue(sanitized);
  await session.flush();
}

export function useLoroScriptSession(
  projectId: string,
  episodeId = DEFAULT_PROJECT_EPISODE_ID,
) {
  const [plateValue, setPlateValue] = useState<Descendant[]>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<LoroScriptSyncStatus>("local");
  const [syncReady, setSyncReady] = useState(false);
  /** Bumps only when remote/collab content replaces the editor (not local saves). */
  const [remoteApplyRevision, setRemoteApplyRevision] = useState(0);
  /** Bumps when Loro entity data changes without a plate fingerprint change (beats, characters, …). */
  const [docRevision, setDocRevision] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [projectDoc, setProjectDoc] = useState<
    LoroProjectSession["projectDoc"] | null
  >(null);
  const [sessionEpisodeId, setSessionEpisodeId] = useState(episodeId);
  const sessionRef = useRef<LoroProjectSession | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const plateFingerprintRef = useRef(slatePlateFingerprint(EMPTY));

  const pullFromSession = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      const next = session.getPlateValue();
      const fingerprint = slatePlateFingerprint(next);
      setSyncStatus(session.getSyncStatus());
      setSyncReady(session.isLoroSyncReady());

      if (fingerprint === plateFingerprintRef.current) {
        setDocRevision((n) => n + 1);
        return;
      }

      plateFingerprintRef.current = fingerprint;
      setPlateValue(next);
      setRemoteApplyRevision((n) => n + 1);
      setDocRevision((n) => n + 1);
    } catch (err) {
      console.warn("[loro] Failed to read plate from session", err);
      setError(
        err instanceof Error ? err.message : "Failed to read script document",
      );
      setSyncStatus("error");
    }
  }, []);

  const retry = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setError(null);
      setSyncStatus("CONNECTING");
      try {
        const userId = await resolveScriptUserId();

        const loroSession = await LoroProjectSession.open(
          userId,
          projectId,
          episodeId,
        );
        if (cancelled) {
          loroSession.release();
          return;
        }

        await seedLocalPreviewIfEmpty(userId, projectId, loroSession);
        await repairLegacyPlaceholderScenes(loroSession);

        sessionRef.current = loroSession;
        setProjectDoc(loroSession.projectDoc);
        setSessionEpisodeId(loroSession.episodeId);
        if (process.env.NODE_ENV !== "production") {
          console.info("[laper] script sync", {
            enabled: isLoroWebSyncEnabled(),
            url: getPublicLoroSyncUrl(),
            projectId,
          });
        }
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
      setProjectDoc(null);
      setSessionEpisodeId(episodeId);
      if (session) {
        session.release();
      }
    };
  }, [projectId, episodeId, pullFromSession, reloadNonce]);

  const persist = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    await session.flush();
    plateFingerprintRef.current = slatePlateFingerprint(
      session.getPlateValue(),
    );
    setSyncStatus(session.getSyncStatus());
    setSyncReady(session.isLoroSyncReady());
    setDocRevision((n) => n + 1);
  }, []);

  const reloadFromRemote = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;

    setSyncStatus("SYNCING");
    setSyncReady(false);
    try {
      await session.reloadFromRemote();
      pullFromSession();
    } catch {
      setSyncStatus("error");
      setSyncReady(false);
      throw new Error("Failed to restore version history");
    }
  }, [pullFromSession]);

  /** Immediate Loro flush (agent edit_script writeback — no debounce). */
  const commitPlate = useCallback(async (nodes: Descendant[]) => {
    const session = sessionRef.current;
    if (!session) return;

    const fingerprint = slatePlateFingerprint(nodes);
    plateFingerprintRef.current = fingerprint;
    setPlateValue(nodes);
    setRemoteApplyRevision((n) => n + 1);
    setSyncStatus(session.getSyncStatus() === "local" ? "local" : "SYNCING");

    if (saveTimer.current) clearTimeout(saveTimer.current);

    try {
      await session.setPlateValue(nodes);
      await session.flush();
      plateFingerprintRef.current = slatePlateFingerprint(
        session.getPlateValue(),
      );
      setSyncStatus(session.getSyncStatus());
      setSyncReady(session.isLoroSyncReady());
    } catch {
      setSyncStatus("error");
      setSyncReady(false);
      throw new Error("Failed to save script");
    }
  }, []);

  const savePlate = useCallback((nodes: Descendant[]) => {
    const fingerprint = slatePlateFingerprint(nodes);
    const contentChanged = fingerprint !== plateFingerprintRef.current;
    if (!contentChanged) return;

    plateFingerprintRef.current = fingerprint;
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
          plateFingerprintRef.current = slatePlateFingerprint(
            session.getPlateValue(),
          );
          setSyncStatus(session.getSyncStatus());
          setSyncReady(session.isLoroSyncReady());
        } catch {
          setSyncStatus("error");
          setSyncReady(false);
        }
      })();
    }, 400);
  }, []);

  return {
    plateValue,
    loading,
    error,
    syncStatus,
    syncReady,
    remoteApplyRevision,
    docRevision,
    savePlate,
    commitPlate,
    persist,
    reloadFromRemote,
    retry,
    projectDoc,
    episodeId: sessionEpisodeId,
  };
}
