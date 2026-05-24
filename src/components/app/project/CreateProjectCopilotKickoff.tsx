"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useScreenwritingAgent } from "@laper/agent/react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { isLoroWebSyncEnabled } from "@/lib/app-storage";
import {
  CREATE_PROJECT_COPILOT_QUERY,
  consumeCreateProjectCopilotPrompt,
  consumeCreateProjectStartKick,
  peekCreateProjectStartKick,
} from "@/lib/create-project-copilot-kickoff";

type CreateProjectCopilotKickoffProps = {
  projectId: string;
};

/**
 * After「新建」with a story prompt: open Laper AI and queue the first user message.
 * Matches production: create project → script editor → copilot panel → POST /v1/chat.
 */
export function CreateProjectCopilotKickoff({
  projectId,
}: CreateProjectCopilotKickoffProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setOpen, setPendingInitialUserMessage } = useScreenwritingAgent();
  const { loading, projectDoc, plateValue, syncReady, syncStatus } =
    useProjectScript();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    const hasLegacyQuery =
      searchParams.get(CREATE_PROJECT_COPILOT_QUERY) === "1";
    const pending = peekCreateProjectStartKick(projectId);
    if (!hasLegacyQuery && !pending) return;

    const localDataReady = !loading && !!projectDoc && plateValue != null;
    const syncComplete =
      !isLoroWebSyncEnabled() ||
      syncReady ||
      syncStatus === "SYNCED" ||
      syncStatus === "IDLE" ||
      syncStatus === "local";

    if (!localDataReady || !syncComplete) return;

    const payload = consumeCreateProjectStartKick(projectId);
    const prompt =
      payload?.text ?? consumeCreateProjectCopilotPrompt(projectId);
    if (!prompt?.trim()) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete(CREATE_PROJECT_COPILOT_QUERY);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
      return;
    }

    startedRef.current = true;
    setPendingInitialUserMessage(prompt.trim());
    setOpen(true);

    const next = new URLSearchParams(searchParams.toString());
    next.delete(CREATE_PROJECT_COPILOT_QUERY);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [
    projectId,
    loading,
    pathname,
    plateValue,
    projectDoc,
    router,
    searchParams,
    setOpen,
    setPendingInitialUserMessage,
    syncReady,
    syncStatus,
  ]);

  return null;
}
