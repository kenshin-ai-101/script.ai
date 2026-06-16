import { assertBackendUrlSafe } from "@laper/shared/app-storage";
import { readRuntimePublicEnv } from "@laper/shared/app-storage/runtime-env";

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  );
}

function readConfiguredApiBase(): string | null {
  const runtime = readRuntimePublicEnv("NEXT_PUBLIC_LAPER_API_URL");
  if (runtime) return runtime.replace(/\/$/, "");
  const env = process.env.NEXT_PUBLIC_LAPER_API_URL?.trim();
  if (env) return env.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return null;
}

/** Configured API origin (for error messages and cross-origin requests). */
export function configuredApiBaseUrl(): string {
  const base = readConfiguredApiBase();
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_LAPER_API_URL is not set. Use isolated mode (default) or set a staging API URL for aligned mode — see .env.example.",
    );
  }
  assertBackendUrlSafe(base, "NEXT_PUBLIC_LAPER_API_URL");
  return base;
}

/**
 * Build `/api/v1/...` request URL. In the browser, prefer same-origin relative
 * paths when the API is co-hosted with the app (local dev, or matching origin)
 * to avoid CORS failures (e.g. localhost vs 127.0.0.1).
 */
export function resolveLaperApiRequestUrl(endpoint: string): string {
  const path = `/api/v1/${endpoint.replace(/^\//, "")}`;
  const base = readConfiguredApiBase();

  if (!base) {
    if (typeof window !== "undefined") return path;
    return configuredApiBaseUrl() + path;
  }

  assertBackendUrlSafe(base, "NEXT_PUBLIC_LAPER_API_URL");

  if (typeof window !== "undefined") {
    try {
      const configured = new URL(base);
      const current = window.location;
      if (
        configured.origin === current.origin ||
        (isLoopbackHost(configured.hostname) &&
          isLoopbackHost(current.hostname) &&
          configured.protocol === current.protocol)
      ) {
        return path;
      }
    } catch {
      /* fall through to absolute URL */
    }
  }

  return `${base}${path}`;
}
