"use client";

import {
  createProject as apiCreateProject,
  deleteProject as apiDeleteProject,
  getProjectDetail,
  listProjects as apiListProjects,
  listRecentProjects as apiListRecents,
  listTrash as apiListTrash,
  recordProjectOpen,
  restoreFromTrash,
  updateProject as apiUpdateProject,
  type LaperProject,
} from "@/lib/laper-api";
import type { ProjectSettingsPatch, ProjectVisibility } from "./types";
import {
  cacheProjectRow,
  cacheProjectRows,
  removeCachedProject,
  type CachedProjectRow,
} from "@/lib/laper-idb";
import {
  extractPlateText,
  seedScriptPlainText,
  seedScriptPlateRoot,
} from "@/lib/laper-script";
import { emitProjectsUpdated } from "./events";
import { bindLaperApiSession } from "./session";
import type { AppProject, ProjectListMode } from "./types";

async function withLaperApiSession<T>(run: () => Promise<T>): Promise<T> {
  await bindLaperApiSession();
  return run();
}

function parseTimestamp(iso?: string | null): number {
  if (!iso) return Date.now();
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : Date.now();
}

function toVisibility(raw?: string | null): ProjectVisibility {
  return raw === "public" ? "public" : "private";
}

function laperToApp(
  project: LaperProject,
  extras?: Partial<AppProject>,
): AppProject {
  const updated = parseTimestamp(project.updated_at);
  const created = parseTimestamp(project.created_at);
  const lastOpened = parseTimestamp(project.last_opened_at ?? project.updated_at);
  const deletedRaw = project.deleted_at;
  return {
    id: project.id,
    title: project.title,
    content: extras?.content ?? project.description?.trim() ?? "",
    description: project.description ?? null,
    visibility: extras?.visibility ?? toVisibility(project.visibility),
    createdAt: created,
    updatedAt: updated,
    lastOpenedAt: extras?.lastOpenedAt ?? lastOpened,
    deletedAt: deletedRaw ? parseTimestamp(deletedRaw) : null,
  };
}

function toCachedRow(userId: string, project: LaperProject): CachedProjectRow {
  return {
    id: project.id,
    userId,
    title: project.title,
    description: project.description ?? null,
    updated_at: project.updated_at ?? null,
    created_at: project.created_at ?? null,
    visibility: project.visibility,
  };
}

export async function listRemoteProjects(
  userId: string,
  mode: ProjectListMode,
): Promise<AppProject[]> {
  return withLaperApiSession(async () => {
    if (mode === "recents") {
      const data = await apiListRecents({ limit: 50 });
      await cacheProjectRows(data.items.map((p) => toCachedRow(userId, p)));
      return data.items.map((p) => laperToApp(p));
    }
    if (mode === "trash") {
      const data = await apiListTrash({ page_size: 50 });
      return data.items.map((p) => laperToApp(p));
    }
    const data = await apiListProjects({ page_size: 50 });
    await cacheProjectRows(data.items.map((p) => toCachedRow(userId, p)));
    return data.items.map((p) => laperToApp(p));
  });
}

export async function createRemoteProject(
  userId: string,
  input?: { title?: string; content?: string; plateRoot?: unknown },
): Promise<AppProject> {
  return withLaperApiSession(async () => {
    const project = await apiCreateProject({
      title: input?.title?.trim() || "Untitled screenplay",
      description: "",
      visibility: "private",
    });
    await cacheProjectRow(toCachedRow(userId, project));
    if (input?.plateRoot) {
      await seedScriptPlateRoot(userId, project.id, input.plateRoot);
    } else if (input?.content) {
      await seedScriptPlainText(userId, project.id, input.content);
    }
    const preview =
      input?.content?.trim() ||
      (input?.plateRoot ? extractPlateText(input.plateRoot) : "");
    emitProjectsUpdated();
    return laperToApp(project, { content: preview });
  });
}

export async function openRemoteProject(userId: string, projectId: string) {
  return withLaperApiSession(async () => {
    await recordProjectOpen(projectId);
    emitProjectsUpdated();
  });
}

export async function updateRemoteProjectTitle(
  userId: string,
  projectId: string,
  title: string,
) {
  return withLaperApiSession(async () => {
    const project = await apiUpdateProject(projectId, {
      title: title.trim() || "Untitled screenplay",
    });
    await cacheProjectRow(toCachedRow(userId, project));
    emitProjectsUpdated({ type: "updated", projectId });
  });
}

export async function updateRemoteProjectSettings(
  userId: string,
  projectId: string,
  patch: ProjectSettingsPatch,
) {
  return withLaperApiSession(async () => {
    const project = await apiUpdateProject(projectId, {
      title: patch.title.trim() || "Untitled screenplay",
      visibility: patch.visibility,
    });
    await cacheProjectRow(toCachedRow(userId, project));
    emitProjectsUpdated({ type: "updated", projectId });
  });
}

export async function trashRemoteProject(userId: string, projectId: string) {
  return withLaperApiSession(async () => {
    await apiDeleteProject(projectId);
    try {
      await removeCachedProject(projectId);
    } catch {
      /* match production: soft-delete still succeeds if IDB row missing */
    }
    emitProjectsUpdated({ type: "softDeleted", projectId });
  });
}

export async function restoreRemoteProject(userId: string, projectId: string) {
  return withLaperApiSession(async () => {
    await restoreFromTrash(projectId);
    emitProjectsUpdated({ type: "restored", projectIds: [projectId] });
  });
}

export async function loadRemoteProjectMeta(
  projectId: string,
): Promise<{ title: string; visibility: ProjectVisibility }> {
  return withLaperApiSession(async () => {
    const project = await getProjectDetail(projectId);
    return { title: project.title, visibility: toVisibility(project.visibility) };
  });
}
