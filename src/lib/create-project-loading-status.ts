"use client";

const STORAGE_PREFIX = "laper:create-project-loading:";
const TOAST_PREFIX = "laper:create-project-toast:";
export const CREATE_PROJECT_LOADING_QUERY = "created";

function storageKey(projectId: string) {
  return `${STORAGE_PREFIX}${projectId}`;
}

export function stashCreateProjectLoadingStatus(projectId: string) {
  if (!projectId || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(storageKey(projectId), String(Date.now()));
  } catch {
    // Private mode / quota: the editor can still open without this flourish.
  }
}

export function hasCreateProjectLoadingStatus(projectId: string) {
  if (!projectId || typeof sessionStorage === "undefined") return false;
  try {
    return Boolean(sessionStorage.getItem(storageKey(projectId)));
  } catch {
    return false;
  }
}

export function clearCreateProjectLoadingStatus(projectId: string) {
  if (!projectId || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(storageKey(projectId));
  } catch {
    // noop
  }
}

export function pathWithCreateProjectLoadingStatus(path: string) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${CREATE_PROJECT_LOADING_QUERY}=1`;
}

function toastStorageKey(projectId: string) {
  return `${TOAST_PREFIX}${projectId}`;
}

export function stashCreateProjectSuccessToast(projectId: string) {
  if (!projectId || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(toastStorageKey(projectId), "1");
  } catch {
    // noop
  }
}

export function consumeCreateProjectSuccessToast(projectId: string) {
  if (!projectId || typeof sessionStorage === "undefined") return false;
  try {
    const key = toastStorageKey(projectId);
    const value = sessionStorage.getItem(key);
    if (!value) return false;
    sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
