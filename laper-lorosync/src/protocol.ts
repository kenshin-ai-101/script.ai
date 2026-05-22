import type { VersionVector } from "loro-crdt";

import { assertBackendUrlSafe } from "@laper/shared/app-storage";

/** JSON version map exchanged with lorosync.laper.ai (production WorkerSyncClient). */
export type LoroVersionJson = Record<string, number>;

export const LORO_WS_MESSAGE = {
  INIT: "init",
  SYNC: "sync",
  SNAPSHOT: "snapshot",
  PING: "ping",
  PONG: "pong",
  ACK: "ack",
  ERROR: "error",
  PERMISSION_REVOKED: "permission_revoked",
} as const;

export type LoroWsEnvelope = {
  type: string;
  project_id: string;
  client_id: string;
  payload?: unknown;
  timestamp: number;
  seq?: number;
};

export function loroSyncBaseUrl() {
  const url = process.env.NEXT_PUBLIC_LORO_SYNC_URL?.trim();
  if (!url) {
    throw new Error("NEXT_PUBLIC_LORO_SYNC_URL is not set");
  }
  const normalized = url.replace(/\/$/, "");
  assertBackendUrlSafe(normalized, "NEXT_PUBLIC_LORO_SYNC_URL");
  return normalized;
}

export function loroHttpBaseUrl() {
  return loroSyncBaseUrl()
    .replace(/^wss:\/\//, "https://")
    .replace(/^ws:\/\//, "http://");
}

export function newClientId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function versionToJson(vv: VersionVector): LoroVersionJson {
  try {
    const raw = vv.toJSON();
    const out: LoroVersionJson = {};
    if (raw instanceof Map) {
      for (const [k, val] of raw.entries()) {
        out[String(k)] = Number(val);
      }
    } else if (raw && typeof raw === "object") {
      for (const [k, val] of Object.entries(raw)) {
        out[k] = Number(val);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export function base64ToBytes(encoded: string): Uint8Array {
  const binary = atob(encoded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function updatesFromPayload(payload: unknown): Uint8Array[] {
  if (!payload || typeof payload !== "object") return [];
  const updates = (payload as { updates?: string[] }).updates;
  if (!Array.isArray(updates)) return [];
  return updates.map((u) => base64ToBytes(u)).filter((b) => b.length > 0);
}

export function makeEnvelope(
  type: string,
  projectId: string,
  clientId: string,
  payload: unknown,
  seq?: number,
): LoroWsEnvelope {
  const msg: LoroWsEnvelope = {
    type,
    project_id: projectId,
    client_id: clientId,
    payload,
    timestamp: Date.now(),
  };
  if (typeof seq === "number" && seq > 0) {
    msg.seq = seq;
  }
  return msg;
}
