"use client";

import type { Descendant } from "slate";
import { LoroDoc, type VersionVector } from "loro-crdt";

import { getLoroSnapshot, putLoroSnapshot } from "@laper/loro/idb";
import { LoroProjectDoc } from "@laper/loro/loro/project-doc";
import { syncScenesFromPlate } from "@laper/loro/loro/scenes-sync";
import { DEFAULT_PROJECT_EPISODE_ID } from "@laper/shared/project-routes";
import { isLoroWebSyncEnabled } from "@laper/shared/app-storage";

import { versionToJson } from "./protocol";
import {
  broadcastScriptFlush,
  subscribeScriptFlush,
} from "./tab-broadcast";
import { LoroWsClient } from "./ws-client";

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

function sameVersion(a: VersionVector, b: VersionVector) {
  const left = versionToJson(a);
  const right = versionToJson(b);
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every((key) => left[key] === right[key]);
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
    try {
      doc.import(row.snapshot);
    } catch (err) {
      console.warn(
        "[loro] Snapshot import failed; starting from empty doc",
        projectId,
        err,
      );
    }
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

async function pullRemoteDoc(projectId: string) {
  const doc = new LoroDoc();
  const status = { current: "CONNECTING" as LoroScriptSyncStatus };
  const ws = new LoroWsClient(projectId, {
    onStateChange: (state) => {
      status.current =
        state === "ERROR" ? "error" : (state as LoroScriptSyncStatus);
    },
    onError: (message) => {
      status.current =
        message === "permission_denied" || message === "permission_revoked"
          ? "error"
          : "DISCONNECTED";
    },
    onUpdate: (bytes) => {
      doc.import(bytes);
    },
  });

  try {
    const connected = await ws.connect(doc.version());
    if (!connected) {
      throw new Error("Could not connect to version history sync");
    }
    return { doc, status: status.current };
  } finally {
    ws.disconnect();
  }
}

export class LoroProjectSession {
  private listeners = new Set<() => void>();
  private ws: LoroWsClient | null = null;
  private wsStatus: LoroScriptSyncStatus = "local";
  private lastSentVV: VersionVector | null = null;
  private lastSnapshotSentAt = 0;
  private refCount = 1;
  private _projectDoc: LoroProjectDoc;
  episodeId: string;

  get projectDoc() {
    return this._projectDoc;
  }

  private constructor(
    readonly userId: string,
    readonly projectId: string,
    private doc: LoroDoc,
    episodeId: string,
  ) {
    this._projectDoc = LoroProjectDoc.fromDoc(doc, episodeId);
    this._projectDoc.setActiveEpisodeId(episodeId);
    this.episodeId = this._projectDoc.getActiveEpisodeId();
    this.lastSentVV = doc.version();
  }

  static async open(
    userId: string,
    projectId: string,
    preferredEpisodeId = DEFAULT_PROJECT_EPISODE_ID,
  ) {
    ensureTabListener();
    const key = sessionKey(userId, projectId);
    const existing = sessions.get(key);
    if (existing) {
      existing.refCount++;
      existing.setEpisodeId(preferredEpisodeId);
      return existing;
    }

    const doc = await loadDoc(userId, projectId);
    const session = new LoroProjectSession(
      userId,
      projectId,
      doc,
      preferredEpisodeId,
    );
    session.refCount = 1;
    sessions.set(key, session);
    try {
      await session.connectWs();
    } catch (err) {
      console.warn("[loro] Remote sync failed; using local doc", err);
    }
    return session;
  }

  setEpisodeId(episodeId: string) {
    if (this.episodeId === episodeId) return;
    this.episodeId = episodeId;
    this._projectDoc.setActiveEpisodeId(episodeId);
    this.notify();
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
    // Ws client used to flip to SYNCED without a server INIT; only trust ready sockets.
    if (
      this.ws &&
      !this.ws.isReady() &&
      (this.wsStatus === "SYNCED" || this.wsStatus === "IDLE")
    ) {
      return this.ws.isOpen() ? "SYNCING" : this.wsStatus;
    }
    return this.wsStatus;
  }

  isLoroSyncReady(): boolean {
    return this.ws?.isReady() ?? false;
  }

  private hasWsError() {
    return this.wsStatus === "error";
  }

  private dropWsClient() {
    if (this.ws) {
      this.ws.disconnect();
      this.ws = null;
    }
  }

  /** (Re)connect when sync is enabled and the socket is missing or closed. */
  private async ensureWsConnected(): Promise<boolean> {
    if (!isLoroWebSyncEnabled()) return false;
    if (this.ws?.isOpen()) return true;
    this.dropWsClient();
    await this.connectWs();
    return this.ws?.isOpen() ?? false;
  }

  private async connectWs() {
    if (!isLoroWebSyncEnabled()) return;

    try {
      this.wsStatus = "CONNECTING";
      this.notify();

      const ws = new LoroWsClient(this.projectId, {
        onStateChange: (state) => {
          this.wsStatus = state as LoroScriptSyncStatus;
          this.notify();
        },
        onError: (message) => {
          this.wsStatus =
            message === "permission_denied" || message === "permission_revoked"
              ? "error"
              : "DISCONNECTED";
          this.notify();
        },
        onUpdate: (bytes) => {
          try {
            this.doc.import(bytes);
            this._projectDoc = LoroProjectDoc.fromDoc(this.doc, this.episodeId);
            this._projectDoc.setActiveEpisodeId(this.episodeId);
            this.episodeId = this._projectDoc.getActiveEpisodeId();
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
      this.ws = ws;
      const connected = await ws.connect(this.doc.version());
      if (!connected) {
        const preserveError = this.hasWsError();
        this.dropWsClient();
        if (!preserveError) {
          this.wsStatus = "DISCONNECTED";
        }
        if (process.env.NODE_ENV !== "production") {
          console.warn(
            "[lorosync] WebSocket not connected for project",
            this.projectId,
            "— script stays in this browser until lorosync connects",
          );
        }
      }
    } catch (err) {
      console.warn("[loro] WebSocket connect failed", err);
      this.dropWsClient();
      this.wsStatus = "DISCONNECTED";
      this.notify();
    }
  }

  async reloadFromStorage() {
    const doc = await loadDoc(this.userId, this.projectId);
    const episodeId = this.episodeId;
    this.doc = doc;
    this._projectDoc = LoroProjectDoc.fromDoc(doc, episodeId);
    this._projectDoc.setActiveEpisodeId(episodeId);
    this.episodeId = this._projectDoc.getActiveEpisodeId();
    this.lastSentVV = doc.version();
    this.notify();
  }

  async reloadFromRemote() {
    if (!isLoroWebSyncEnabled()) {
      throw new Error("Loro web sync is not enabled");
    }

    this.wsStatus = "SYNCING";
    this.notify();

    const { doc, status } = await pullRemoteDoc(this.projectId);
    this.dropWsClient();
    this.doc = doc;
    this._projectDoc = LoroProjectDoc.fromDoc(doc, this.episodeId);
    this._projectDoc.setActiveEpisodeId(this.episodeId);
    this.episodeId = this._projectDoc.getActiveEpisodeId();
    this.lastSentVV = doc.version();
    this.wsStatus = status === "DISCONNECTED" ? "SYNCED" : status;
    await persistDoc(this.userId, this.projectId, this.doc);
    broadcastScriptFlush(this.userId, this.projectId);
    this.notify();

    try {
      await this.connectWs();
    } catch (err) {
      console.warn("[loro] Remote reconnect failed after history restore", err);
    }
  }

  getPlateValue(): Descendant[] {
    return this.projectDoc.getPlateValue(this.episodeId);
  }

  getPlateRoot() {
    return this.projectDoc.getPlateRoot(this.episodeId);
  }

  async setPlateValue(nodes: Descendant[]) {
    const synced = syncScenesFromPlate(
      this.projectDoc,
      nodes,
      this.episodeId,
    );
    this.projectDoc.setPlateValue(this.episodeId, synced);
  }

  private pushWsUpdate() {
    if (!this.ws) return false;
    const from = this.lastSentVV ?? this.doc.version();
    const to = this.doc.version();
    if (sameVersion(from, to)) return false;
    const update = this.doc.export({
      mode: "update",
      from: this.lastSentVV ?? undefined,
    });
    if (!update.length) return false;
    this.ws.sendUpdate(update, versionToJson(from), versionToJson(to));
    this.lastSentVV = to;
    return true;
  }

  async flush() {
    this.wsStatus = isLoroWebSyncEnabled() ? "SYNCING" : "local";
    this.notify();
    await persistDoc(this.userId, this.projectId, this.doc);
    broadcastScriptFlush(this.userId, this.projectId);

    if (isLoroWebSyncEnabled()) {
      await this.ensureWsConnected();
    }

    if (this.ws?.isReady()) {
      try {
        const pushedUpdate = this.pushWsUpdate();
        const now = Date.now();
        const shouldSendSnapshot =
          pushedUpdate && now - this.lastSnapshotSentAt > 30_000;
        if (shouldSendSnapshot) {
          const snapshot = this.doc.export({ mode: "snapshot" });
          this.ws.sendSnapshot(snapshot);
          this.lastSnapshotSentAt = now;
          if (process.env.NODE_ENV !== "production") {
            console.info(
              "[lorosync] pushed snapshot",
              this.projectId,
              `${snapshot.length} bytes`,
            );
          }
        }
        this.wsStatus = "IDLE";
      } catch {
        this.wsStatus = "error";
      }
    } else if (isLoroWebSyncEnabled()) {
      this.wsStatus = "DISCONNECTED";
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[lorosync] flush skipped WebSocket (not open)",
          this.projectId,
        );
      }
    } else {
      this.wsStatus = "local";
    }
    this.notify();
  }

  release() {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount > 0) return;

    const key = sessionKey(this.userId, this.projectId);
    if (sessions.get(key) !== this) return;

    void this.flush().finally(() => {
      if (this.refCount > 0) return;
      this.ws?.disconnect();
      this.ws = null;
      sessions.delete(key);
    });
  }
}

export function releaseLoroProjectSession(userId: string, projectId: string) {
  sessions.get(sessionKey(userId, projectId))?.release();
}
