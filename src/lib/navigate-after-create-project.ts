import type { Locale } from "@/i18n/config";
import { stashCreateProjectStartKick } from "@/lib/create-project-copilot-kickoff";
import { localePath } from "@/lib/paths";

/** Navigate target after「新建」— opens copilot + auto-sends prompt when provided. */
export function pathAfterCreateProject(
  locale: Locale,
  projectId: string,
  options?: { initialPrompt?: string },
) {
  const prompt = options?.initialPrompt?.trim();
  if (!prompt) {
    return localePath(locale, `app/project/${projectId}`);
  }
  stashCreateProjectStartKick(projectId, { text: prompt });
  return localePath(locale, `app/project/${projectId}`);
}
