/** Default production screenwriting agent API (separate from api.laper.ai). */
export const DEFAULT_LAPER_CHAT_URL = "https://chat.laper.ai";

export function getLaperChatBaseUrl(): string {
  const raw =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_LAPER_CHAT_URL ??
        process.env.LAPER_CHAT_URL
      : undefined;
  const trimmed = raw?.trim();
  return (trimmed || DEFAULT_LAPER_CHAT_URL).replace(/\/$/, "");
}

export function getLaperChatApiUrl(path: string): string {
  const base = getLaperChatBaseUrl();
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

export const DEFAULT_ASSISTANT_PERSONA = "laper-default" as const;

export type AssistantPersona = typeof DEFAULT_ASSISTANT_PERSONA;
