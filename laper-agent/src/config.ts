/** Default production screenwriting agent API (separate from api.laper.ai). */
export const DEFAULT_LAPER_CHAT_URL = "https://chat.laper.ai";

type RuntimePublicEnv = {
  laperChatUrl?: string | null;
};

function readRuntimeChatUrl(): string | null {
  if (typeof window === "undefined") return null;
  const url = (window as { __LAPER_PUBLIC_ENV__?: RuntimePublicEnv })
    .__LAPER_PUBLIC_ENV__?.laperChatUrl;
  return url?.trim() || null;
}

export function getLaperChatBaseUrl(): string {
  const fromRuntime = readRuntimeChatUrl();
  const raw =
    fromRuntime ??
    (typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_LAPER_CHAT_URL ??
        process.env.LAPER_CHAT_URL
      : undefined);
  const trimmed = raw?.trim();
  return (trimmed || DEFAULT_LAPER_CHAT_URL).replace(/\/$/, "");
}

export function getLaperChatApiUrl(path: string): string {
  const base = getLaperChatBaseUrl();
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

export function isLocalLaperChatUrl(url = getLaperChatBaseUrl()): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}
