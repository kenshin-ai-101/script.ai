"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getProjectCollabState,
  isLaperApiEnabled,
  removeProjectCollabMember,
  type CollabMemberRole,
  type CollabState,
  updateProjectCollabMemberRole,
} from "@/lib/laper-api";

export function useProjectCollab(projectId: string | undefined) {
  const [state, setState] = useState<CollabState | null>(null);
  const [loading, setLoading] = useState(() => !!projectId && isLaperApiEnabled());

  const refresh = useCallback(async () => {
    if (!projectId || !isLaperApiEnabled()) {
      setState(null);
      setLoading(false);
      return null;
    }
    const next = await getProjectCollabState(projectId);
    setState(next);
    return next;
  }, [projectId]);

  useEffect(() => {
    if (!projectId || !isLaperApiEnabled()) {
      setState(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void refresh()
      .catch(() => {
        if (active) setState(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, refresh]);

  const updateMemberRole = useCallback(
    async (userId: string, role: CollabMemberRole) => {
      if (!projectId) return;
      await updateProjectCollabMemberRole(projectId, userId, role);
      await refresh();
    },
    [projectId, refresh],
  );

  const removeMember = useCallback(
    async (userId: string) => {
      if (!projectId) return;
      await removeProjectCollabMember(projectId, userId);
      await refresh();
    },
    [projectId, refresh],
  );

  const visibleMembers =
    state?.members.filter(
      (m) => m.is_owner || m.role === "EDITOR" || m.role === "ADMIN",
    ) ?? [];

  return {
    state,
    loading,
    refresh,
    updateMemberRole,
    removeMember,
    visibleMembers,
    apiEnabled: isLaperApiEnabled(),
  };
}
