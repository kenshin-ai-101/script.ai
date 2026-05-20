/** Production dispatches this after project list mutations. */
export const PROJECTS_UPDATED_EVENT = "projects-updated";

export function emitProjectsUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PROJECTS_UPDATED_EVENT));
}

export function subscribeProjectsUpdated(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener();
  window.addEventListener(PROJECTS_UPDATED_EVENT, handler);
  return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handler);
}
