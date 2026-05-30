"use client";

import type { Descendant } from "slate";

import {
  extractPlateText,
  loadScriptPlateValue,
  saveScriptPlateValue,
  slateValueToPlateRoot,
} from "@/lib/laper-script";
import { isRemoteProjectsEnabled } from "./data-mode";
import { assertCanCreateProject } from "./project-quota";
import { fileToPlainText, parseImportedFilename } from "./import";
import { subscribeProjectsUpdated } from "./events";
import {
  createLocalProject,
  getLocalProject,
  listLocalProjects,
  restoreLocalProject,
  touchLocalProject,
  trashLocalProject,
  updateLocalContentPreview,
  updateLocalProjectSettings,
} from "./local-projects";
import {
  createRemoteProject,
  listRemoteProjects,
  loadRemoteProjectMeta,
  openRemoteProject,
  restoreRemoteProject,
  trashRemoteProject,
  updateRemoteProjectSettings,
  updateRemoteProjectTitle,
} from "./remote-projects";
import { getSupabaseSession, getUserId } from "./session";
import type {
  AppProject,
  ProjectListMode,
  ProjectSettingsPatch,
} from "./types";

async function requireUserId(): Promise<string> {
  const session = await getSupabaseSession();
  const userId = getUserId(session);
  if (!userId) throw new Error("Not signed in");
  return userId;
}

export async function listAppProjects(mode: ProjectListMode): Promise<AppProject[]> {
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    return listRemoteProjects(userId, mode);
  }
  return listLocalProjects(userId, mode);
}

export async function createAppProject(input?: {
  title?: string;
  content?: string;
  plateRoot?: unknown;
  skipQuotaCheck?: boolean;
}): Promise<AppProject> {
  if (!input?.skipQuotaCheck) {
    await assertCanCreateProject();
  }
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    return createRemoteProject(userId, input);
  }
  return createLocalProject(userId, input);
}

export async function restoreAppProject(projectId: string) {
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    await restoreRemoteProject(userId, projectId);
    return;
  }
  await restoreLocalProject(userId, projectId);
}

export async function trashAppProject(projectId: string) {
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    await trashRemoteProject(userId, projectId);
    return;
  }
  await trashLocalProject(userId, projectId);
}

export async function updateAppProjectSettings(
  projectId: string,
  patch: ProjectSettingsPatch,
) {
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    await updateRemoteProjectSettings(userId, projectId, patch);
    return;
  }
  await updateLocalProjectSettings(userId, projectId, patch);
}

/** Editor title field — production sends title-only patch while typing. */
export async function renameAppProject(projectId: string, title: string) {
  const userId = await requireUserId();
  if (isRemoteProjectsEnabled()) {
    await updateRemoteProjectTitle(userId, projectId, title);
    return;
  }
  const row = await getLocalProject(userId, projectId);
  if (!row) return;
  await updateLocalProjectSettings(userId, projectId, {
    title,
    visibility: row.visibility,
  });
}

export async function loadAppProjectScript(
  projectId: string,
): Promise<{
  title: string;
  visibility: AppProject["visibility"];
  content: string;
  plateValue: Descendant[];
}> {
  const userId = await requireUserId();

  let title: string;
  let visibility: AppProject["visibility"];
  if (isRemoteProjectsEnabled()) {
    const meta = await loadRemoteProjectMeta(projectId);
    title = meta.title;
    visibility = meta.visibility;
    await openRemoteProject(userId, projectId);
  } else {
    const row = await getLocalProject(userId, projectId);
    if (!row || row.deletedAtMs != null) {
      throw new Error("Project not found");
    }
    title = row.title;
    visibility = row.visibility;
    await touchLocalProject(userId, projectId);
  }

  const plateValue = await loadScriptPlateValue(userId, projectId);
  const content = extractPlateText(slateValueToPlateRoot(plateValue));
  return { title, visibility, content, plateValue };
}

export async function saveAppProjectScript(
  projectId: string,
  plateValue: Descendant[],
) {
  const userId = await requireUserId();
  await saveScriptPlateValue(userId, projectId, plateValue);
  if (!isRemoteProjectsEnabled()) {
    await updateLocalContentPreview(
      userId,
      projectId,
      extractPlateText(slateValueToPlateRoot(plateValue)),
    );
  }
}

export function subscribeAppProjectsChanged(listener: () => void) {
  return subscribeProjectsUpdated(listener);
}

export { fileToPlainText, parseImportedFilename };
export { getProjectsDataMode, isRemoteProjectsEnabled } from "./data-mode";
