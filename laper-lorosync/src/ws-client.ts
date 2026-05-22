"use client";

import type { VersionVector } from "loro-crdt";

import { isLoroWebSyncEnabled } from "@laper/shared/app-storage";
import { getSupabaseAccessToken } from "@laper/shared/projects/session";

import {
  bytesToBase64,
  LORO_WS_MESSAGE,
  loroSyncBaseUrl,
  makeEnvelope,
  newClientId,
  updatesFromPayload,
  versionToJson,
  type LoroVersionJson,
} from "./protocol";

type WsHandlers = {
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (message?: string) => void;
  onStateChange?: (state: WsSyncState) => void;
  onUpdate: (bytes: Uint8Array, origin: string) => void;
};

export type WsSyncState =
  | "DISCONNECTED"
  | "CONNECTING"
  | "SYNCING"
  | "SYNCED"
  | "IDLE"
  | "ERROR";

type PendingUpdate = {
  bytes: Uint8Array;
  fromVersion: LoroVersionJson;
  toVersion: LoroVersionJson;
};

/**
 * Production-aligned lorosync WebSocket client
 * (`wss://lorosync.laper.ai/sync?token=…&project_id=…`, JSON envelopes).
 */
export class LoroWsClient {
  private socket: WebSocket | null = null;
  private closed = false;
  private clientId = newClientId();
  private nextSeq = 1;
  private pendingUpdates: PendingUpdate[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private pongTimer: ReturnType<typeof setTimeout> | null = null;
  private initTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private state: WsSyncState = "DISCONNECTED";
  private initAcked = false;
  private connectDone: ((ok: boolean) => void) | null = null;

  constructor(
    private readonly projectId: string,
    private readonly handlers: WsHandlers,
  ) {}

  static isEnabled() {
    return isLoroWebSyncEnabled();
  }

  isOpen(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  /** Server accepted INIT — safe to treat as cross-browser sync channel. */
  isReady(): boolean {
    return this.initAcked && this.isOpen();
  }

  private setState(next: WsSyncState) {
    this.state = next;
    this.handlers.onStateChange?.(next);
  }

  /** Resolves when server INIT acks, or false if auth/connection failed. */
  async connect(initVersion?: VersionVector): Promise<boolean> {
    if (this.closed) return false;

    const token = await getSupabaseAccessToken(8_000);
    if (!token) {
      console.warn("[lorosync] No Supabase access token; WebSocket skipped");
      return false;
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        this.connectDone = null;
        clearTimeout(connectTimeout);
        resolve(ok);
      };

      this.connectDone = finish;
      const connectTimeout = setTimeout(() => finish(this.initAcked), 12_000);

      this.setState("CONNECTING");
      const base = loroSyncBaseUrl();
      const url = `${base}/sync?token=${encodeURIComponent(token)}&project_id=${encodeURIComponent(this.projectId)}`;

      if (process.env.NODE_ENV !== "production") {
        console.info(
          "[lorosync] connecting",
          `${base}/sync?project_id=${this.projectId}`,
        );
      }

      const ws = new WebSocket(url);
      this.socket = ws;
      ws.binaryType = "arraybuffer";

      const initJson = initVersion ? versionToJson(initVersion) : {};

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.initAcked = false;
        this.send(
          makeEnvelope(LORO_WS_MESSAGE.INIT, this.projectId, this.clientId, {
            client_id: this.clientId,
            version: initJson,
          }),
        );
        this.setState("SYNCING");
        this.startInitTimeout();
        this.startHeartbeat();
        this.handlers.onOpen?.();
      };

      ws.onmessage = (event) => {
        this.handleMessage(event);
      };

      ws.onerror = () => {
        this.handlers.onError?.();
      };

      ws.onclose = (event) => {
        this.clearTimers();
        this.socket = null;
        this.handlers.onClose?.();
        if (event.code === 4001 || event.code === 4003) {
          this.closed = true;
          this.setState("ERROR");
          this.handlers.onError?.("permission_denied");
          finish(false);
          return;
        }
        this.setState("DISCONNECTED");
        if (!settled) {
          finish(false);
        }
        if (!this.closed) {
          this.scheduleReconnect(initVersion);
        }
      };
    });
  }

  private handleMessage(event: MessageEvent) {
    let parsed: { type?: string; payload?: unknown; seq?: number } | null = null;
    try {
      const text =
        typeof event.data === "string"
          ? event.data
          : new TextDecoder().decode(event.data);
      parsed = JSON.parse(text) as { type?: string; payload?: unknown; seq?: number };
    } catch {
      return;
    }
    if (!parsed?.type) return;

    switch (parsed.type) {
      case LORO_WS_MESSAGE.ACK:
        this.handleAck(parsed.seq, parsed.payload);
        break;
      case LORO_WS_MESSAGE.INIT:
        this.handleInitAck();
        for (const bytes of updatesFromPayload(parsed.payload)) {
          this.handlers.onUpdate(bytes, "remote:init");
        }
        break;
      case LORO_WS_MESSAGE.SYNC:
        for (const bytes of updatesFromPayload(parsed.payload)) {
          this.handlers.onUpdate(bytes, "remote:sync");
        }
        break;
      case LORO_WS_MESSAGE.SNAPSHOT: {
        const snap = (parsed.payload as { snapshot?: string })?.snapshot;
        if (snap) {
          const bytes = updatesFromPayload({ updates: [snap] })[0];
          if (bytes?.length) {
            this.handlers.onUpdate(bytes, "remote:snapshot");
          }
        }
        break;
      }
      case LORO_WS_MESSAGE.PONG:
        this.clearPongTimeout();
        break;
      case LORO_WS_MESSAGE.ERROR:
        this.handlers.onError?.(
          String((parsed.payload as { message?: string })?.message ?? "error"),
        );
        break;
      case LORO_WS_MESSAGE.PERMISSION_REVOKED:
        this.setState("ERROR");
        this.handlers.onError?.(
          String((parsed.payload as { reason?: string })?.reason ?? "permission_revoked"),
        );
        break;
      default:
        break;
    }
  }

  private handleAck(seq?: number, payload?: unknown) {
    if (!seq) {
      this.handleInitAck();
      return;
    }
    const ok = (payload as { ok?: boolean })?.ok ?? true;
    if (!ok) {
      const code = (payload as { code?: string })?.code;
      if (code === "permission_denied") {
        this.setState("ERROR");
        this.handlers.onError?.(code);
      }
      return;
    }
    if (this.initAcked) {
      this.setState("IDLE");
    }
  }

  private handleInitAck() {
    if (this.initAcked) return;
    this.initAcked = true;
    this.clearInitTimeout();
    this.setState("SYNCED");
    this.connectDone?.(true);
    setTimeout(() => {
      if (this.state === "SYNCED") this.setState("IDLE");
    }, 2000);
  }

  sendUpdate(
    bytes: Uint8Array,
    fromVersion: LoroVersionJson,
    toVersion: LoroVersionJson,
  ) {
    if (this.closed || bytes.length === 0) return;
    this.pendingUpdates.push({ bytes, fromVersion, toVersion });
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        this.flushPendingNow();
      }, 100);
    }
  }

  sendSnapshot(bytes: Uint8Array) {
    if (this.closed || !bytes.length) return;
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.send(
      makeEnvelope(LORO_WS_MESSAGE.SNAPSHOT, this.projectId, this.clientId, {
        snapshot: bytesToBase64(bytes),
      }),
    );
  }

  private flushPendingNow() {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    if (this.pendingUpdates.length === 0) return;

    const batch = this.pendingUpdates;
    this.pendingUpdates = [];
    const updates = batch.map((u) => u.bytes);
    const fromVersion = batch[0]!.fromVersion;
    const toVersion = batch[batch.length - 1]!.toVersion;
    const seq = this.nextSeq++;

    this.send(
      makeEnvelope(
        LORO_WS_MESSAGE.SYNC,
        this.projectId,
        this.clientId,
        {
          updates: updates.map((b) => bytesToBase64(b)),
          from_version: fromVersion,
          to_version: toVersion,
        },
        seq,
      ),
    );

    this.setState("SYNCING");
  }

  private send(msg: ReturnType<typeof makeEnvelope>) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(msg));
    }
  }

  private startHeartbeat() {
    this.clearHeartbeat();
    this.pingTimer = setInterval(() => {
      this.send(
        makeEnvelope(LORO_WS_MESSAGE.PING, this.projectId, this.clientId, {}),
      );
      this.pongTimer = setTimeout(() => {
        try {
          this.socket?.close();
        } catch {
          /* ignore */
        }
      }, 60_000);
    }, 25_000);
  }

  private startInitTimeout() {
    this.clearInitTimeout();
    this.initTimer = setTimeout(() => {
      try {
        this.socket?.close();
      } catch {
        /* ignore */
      }
    }, 10_000);
  }

  private clearPongTimeout() {
    if (this.pongTimer) {
      clearTimeout(this.pongTimer);
      this.pongTimer = null;
    }
  }

  private clearHeartbeat() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.clearPongTimeout();
  }

  private clearInitTimeout() {
    if (this.initTimer) {
      clearTimeout(this.initTimer);
      this.initTimer = null;
    }
  }

  private clearTimers() {
    this.clearInitTimeout();
    this.clearHeartbeat();
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(initVersion?: VersionVector) {
    if (this.closed || this.reconnectTimer) return;
    const delay = Math.min(30_000, 1000 * 2 ** this.reconnectAttempts);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect(initVersion);
    }, delay);
  }

  disconnect() {
    this.closed = true;
    this.flushPendingNow();
    this.pendingUpdates = [];
    this.clearTimers();
    this.socket?.close();
    this.socket = null;
    this.setState("DISCONNECTED");
  }
}
