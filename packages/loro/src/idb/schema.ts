/** Matches production IndexedDB `LaperCache` v3 */
export const LAPER_CACHE_DB = "LaperCache";
export const LAPER_CACHE_VERSION = 3;

export type CachedProjectRow = {
  id: string;
  userId: string;
  title: string;
  description?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  visibility?: string;
  [key: string]: unknown;
};

export type LoroSnapshotRow = {
  userId: string;
  projectId: string;
  snapshot: Uint8Array;
  updatedAt: number;
  size?: number;
};

export type LoroUpdateRow = {
  userId: string;
  projectId: string;
  seq: number;
  update: Uint8Array;
  updatedAt: number;
};

export type LaperCacheSchema = {
  projects: {
    key: string;
    value: CachedProjectRow;
    indexes: { userId: string };
  };
  loro_snapshots: {
    key: [string, string];
    value: LoroSnapshotRow;
    indexes: {
      by_user: string;
      by_user_updated: [string, number];
    };
  };
  loro_updates: {
    key: [string, string, number];
    value: LoroUpdateRow;
    indexes: { by_user: string };
  };
};
