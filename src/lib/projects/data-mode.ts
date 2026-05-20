/**
 * Project data source:
 * - **local** (default): IndexedDB + Loro in this browser only — never calls api.laper.ai
 * - **remote**: only when `NEXT_PUBLIC_LAPER_API_URL` is set (opt-in; separate from production by URL)
 */
export function isRemoteProjectsEnabled(): boolean {
  const url = process.env.NEXT_PUBLIC_LAPER_API_URL?.trim();
  return Boolean(url);
}

export function getProjectsDataMode(): "local" | "remote" {
  return isRemoteProjectsEnabled() ? "remote" : "local";
}
