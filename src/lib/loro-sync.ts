"use client";

import type { Descendant } from "slate";
import { LoroDoc, type VersionVector } from "loro-crdt";

import { getLoroSnapshot, putLoroSnapshot } from "@/lib/laper-idb";
import {
  plateToSlateValue,
  slateValueToPlateRoot,
} from "@/lib/laper-script/plate-serializer";
import { readPlateJsonFromDoc, writePlateRootToDoc } from "@/lib/laper-script/plate-loro";
import { plainTextToPlateRoot } from "@/lib/laper-script/plate-text";
import { versionToJson } from "@/lib/loro-sync/protocol";
import {
  broadcastScriptFlush,
  subscribeScriptFlush,
} from "@/lib/loro-sync/tab-broadcast";
import { isLoroWebSyncEnabled } from "@/lib/app-storage";
import { LoroWsClient } from "@/lib/loro-sync/ws-client";

export type LoroScriptSyncStatus =
  | "offline"
  | "local"
  | "CONNECTING"
  | "SYNCING"
  | "SYNCED"
  | "IDLE"
  | "DISCONNECTED"
  | "error";

const sessions = new Map<string, LoroProjectSession>();
let tabListenerInstalled = false;

function sessionKey(userId: string, projectId: string) {
  return `${userId}:${projectId}`;
}

function ensureTabListener() {
  if (tabListenerInstalled || typeof window === "undefined") return;
  tabListenerInstalled = true;
  subscribeScriptFlush((msg) => {
    const key = sessionKey(msg.userId, msg.projectId);
    const session = sessions.get(key);
    if (session) {
      void session.reloadFromStorage();
    }
  });
}

async function loadDoc(userId: string, projectId: string) {
  const row = await getLoroSnapshot(userId, projectId);
  const doc = new LoroDoc();
  if (row?.snapshot?.length) {
    doc.import(row.snapshot);
  }
  return doc;
}

async function persistDoc(userId: string, projectId: string, doc: LoroDoc) {
  const snapshot = doc.export({ mode: "snapshot" });
  await putLoroSnapshot({
    userId,
    projectId,
    snapshot,
    updatedAt: Date.now(),
    size: snapshot.length,
  });
  return snapshot;
}

export class LoroProjectSession {
  private listeners = new Set<() => void>();
  private ws: LoroWsClient | null = null;
  private wsStatus: LoroScriptSyncStatus = "local";
  private lastSentVV: VersionVector | null = null;

  private constructor(
    readonly userId: string,
    readonly projectId: string,
    private doc: LoroDoc,
  ) {
    this.lastSentVV = doc.version();
  }

  static async open(userId: string, projectId: string) {
    ensureTabListener();
    const key = sessionKey(userId, projectId);
    const existing = sessions.get(key);
    if (existing) return existing;

    const doc = await loadDoc(userId, projectId);
    const session = new LoroProjectSession(userId, projectId, doc);
    sessions.set(key, session);
    await session.connectWs();
    return session;
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getSyncStatus(): LoroScriptSyncStatus {
    if (!isLoroWebSyncEnabled()) return "local";
    return this.wsStatus;
  }

  private async connectWs() {
    if (!isLoroWebSyncEnabled()) return;

    this.wsStatus = "CONNECTING";
    this.notify();

    this.ws = new LoroWsClient(this.projectId, {
      onStateChange: (state) => {
        this.wsStatus = state as LoroScriptSyncStatus;
        this.notify();
      },
      onError: () => {
        this.wsStatus = "error";
        this.notify();
      },
      onUpdate: (bytes) => {
        try {
          this.doc.import(bytes);
          this.lastSentVV = this.doc.version();
          this.wsStatus = "SYNCED";
          void persistDoc(this.userId, this.projectId, this.doc);
          this.notify();
        } catch {
          this.wsStatus = "error";
          this.notify();
        }
      },
    });
    await this.ws.connect(this.doc.version());
  }

  async reloadFromStorage() {
    const doc = await loadDoc(this.userId, this.projectId);
    this.doc = doc;
    this.lastSentVV = doc.version();
    this.notify();
  }

  getPlateValue(): Descendant[] {
    const plate = readPlateJsonFromDoc(this.doc);
    if (plate) return plateToSlateValue(plate);
    return plateToSlateValue(plainTextToPlateRoot(""));
  }

  async setPlateValue(nodes: Descendant[]) {
    writePlateRootToDoc(this.doc, slateValueToPlateRoot(nodes));
  }

  private pushWsUpdate() {
    if (!this.ws) return;
    const from = this.lastSentVV ?? this.doc.version();
    const update = this.doc.export({
      mode: "update",
      from: this.lastSentVV ?? undefined,
    });
    if (!update.length) return;
    const to = this.doc.version();
    this.ws.sendUpdate(update, versionToJson(from), versionToJson(to));
    this.lastSentVV = to;
  }

  async flush() {
    this.wsStatus = isLoroWebSyncEnabled() ? "SYNCING" : "local";
    this.notify();
    await persistDoc(this.userId, this.projectId, this.doc);
    broadcastScriptFlush(this.userId, this.projectId);

    if (this.ws) {
      try {
        this.pushWsUpdate();
        if (isLoroWebSyncEnabled()) {
          this.wsStatus = "SYNCED";
        }
      } catch {
        this.wsStatus = "error";
      }
    } else if (isLoroWebSyncEnabled()) {
      this.wsStatus = "DISCONNECTED";
    } else {
      this.wsStatus = "local";
    }
    this.notify();
  }

  release() {
    this.ws?.disconnect();
    this.ws = null;
    sessions.delete(sessionKey(this.userId, this.projectId));
  }
}

export function releaseLoroProjectSession(userId: string, projectId: string) {
  sessions.get(sessionKey(userId, projectId))?.release();
}
