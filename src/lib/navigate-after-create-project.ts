import type { Locale } from "@/i18n/config";
import {
  scriptPathWithCopilotKickoff,
  stashCreateProjectStartKick,
} from "@/lib/create-project-copilot-kickoff";
import {
  pathWithCreateProjectLoadingStatus,
  stashCreateProjectLoadingStatus,
  stashCreateProjectSuccessToast,
} from "@/lib/create-project-loading-status";
import { localePath } from "@/lib/paths";
import { projectScriptPath } from "@/lib/project-routes";

export type AfterCreateProjectOptions = {
  initialPrompt?: string;
  /** /app/new chat entry — auto-open Laper AI and send the first message. */
  autoOpenCopilot?: boolean;
  /** Projects → New Script — success toast + full-screen loading overlay on the editor. */
  showCreateSuccessToast?: boolean;
};

/** Navigate target after「新建」. */
export function pathAfterCreateProject(
  locale: Locale,
  projectId: string,
  options?: AfterCreateProjectOptions,
) {
  stashCreateProjectLoadingStatus(projectId);
  if (options?.showCreateSuccessToast) {
    stashCreateProjectSuccessToast(projectId);
  }
  const scriptPath = pathWithCreateProjectLoadingStatus(
    localePath(locale, projectScriptPath(projectId)),
  );
  const prompt = options?.initialPrompt?.trim();
  if (!prompt || options?.autoOpenCopilot !== true) {
    return scriptPath;
  }
  stashCreateProjectStartKick(projectId, {
    text: prompt,
    autoOpen: true,
  });
  return scriptPathWithCopilotKickoff(scriptPath);
}
