"use client";

import { getSupabaseSession } from "@/lib/projects/session";

import { loroHttpBaseUrl } from "@/lib/loro-sync/protocol";

/** Production `kw()` — POST to lorosync with Bearer token. */
export async function loroSyncPost<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const session = await getSupabaseSession();
  const token = session?.access_token;
  if (!token) {
    throw new Error("Not signed in");
  }

  const res = await fetch(`${loroHttpBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({ error: "Unknown error" }))) as {
      error?: string;
    };
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export type LoroHistoryVersion = {
  version_id: string;
  name?: string;
  created_at?: string;
};

export async function listLoroHistory(projectId: string, limit = 50) {
  const data = await loroSyncPost<{ versions?: LoroHistoryVersion[] }>(
    "/api/v1/loro/history/list",
    { project_id: projectId, limit },
  );
  return data.versions ?? [];
}

export async function renameLoroHistory(
  projectId: string,
  versionId: string,
  name: string,
) {
  return loroSyncPost<unknown>("/api/v1/loro/history/rename", {
    project_id: projectId,
    version_id: versionId,
    name,
  });
}

export async function checkoutLoroHistory(projectId: string, versionId: string) {
  return loroSyncPost<unknown>("/api/v1/loro/history/checkout", {
    project_id: projectId,
    version_id: versionId,
  });
}

export async function deleteLoroHistory(projectId: string, versionId: string) {
  return loroSyncPost<unknown>("/api/v1/loro/history/delete", {
    project_id: projectId,
    version_id: versionId,
  });
}
