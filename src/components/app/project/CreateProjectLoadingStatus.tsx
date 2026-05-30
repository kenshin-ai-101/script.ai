"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useCreateProjectOverlay } from "@/components/app/project/create-project-overlay-context";
import { CreateProjectSuccessToast } from "@/components/app/project/CreateProjectSuccessToast";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { isLoroWebSyncEnabled } from "@/lib/app-storage";
import {
  clearCreateProjectLoadingStatus,
  consumeCreateProjectSuccessToast,
  CREATE_PROJECT_LOADING_QUERY,
  hasCreateProjectLoadingStatus,
} from "@/lib/create-project-loading-status";

type CreateProjectLoadingStatusProps = {
  projectId: string;
};

const SYNCED_DISMISS_MS = 500;
const FALLBACK_DISMISS_MS = 20_000;
const TOAST_VISIBLE_MS = 4500;

/** Post-create overlay + success toast on the project editor (production `ma` flow). */
export function CreateProjectLoadingStatus({
  projectId,
}: CreateProjectLoadingStatusProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { loading, syncReady, syncStatus, projectDoc } = useProjectScript();
  const { phase, setPhase } = useCreateProjectOverlay();
  const hasQueryFlag = searchParams.get(CREATE_PROJECT_LOADING_QUERY) === "1";
  const [active, setActive] = useState(() =>
    hasCreateProjectLoadingStatus(projectId),
  );
  const [toastVisible, setToastVisible] = useState(false);
  const { dict } = useDictionary();
  const labels = dict.app.project.createLoading;

  useEffect(() => {
    setActive(hasQueryFlag || hasCreateProjectLoadingStatus(projectId));
    clearCreateProjectLoadingStatus(projectId);

    if (consumeCreateProjectSuccessToast(projectId)) {
      setToastVisible(true);
    }

    if (hasQueryFlag) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete(CREATE_PROJECT_LOADING_QUERY);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    }
  }, [hasQueryFlag, pathname, projectId, router, searchParams]);

  useEffect(() => {
    if (!toastVisible) return;
    const timer = window.setTimeout(() => setToastVisible(false), TOAST_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [toastVisible]);

  const connected = useMemo(() => {
    if (!isLoroWebSyncEnabled()) return !loading;
    return syncReady && (syncStatus === "SYNCED" || syncStatus === "IDLE");
  }, [loading, syncReady, syncStatus]);

  useEffect(() => {
    if (!active) {
      setPhase(null);
      return;
    }

    if (loading || !projectDoc) {
      if (phase === null || phase === "bootstrapping") {
        setPhase("bootstrapping");
      }
      return;
    }
    if (!connected) {
      setPhase("readyLocal");
      return;
    }
    setPhase("readySynced");
  }, [active, connected, loading, phase, projectDoc, setPhase]);

  useEffect(() => {
    if (!active || !connected) return;
    const timer = window.setTimeout(() => {
      setPhase(null);
      setActive(false);
    }, SYNCED_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [active, connected, setPhase]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => {
      setPhase(null);
      setActive(false);
    }, FALLBACK_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [active, setPhase]);

  if (!toastVisible) return null;

  return (
    <CreateProjectSuccessToast
      title={labels.toastTitle}
      message={labels.toastMessage}
    />
  );
}
