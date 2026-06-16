import type { Session } from "@supabase/supabase-js";

import {
  assertBackendUrlSafe,
  isRemoteProjectsEnabled,
} from "@laper/shared/app-storage";

import { LaperApiError } from "./errors";
import type { ApiEnvelope } from "./types";

export function isLaperApiEnabled(): boolean {
  return isRemoteProjectsEnabled();
}

function apiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_LAPER_API_URL?.trim();
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_LAPER_API_URL is not set. Use isolated mode (default) or set a staging API URL for aligned mode — see .env.example.",
    );
  }
  const normalized = base.replace(/\/$/, "");
  assertBackendUrlSafe(normalized, "NEXT_PUBLIC_LAPER_API_URL");
  return normalized;
}

export class LaperApiClient {
  private session: Session | null = null;

  setSession(session: Session | null) {
    this.session = session;
  }

  get accessToken(): string | null {
    return this.session?.access_token ?? null;
  }

  async request<T>(
    endpoint: string,
    init: RequestInit & { json?: unknown } = {},
  ): Promise<T> {
    const token = this.accessToken;
    if (!token) {
      throw new LaperApiError("Not signed in", 401, 10003);
    }

    const { json, headers: initHeaders, ...rest } = init;
    const headers = new Headers(initHeaders);
    headers.set("Authorization", `Bearer ${token}`);
    if (json !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    const url = `${apiBaseUrl()}/api/v1/${endpoint.replace(/^\//, "")}`;
    let res: Response;
    try {
      res = await fetch(url, {
        ...rest,
        headers,
        body: json !== undefined ? JSON.stringify(json) : rest.body,
      });
    } catch (err) {
      if (
        err instanceof TypeError &&
        /failed to fetch|networkerror|load failed/i.test(err.message)
      ) {
        throw new LaperApiError(
          `Cannot reach Script API at ${apiBaseUrl()}. Is "npm run dev" running on that host?`,
          0,
          0,
        );
      }
      throw err;
    }

    let body: ApiEnvelope<T> | null = null;
    try {
      body = (await res.json()) as ApiEnvelope<T>;
    } catch {
      if (!res.ok) {
        throw new LaperApiError(res.statusText || "Request failed", res.status, res.status);
      }
      throw new LaperApiError("Invalid API response", res.status, res.status);
    }

    if (!body || typeof body.code !== "number") {
      throw new LaperApiError("Invalid API response", res.status, res.status, body);
    }

    if (body.code !== 200) {
      if (
        typeof window !== "undefined" &&
        body.code === 10101
      ) {
        window.dispatchEvent(
          new CustomEvent("subscription-limit-reached", {
            detail: { type: "project_limit" },
          }),
        );
      }
      throw new LaperApiError(body.message ?? "API error", res.status, body.code, body);
    }

    return body.data;
  }

  async post<T>(endpoint: string, json?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: "POST", json });
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" });
  }
}

export const laperApi = new LaperApiClient();
