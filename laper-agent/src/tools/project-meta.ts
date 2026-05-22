import type { LoroProjectDoc } from "@laper/loro";
import { LORO_META, LORO_SCHEMA_VERSION } from "@laper/loro";

export type ProjectMetaOutput = {
  entity_type: "project_meta";
  meta: {
    projectId: string;
    projectTitle: string;
    projectDescription: string;
    projectAuthor: string;
    projectType: string;
    projectDuration: number;
    activeEpisodeId: string;
    schemaVersion: string;
    createdAt: string;
    updatedAt: string;
  };
};

function metaStr(map: ReturnType<LoroProjectDoc["getMetaMap"]>, key: string) {
  const v = map.get(key);
  return typeof v === "string" ? v : "";
}

function metaNum(map: ReturnType<LoroProjectDoc["getMetaMap"]>, key: string) {
  const v = map.get(key);
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

/** Production `read_entities` entity_type === "project_meta" payload. */
export function buildProjectMetaOutput(
  doc: LoroProjectDoc,
  fallbackProjectId?: string,
): ProjectMetaOutput {
  const meta = doc.getMetaMap();
  const cover = doc.getCoverMeta();

  return {
    entity_type: "project_meta",
    meta: {
      projectId: metaStr(meta, LORO_META.PROJECT_ID) || fallbackProjectId || "",
      projectTitle: cover.projectTitle ?? metaStr(meta, LORO_META.PROJECT_TITLE),
      projectDescription:
        cover.projectDescription ?? metaStr(meta, LORO_META.PROJECT_DESCRIPTION),
      projectAuthor: cover.projectAuthor ?? metaStr(meta, LORO_META.PROJECT_AUTHOR),
      projectType: metaStr(meta, LORO_META.PROJECT_TYPE) || "film",
      projectDuration: metaNum(meta, LORO_META.PROJECT_DURATION) || 120,
      activeEpisodeId: doc.getActiveEpisodeId(),
      schemaVersion: metaStr(meta, LORO_META.SCHEMA_VERSION) || LORO_SCHEMA_VERSION,
      createdAt: metaStr(meta, LORO_META.CREATED_AT),
      updatedAt: metaStr(meta, LORO_META.UPDATED_AT),
    },
  };
}
