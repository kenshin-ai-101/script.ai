/** Query flag on script URL after create-with-prompt (production-aligned). */
export const CREATE_PROJECT_COPILOT_QUERY = "copilot";

const STORAGE_PREFIX = "laper:create-project-prompt:";
const START_KICK_PREFIX = "laper:start-kick:";

export type CreateProjectStartKick = {
  text: string;
  /** When true, Laper AI panel auto-expands after navigation (e.g. /app/new). */
  autoOpen?: boolean;
  files?: Array<{
    name: string;
    size: number;
    type?: string;
  }>;
};

function storageKey(projectId: string) {
  return `${STORAGE_PREFIX}${projectId}`;
}

function startKickStorageKey(projectId: string) {
  return `${START_KICK_PREFIX}${projectId}`;
}

/** Persist the user's story prompt across navigation (too large for URL). */
export function stashCreateProjectCopilotPrompt(
  projectId: string,
  prompt: string,
) {
  const trimmed = prompt.trim();
  if (!trimmed || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(storageKey(projectId), trimmed);
  } catch {
    // quota / private mode — caller may still pass prompt via agent context
  }
}

/** Production-style start kick payload: created on /app/new, consumed after project data is ready. */
export function stashCreateProjectStartKick(
  projectId: string,
  payload: CreateProjectStartKick,
) {
  const text = payload.text.trim();
  if (!text || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(
      startKickStorageKey(projectId),
      JSON.stringify({
        text,
        autoOpen: payload.autoOpen === true,
        files: payload.files?.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
        })),
      }),
    );
    // Backward compatibility for routes still looking for the older prompt key.
    sessionStorage.setItem(storageKey(projectId), text);
  } catch {
    // quota / private mode — caller may still pass prompt via agent context
  }
}

export function peekCreateProjectStartKick(
  projectId: string,
): CreateProjectStartKick | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(startKickStorageKey(projectId));
    if (!raw) {
      const legacy = sessionStorage.getItem(storageKey(projectId));
      return legacy?.trim() ? { text: legacy.trim() } : null;
    }
    const parsed = JSON.parse(raw) as Partial<CreateProjectStartKick>;
    const text = parsed.text?.trim();
    return text
      ? { text, autoOpen: parsed.autoOpen === true, files: parsed.files }
      : null;
  } catch {
    return null;
  }
}

export function consumeCreateProjectStartKick(
  projectId: string,
): CreateProjectStartKick | null {
  const payload = peekCreateProjectStartKick(projectId);
  if (typeof sessionStorage === "undefined") return payload;
  try {
    sessionStorage.removeItem(startKickStorageKey(projectId));
    sessionStorage.removeItem(storageKey(projectId));
  } catch {
    // noop
  }
  return payload;
}

/** Read and clear the stashed prompt (one-shot). */
export function consumeCreateProjectCopilotPrompt(
  projectId: string,
): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const key = storageKey(projectId);
    const value = sessionStorage.getItem(key);
    if (value) sessionStorage.removeItem(key);
    return value?.trim() || null;
  } catch {
    return null;
  }
}

export function scriptPathWithCopilotKickoff(scriptPath: string) {
  const sep = scriptPath.includes("?") ? "&" : "?";
  return `${scriptPath}${sep}${CREATE_PROJECT_COPILOT_QUERY}=1`;
}
