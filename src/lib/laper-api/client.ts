import type { Session } from "@supabase/supabase-js";

import { LaperApiError } from "./errors";
import type { ApiEnvelope } from "./types";

export function isLaperApiEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_LAPER_API_URL?.trim());
}

function apiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_LAPER_API_URL?.trim();
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_LAPER_API_URL is not set. Local dev uses IndexedDB only; set this only for a dedicated remote API.",
    );
  }
  return base.replace(/\/$/, "");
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
    const res = await fetch(url, {
      ...rest,
      headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });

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
