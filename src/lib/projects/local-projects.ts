"use client";

import { openLaperCache, clearLoroForProject } from "@/lib/laper-idb";
import { extractPlateText } from "@/lib/laper-script/plate-text";
import { seedScriptPlainText, seedScriptPlateRoot } from "@/lib/laper-script";
import { emitProjectsUpdated } from "./events";
import type { AppProject, ProjectListMode } from "./types";

/** Local-only project row (IndexedDB `projects` store). */
export type LocalProjectRow = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  contentPreview: string;
  createdAtMs: number;
  updatedAtMs: number;
  lastOpenedAtMs: number;
  deletedAtMs: number | null;
};

function newProjectId() {
  return `local_${crypto.randomUUID()}`;
}

function rowToApp(row: LocalProjectRow): AppProject {
  return {
    id: row.id,
    title: row.title,
    content: row.contentPreview,
    description: row.description,
    createdAt: row.createdAtMs,
    updatedAt: row.updatedAtMs,
    lastOpenedAt: row.lastOpenedAtMs,
    deletedAt: row.deletedAtMs,
  };
}

function normalizeRow(raw: Record<string, unknown>, userId: string): LocalProjectRow | null {
  if (raw.userId !== userId || typeof raw.id !== "string") return null;
  if (typeof raw.lastOpenedAtMs === "number") {
    return raw as LocalProjectRow;
  }
  const updated =
    typeof raw.updated_at === "string" ? Date.parse(raw.updated_at) : NaN;
  const created =
    typeof raw.created_at === "string" ? Date.parse(raw.created_at) : NaN;
  const now = Date.now();
  return {
    id: raw.id,
    userId,
    title: typeof raw.title === "string" ? raw.title : "Untitled screenplay",
    description:
      typeof raw.description === "string" ? raw.description : null,
    contentPreview:
      typeof raw.description === "string" ? raw.description.trim() : "",
    createdAtMs: Number.isFinite(created) ? created : now,
    updatedAtMs: Number.isFinite(updated) ? updated : now,
    lastOpenedAtMs: Number.isFinite(updated) ? updated : now,
    deletedAtMs: null,
  };
}

async function readAllForUser(userId: string): Promise<LocalProjectRow[]> {
  const db = await openLaperCache();
  const rows = await db.getAllFromIndex("projects", "userId", userId);
  return rows
    .map((r) => normalizeRow(r as Record<string, unknown>, userId))
    .filter((r): r is LocalProjectRow => r != null);
}

async function putRow(row: LocalProjectRow) {
  const db = await openLaperCache();
  await db.put("projects", row);
  emitProjectsUpdated();
}

export async function listLocalProjects(
  userId: string,
  mode: ProjectListMode,
): Promise<AppProject[]> {
  const all = await readAllForUser(userId);

  if (mode === "trash") {
    return all
      .filter((p) => p.deletedAtMs != null)
      .sort((a, b) => (b.deletedAtMs ?? 0) - (a.deletedAtMs ?? 0))
      .map(rowToApp);
  }

  const active = all.filter((p) => p.deletedAtMs == null);

  if (mode === "recents") {
    return active
      .sort((a, b) => b.lastOpenedAtMs - a.lastOpenedAtMs)
      .map(rowToApp);
  }

  return active
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .map(rowToApp);
}

export async function getLocalProject(
  userId: string,
  projectId: string,
): Promise<LocalProjectRow | null> {
  const db = await openLaperCache();
  const row = await db.get("projects", projectId);
  if (!row || row.userId !== userId) return null;
  return row as LocalProjectRow;
}

export async function createLocalProject(
  userId: string,
  input?: { title?: string; content?: string; plateRoot?: unknown },
): Promise<AppProject> {
  const now = Date.now();
  const content = input?.content ?? "";
  const preview =
    content.trim() ||
    (input?.plateRoot ? extractPlateText(input.plateRoot).slice(0, 500) : "");
  const row: LocalProjectRow = {
    id: newProjectId(),
    userId,
    title: input?.title?.trim() || "Untitled screenplay",
    description: null,
    contentPreview: preview.slice(0, 500),
    createdAtMs: now,
    updatedAtMs: now,
    lastOpenedAtMs: now,
    deletedAtMs: null,
  };
  await putRow(row);
  if (input?.plateRoot) {
    await seedScriptPlateRoot(userId, row.id, input.plateRoot);
  } else if (content) {
    await seedScriptPlainText(userId, row.id, content);
  }
  return rowToApp(row);
}

export async function touchLocalProject(userId: string, projectId: string) {
  const row = await getLocalProject(userId, projectId);
  if (!row || row.deletedAtMs != null) return;
  const now = Date.now();
  await putRow({ ...row, lastOpenedAtMs: now, updatedAtMs: now });
}

export async function updateLocalProjectTitle(
  userId: string,
  projectId: string,
  title: string,
) {
  const row = await getLocalProject(userId, projectId);
  if (!row) return;
  const now = Date.now();
  await putRow({
    ...row,
    title: title.trim() || "Untitled screenplay",
    updatedAtMs: now,
    lastOpenedAtMs: now,
  });
}

export async function updateLocalContentPreview(
  userId: string,
  projectId: string,
  content: string,
) {
  const row = await getLocalProject(userId, projectId);
  if (!row) return;
  const now = Date.now();
  await putRow({
    ...row,
    contentPreview: content.trim().slice(0, 500),
    updatedAtMs: now,
  });
}

export async function trashLocalProject(userId: string, projectId: string) {
  const row = await getLocalProject(userId, projectId);
  if (!row) return;
  const now = Date.now();
  await putRow({ ...row, deletedAtMs: now, updatedAtMs: now });
}

export async function restoreLocalProject(userId: string, projectId: string) {
  const row = await getLocalProject(userId, projectId);
  if (!row) return;
  const now = Date.now();
  await putRow({
    ...row,
    deletedAtMs: null,
    updatedAtMs: now,
    lastOpenedAtMs: now,
  });
}

export async function deleteLocalProjectPermanently(
  userId: string,
  projectId: string,
) {
  const db = await openLaperCache();
  await db.delete("projects", projectId);
  await clearLoroForProject(userId, projectId);
  emitProjectsUpdated();
}
