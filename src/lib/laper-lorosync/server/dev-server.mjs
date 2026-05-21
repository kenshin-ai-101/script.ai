/**
 * Minimal local lorosync dev server (production-aligned WebSocket protocol).
 *
 *   npm run dev:lorosync
 *   ws://127.0.0.1:8787/sync?token=<supabase_jwt>&project_id=<id>
 */

import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { WebSocketServer } from "ws";

import { verifySupabaseJwtLocal } from "./verify-supabase-jwt.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../../..");
const ENV_PATH = path.resolve(ROOT, ".env.local");
const DATA_DIR = path.resolve(ROOT, "dev-data", "laper-lorosync");
const LEGACY_DATA_DIR = path.resolve(ROOT, "dev-data", "lorosync");
const PORT = Number(process.env.LOROSYNC_PORT || 8787);
const HOST = process.env.LOROSYNC_HOST || "0.0.0.0";

const MSG = {
  INIT: "init",
  SYNC: "sync",
  SNAPSHOT: "snapshot",
  PING: "ping",
  PONG: "pong",
  ACK: "ack",
  ERROR: "error",
};

function parseEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

async function loadEnv() {
  try {
    return parseEnv(await fs.readFile(ENV_PATH, "utf8"));
  } catch {
    console.error("Missing .env.local — copy from .env.example");
    process.exit(1);
  }
}

function makeEnvelope(type, projectId, clientId, payload, seq) {
  const msg = {
    type,
    project_id: projectId,
    client_id: clientId,
    payload,
    timestamp: Date.now(),
  };
  if (typeof seq === "number" && seq > 0) msg.seq = seq;
  return msg;
}

function sendJson(ws, envelope) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(envelope));
  }
}

/** @type {Map<string, Set<import('ws').WebSocket>>} */
const rooms = new Map();

function getRoom(projectId) {
  let room = rooms.get(projectId);
  if (!room) {
    room = new Set();
    rooms.set(projectId, room);
  }
  return room;
}

function projectPath(projectId, dataDir) {
  const safe = projectId.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(dataDir, `${safe}.json`);
}

async function readStoreFile(filePath) {
  const raw = await fs.readFile(filePath, "utf8");
  const parsed = JSON.parse(raw);
  return {
    updates: Array.isArray(parsed.updates) ? parsed.updates : [],
    snapshot: typeof parsed.snapshot === "string" ? parsed.snapshot : null,
    updatedAt: parsed.updatedAt ?? 0,
  };
}

async function loadProject(projectId) {
  const primary = projectPath(projectId, DATA_DIR);
  try {
    return await readStoreFile(primary);
  } catch {
    const legacy = projectPath(projectId, LEGACY_DATA_DIR);
    try {
      const store = await readStoreFile(legacy);
      await saveProject(projectId, store);
      return store;
    } catch {
      return { updates: [], snapshot: null, updatedAt: 0 };
    }
  }
}

async function saveProject(projectId, store) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    projectPath(projectId, DATA_DIR),
    JSON.stringify(store, null, 2),
    "utf8",
  );
}

function broadcast(projectId, sender, envelope) {
  const room = rooms.get(projectId);
  if (!room) return;
  const text = JSON.stringify(envelope);
  for (const peer of room) {
    if (peer === sender || peer.readyState !== peer.OPEN) continue;
    peer.send(text);
  }
}

async function sendInit(ws, projectId) {
  const store = await loadProject(projectId);
  sendJson(
    ws,
    makeEnvelope(MSG.INIT, projectId, "laper-lorosync-dev", {
      updates: [...store.updates],
    }),
  );
  if (store.snapshot) {
    sendJson(
      ws,
      makeEnvelope(MSG.SNAPSHOT, projectId, "laper-lorosync-dev", {
        snapshot: store.snapshot,
      }),
    );
  }
}

async function handleSync(ws, projectId, msg) {
  const incoming = msg.payload?.updates;
  if (Array.isArray(incoming) && incoming.length > 0) {
    const store = await loadProject(projectId);
    for (const u of incoming) {
      if (typeof u === "string" && u.length > 0) store.updates.push(u);
    }
    store.updatedAt = Date.now();
    await saveProject(projectId, store);
    console.log(
      `[lorosync] sync project=${projectId} +${incoming.length} update(s) → ${store.updates.length} total`,
    );
    broadcast(projectId, ws, msg);
  }
  if (typeof msg.seq === "number" && msg.seq > 0) {
    sendJson(
      ws,
      makeEnvelope(
        MSG.ACK,
        projectId,
        msg.client_id || "laper-lorosync-dev",
        { ok: true },
        msg.seq,
      ),
    );
  }
}

async function handleSnapshot(ws, projectId, msg) {
  const snap = msg.payload?.snapshot;
  if (typeof snap === "string" && snap.length > 0) {
    const store = await loadProject(projectId);
    store.snapshot = snap;
    store.updatedAt = Date.now();
    await saveProject(projectId, store);
    console.log(
      `[lorosync] snapshot project=${projectId} (${snap.length} b64 chars)`,
    );
    broadcast(projectId, ws, msg);
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function main() {
  const env = await loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error(
      "laper-lorosync needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const jwtSecret = env.SUPABASE_JWT_SECRET || env.JWT_SECRET || "";
  const authRemote = env.LOROSYNC_AUTH_REMOTE === "true";
  const localJwtOpts = { supabaseUrl, jwtSecret: jwtSecret || undefined };

  async function verifyTokenRemote(token) {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user;
  }

  async function verifyToken(token) {
    const local = verifySupabaseJwtLocal(token, localJwtOpts);
    if (local.ok) return local.user;

    if (!authRemote) {
      return null;
    }

    try {
      return await verifyTokenRemote(token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[lorosync] remote auth failed (${msg}); rejecting token`);
      return null;
    }
  }

  const wss = new WebSocketServer({ noServer: true });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
      });
      res.end();
      return;
    }

    if (req.method === "POST" && url.pathname.startsWith("/api/v1/loro/history/")) {
      const auth = req.headers.authorization || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      const user = token ? await verifyToken(token) : null;
      if (!user) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Unauthorized" }));
        return;
      }
      await readBody(req);
      res.writeHead(200, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      });
      if (url.pathname.endsWith("/list")) {
        res.end(JSON.stringify({ versions: [] }));
      } else {
        res.end(JSON.stringify({ ok: true }));
      }
      return;
    }

    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, service: "laper-lorosync-dev" }));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    if (url.pathname !== "/sync") {
      socket.destroy();
      return;
    }
    console.log(
      `[lorosync] upgrade project=${url.searchParams.get("project_id") ?? "?"}`,
    );
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    const token = url.searchParams.get("token");
    const projectId = url.searchParams.get("project_id");

    if (!token || !projectId) {
      ws.close(4001, "missing_params");
      return;
    }

    const user = await verifyToken(token);
    if (!user) {
      const hint = verifySupabaseJwtLocal(token, localJwtOpts);
      console.warn(
        `[lorosync] auth failed project=${projectId} (${hint.ok ? "unknown" : hint.reason})`,
      );
      ws.close(4001, "permission_denied");
      return;
    }

    ws._loro = { projectId, userId: user.id, clientId: null };
    getRoom(projectId).add(ws);
    console.log(`[lorosync] connect user=${user.id.slice(0, 8)}… project=${projectId}`);

    ws.on("message", (raw) => {
      let msg;
      try {
        const text = typeof raw === "string" ? raw : raw.toString("utf8");
        msg = JSON.parse(text);
      } catch {
        return;
      }
      if (!msg?.type || msg.project_id !== projectId) return;

      switch (msg.type) {
        case MSG.INIT:
          ws._loro.clientId = msg.client_id || null;
          void sendInit(ws, projectId);
          break;
        case MSG.SYNC:
          void handleSync(ws, projectId, msg);
          break;
        case MSG.SNAPSHOT:
          void handleSnapshot(ws, projectId, msg);
          break;
        case MSG.PING:
          sendJson(
            ws,
            makeEnvelope(MSG.PONG, projectId, msg.client_id || "laper-lorosync-dev", {}),
          );
          break;
        default:
          break;
      }
    });

    ws.on("close", () => {
      const room = rooms.get(projectId);
      room?.delete(ws);
      if (room?.size === 0) rooms.delete(projectId);
    });
  });

  await fs.mkdir(DATA_DIR, { recursive: true });

  server.listen(PORT, HOST, () => {
    console.log(
      `laper-lorosync dev  ws://127.0.0.1:${PORT}/sync (listening on ${HOST}:${PORT})`,
    );
    console.log(`  data: ${DATA_DIR}`);
    console.log(`  set NEXT_PUBLIC_LORO_SYNC_URL=ws://127.0.0.1:${PORT}`);
    console.log(
      `  auth: local JWT decode${jwtSecret ? " + HS256 verify" : ""} (no Supabase round-trip)`,
    );
    if (authRemote) {
      console.log("  auth: LOROSYNC_AUTH_REMOTE=true will also try auth.getUser()");
    }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
