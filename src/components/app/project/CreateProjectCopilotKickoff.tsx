"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useScreenwritingAgent } from "@laper/agent/react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import {
  CREATE_PROJECT_COPILOT_QUERY,
  consumeCreateProjectCopilotPrompt,
  peekCreateProjectStartKick,
} from "@/lib/create-project-copilot-kickoff";

type CreateProjectCopilotKickoffProps = {
  projectId: string;
};

/**
 * After create-with-prompt: queue the first user message; auto-expand Laper AI only
 * when the kick payload requests it (e.g. /app/new, not Projects → New Script).
 */
export function CreateProjectCopilotKickoff({
  projectId,
}: CreateProjectCopilotKickoffProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setOpen, setPendingInitialUserMessage } = useScreenwritingAgent();
  const { loading, projectDoc } = useProjectScript();

  useEffect(() => {
    const hasLegacyQuery =
      searchParams.get(CREATE_PROJECT_COPILOT_QUERY) === "1";
    const pending = peekCreateProjectStartKick(projectId);
    if (!hasLegacyQuery && !pending) return;

    const localDataReady = !loading && !!projectDoc;
    if (!localDataReady) return;

    const prompt =
      pending?.text?.trim() ??
      (hasLegacyQuery ? consumeCreateProjectCopilotPrompt(projectId) : null);
    const shouldAutoOpen = pending?.autoOpen === true || hasLegacyQuery;
    if (!prompt?.trim()) {
      if (hasLegacyQuery) {
        const next = new URLSearchParams(searchParams.toString());
        next.delete(CREATE_PROJECT_COPILOT_QUERY);
        const qs = next.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
      }
      return;
    }

    // Keep sessionStorage until the chat panel sends the first message so remounts
    // can re-apply pending prompt (and optional auto-open).
    setPendingInitialUserMessage(prompt.trim());
    if (shouldAutoOpen) {
      setOpen(true);
    }

    if (hasLegacyQuery) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete(CREATE_PROJECT_COPILOT_QUERY);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    }
  }, [
    projectId,
    loading,
    pathname,
    projectDoc,
    router,
    searchParams,
    setOpen,
    setPendingInitialUserMessage,
  ]);

  return null;
}
