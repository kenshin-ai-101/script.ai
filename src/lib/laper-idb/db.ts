"use client";

import { openDB, type IDBPDatabase } from "idb";

import {
  LAPER_CACHE_DB,
  LAPER_CACHE_VERSION,
  type CachedProjectRow,
  type LaperCacheSchema,
  type LoroSnapshotRow,
  type LoroUpdateRow,
} from "./schema";

let dbPromise: Promise<IDBPDatabase<LaperCacheSchema>> | null = null;

export function openLaperCache() {
  if (!dbPromise) {
    dbPromise = openDB<LaperCacheSchema>(LAPER_CACHE_DB, LAPER_CACHE_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 3) {
          if (db.objectStoreNames.contains("loro_snapshots")) {
            db.deleteObjectStore("loro_snapshots");
          }
          if (db.objectStoreNames.contains("loro_updates")) {
            db.deleteObjectStore("loro_updates");
          }
        }

        if (!db.objectStoreNames.contains("projects")) {
          const store = db.createObjectStore("projects", { keyPath: "id" });
          store.createIndex("userId", "userId");
        }

        if (!db.objectStoreNames.contains("loro_snapshots")) {
          const store = db.createObjectStore("loro_snapshots", {
            keyPath: ["userId", "projectId"],
          });
          store.createIndex("by_user", "userId", { unique: false });
          store.createIndex("by_user_updated", ["userId", "updatedAt"], {
            unique: false,
          });
        }

        if (!db.objectStoreNames.contains("loro_updates")) {
          const store = db.createObjectStore("loro_updates", {
            keyPath: ["userId", "projectId", "seq"],
          });
          store.createIndex("by_user", "userId", { unique: false });
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheProjectRow(row: CachedProjectRow) {
  const db = await openLaperCache();
  await db.put("projects", row);
}

export async function cacheProjectRows(rows: CachedProjectRow[]) {
  const db = await openLaperCache();
  const tx = db.transaction("projects", "readwrite");
  await Promise.all([...rows.map((row) => tx.store.put(row)), tx.done]);
}

export async function removeCachedProject(id: string) {
  const db = await openLaperCache();
  await db.delete("projects", id);
}

export async function getLoroSnapshot(userId: string, projectId: string) {
  const db = await openLaperCache();
  return db.get("loro_snapshots", [userId, projectId]);
}

export async function putLoroSnapshot(row: LoroSnapshotRow) {
  const db = await openLaperCache();
  await db.put("loro_snapshots", row);
}

export async function loadLoroUpdates(
  userId: string,
  projectId: string,
): Promise<Uint8Array[]> {
  const db = await openLaperCache();
  const tx = db.transaction("loro_updates", "readonly");
  const store = tx.store;
  const rows: LoroUpdateRow[] = [];
  let cursor = await store.openCursor();
  while (cursor) {
    const row = cursor.value;
    if (row.userId === userId && row.projectId === projectId) {
      rows.push(row);
    }
    cursor = await cursor.continue();
  }
  await tx.done;
  rows.sort((a, b) => a.seq - b.seq);
  return rows.map((row) => row.update);
}

export async function getNextLoroUpdateSeq(
  userId: string,
  projectId: string,
): Promise<number> {
  const db = await openLaperCache();
  const tx = db.transaction("loro_updates", "readonly");
  const store = tx.store;
  let maxSeq = -1;
  let cursor = await store.openCursor();
  while (cursor) {
    const row = cursor.value;
    if (row.userId === userId && row.projectId === projectId) {
      maxSeq = Math.max(maxSeq, row.seq);
    }
    cursor = await cursor.continue();
  }
  await tx.done;
  return maxSeq + 1;
}

export async function appendLoroUpdate(
  userId: string,
  projectId: string,
  seq: number,
  update: Uint8Array,
) {
  const db = await openLaperCache();
  await db.put("loro_updates", {
    userId,
    projectId,
    seq,
    update,
    updatedAt: Date.now(),
  });
}

export async function clearLoroUpdates(userId: string, projectId: string) {
  const db = await openLaperCache();
  const tx = db.transaction("loro_updates", "readwrite");
  const store = tx.objectStore("loro_updates");
  let cursor = await store.openCursor();
  while (cursor) {
    const row = cursor.value;
    if (row.userId === userId && row.projectId === projectId) {
      await cursor.delete();
    }
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function clearLoroForProject(userId: string, projectId: string) {
  const db = await openLaperCache();
  const tx = db.transaction(["loro_snapshots", "loro_updates"], "readwrite");
  const snapStore = tx.objectStore("loro_snapshots");
  const updateStore = tx.objectStore("loro_updates");
  await snapStore.delete([userId, projectId]);

  const index = updateStore.index("by_user");
  let cursor = await index.openCursor(userId);
  while (cursor) {
    if (
      cursor.value.userId === userId &&
      cursor.value.projectId === projectId
    ) {
      await cursor.delete();
    }
    cursor = await cursor.continue();
  }
  await tx.done;
}
