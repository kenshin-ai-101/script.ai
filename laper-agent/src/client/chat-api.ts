import { getLaperChatApiUrl, getLaperChatBaseUrl, isLocalLaperChatUrl } from "../config";
import {
  chatApiEnvelopeSchema,
  chatMessageSchema,
  chatSessionSchema,
  chatSessionSummarySchema,
  chatUsageSchema,
  type ChatMessage,
  type ChatSession,
  type ChatSessionSummary,
  type ChatUsage,
} from "../types";
import { getChatAccessToken } from "./auth";

export class ChatApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ChatApiError";
  }
}

function isNetworkFetchError(err: unknown): boolean {
  if (!(err instanceof TypeError)) return false;
  return /failed to fetch|networkerror|load failed/i.test(err.message);
}

function chatNetworkErrorMessage(): string {
  const base = getLaperChatBaseUrl();
  if (isLocalLaperChatUrl(base)) {
    return (
      `Cannot reach the screenwriting agent at ${base}. ` +
      "Start it in another terminal: npm run dev:chat"
    );
  }
  return `Cannot reach the screenwriting agent at ${base}. Check your network or VPN.`;
}

async function chatFetch<T>(
  path: string,
  init: RequestInit,
  parser: (data: unknown) => T,
): Promise<T> {
  const token = await getChatAccessToken();
  if (!token) {
    throw new ChatApiError("Not signed in — refresh and try again.", 401, "unauthorized");
  }

  let res: Response;
  try {
    res = await fetch(getLaperChatApiUrl(path), {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
    });
  } catch (err) {
    if (isNetworkFetchError(err)) {
      throw new ChatApiError(chatNetworkErrorMessage(), 0, "network_error");
    }
    throw err;
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const record = body as { message?: string; code?: string } | null;
    throw new ChatApiError(
      record?.message ?? `Chat API HTTP ${res.status}`,
      res.status,
      record?.code,
    );
  }

  const envelope = chatApiEnvelopeSchema.safeParse(body);
  if (!envelope.success || envelope.data.code !== "ok") {
    const record = body as { message?: string; code?: string } | null;
    throw new ChatApiError(
      record?.message ?? "Chat API returned an error",
      res.status,
      record?.code,
    );
  }

  return parser(envelope.data.data);
}

export async function createChatSession(projectId: string): Promise<ChatSession> {
  return chatFetch(
    "/v1/sessions",
    {
      method: "POST",
      body: JSON.stringify({ project_id: projectId }),
    },
    (data) => chatSessionSchema.parse(data),
  );
}

export async function listChatSessions(
  projectId: string,
): Promise<ChatSessionSummary[]> {
  const q = new URLSearchParams({ project_id: projectId });
  return chatFetch(
    `/v1/sessions?${q}`,
    { method: "GET" },
    (data) => {
      const parsed = chatSessionSummarySchema.array().safeParse(
        (data as { sessions?: unknown })?.sessions ?? data,
      );
      if (parsed.success) return parsed.data;
      return chatSessionSummarySchema.array().parse(data);
    },
  );
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  await chatFetch(
    `/v1/sessions/${sessionId}`,
    { method: "DELETE" },
    () => undefined,
  );
}

export async function renameChatSession(
  sessionId: string,
  title: string,
): Promise<void> {
  const trimmed = title.trim().slice(0, 64);
  if (!trimmed) return;
  await chatFetch(
    `/v1/sessions/${sessionId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ title: trimmed }),
    },
    () => undefined,
  );
}

export async function listSessionMessages(
  sessionId: string,
): Promise<ChatMessage[]> {
  return chatFetch(
    `/v1/sessions/${sessionId}/messages`,
    { method: "GET" },
    (data) => {
      const messages = (data as { messages?: unknown })?.messages ?? data;
      return chatMessageSchema.array().parse(messages);
    },
  );
}

export async function fetchChatUsage(): Promise<ChatUsage | null> {
  const token = await getChatAccessToken();
  if (!token) return null;

  let res: Response;
  try {
    res = await fetch(getLaperChatApiUrl("/v1/usage/me"), {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    if (isNetworkFetchError(err)) return null;
    throw err;
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    return null;
  }

  const envelope = chatApiEnvelopeSchema.safeParse(body);
  if (!envelope.success) return null;
  return chatUsageSchema.parse(envelope.data.data);
}

/** Inject Supabase JWT on every AI SDK chat stream request. */
export function createAuthenticatedChatFetch(): typeof fetch {
  return async (input, init) => {
    const token = await getChatAccessToken();
    const headers = new Headers(init?.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    try {
      return await fetch(input, { ...init, headers });
    } catch (err) {
      if (isNetworkFetchError(err)) {
        throw new ChatApiError(chatNetworkErrorMessage(), 0, "network_error");
      }
      throw err;
    }
  };
}
