"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { createGenTask, isLaperApiEnabled, listGenTasks, type GenTask } from "@/lib/laper-api";
import type { LoroLocation } from "@/lib/laper-loro";

const POLL_MS = 1800;
const LOCAL_STUB_MS = 2200;

function scoutingImageStub(locationId: string) {
  return `https://picsum.photos/seed/laper-loc-${locationId}/960/540`;
}

type UseLocationScoutingGenArgs = {
  projectId: string;
  onComplete: (locationId: string, imageUrl: string) => void | Promise<void>;
};

/** Dispatch location scouting generation and poll until result is ready. */
export function useLocationScoutingGen({
  projectId,
  onComplete,
}: UseLocationScoutingGenArgs) {
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(
    () => new Set(),
  );
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const pollTimersRef = useRef<Map<string, ReturnType<typeof setInterval>>>(
    new Map(),
  );

  const clearTimers = useCallback((locationId: string) => {
    const t = timersRef.current.get(locationId);
    if (t) clearTimeout(t);
    timersRef.current.delete(locationId);
    const p = pollTimersRef.current.get(locationId);
    if (p) clearInterval(p);
    pollTimersRef.current.delete(locationId);
  }, []);

  const finish = useCallback(
    async (locationId: string, imageUrl: string) => {
      clearTimers(locationId);
      setGeneratingIds((prev) => {
        const next = new Set(prev);
        next.delete(locationId);
        return next;
      });
      await onComplete(locationId, imageUrl);
    },
    [clearTimers, onComplete],
  );

  const pollTask = useCallback(
    (locationId: string) => {
      if (!isLaperApiEnabled()) return;
      const interval = setInterval(async () => {
        try {
          const { items } = await listGenTasks({
            project_id: projectId,
            entity_id: locationId,
            active_only: true,
          });
          const task = items.find(
            (item) => item.entity_id === locationId,
          ) as GenTask | undefined;
          if (!task) return;
          if (task.status === "succeeded" && task.result_url) {
            await finish(locationId, task.result_url);
          } else if (task.status === "failed") {
            clearTimers(locationId);
            setGeneratingIds((prev) => {
              const next = new Set(prev);
              next.delete(locationId);
              return next;
            });
          }
        } catch {
          /* keep polling */
        }
      }, POLL_MS);
      pollTimersRef.current.set(locationId, interval);
    },
    [clearTimers, finish, projectId],
  );

  const generate = useCallback(
    async (location: LoroLocation) => {
      if (generatingIds.has(location.id)) return;
      setGeneratingIds((prev) => new Set(prev).add(location.id));

      if (!isLaperApiEnabled()) {
        const timer = setTimeout(() => {
          void finish(location.id, scoutingImageStub(location.id));
        }, LOCAL_STUB_MS);
        timersRef.current.set(location.id, timer);
        return;
      }

      try {
        await createGenTask({
          task_type: "location_scouting",
          project_id: projectId,
          entity_type: "location",
          entity_id: location.id,
          payload: {
            name: location.name,
            description: location.description,
            address: location.address,
          },
        });
        pollTask(location.id);
      } catch {
        setGeneratingIds((prev) => {
          const next = new Set(prev);
          next.delete(location.id);
          return next;
        });
      }
    },
    [finish, generatingIds, pollTask, projectId],
  );

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current.values()) clearTimeout(timer);
      for (const timer of pollTimersRef.current.values()) clearInterval(timer);
    };
  }, []);

  const isGenerating = useCallback(
    (locationId: string) => generatingIds.has(locationId),
    [generatingIds],
  );

  return { generate, isGenerating };
}
