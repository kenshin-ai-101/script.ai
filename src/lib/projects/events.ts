/** Production dispatches this after project list mutations. */
export const PROJECTS_UPDATED_EVENT = "projects-updated";

export type ProjectsUpdatedDetail = {
  type:
    | "updated"
    | "softDeleted"
    | "created"
    | "restored"
    | "permanentlyDeleted"
    | "list-synced"
    | "detailRefreshed";
  projectId?: string;
  projectIds?: string[];
};

export function emitProjectsUpdated(detail?: ProjectsUpdatedDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(PROJECTS_UPDATED_EVENT, { detail: detail ?? null }),
  );
}

export function subscribeProjectsUpdated(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener();
  window.addEventListener(PROJECTS_UPDATED_EVENT, handler);
  return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handler);
}
