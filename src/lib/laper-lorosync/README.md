# laper-lorosync

Script CRDT sync — same stack as production `lorosync.laper.ai`.

| Path | Role |
|------|------|
| `session.ts` | `LoroProjectSession` — IDB cache + optional WebSocket |
| `ws-client.ts` | Production-aligned WebSocket client |
| `protocol.ts` | Message envelopes + URL helpers |
| `tab-broadcast.ts` | Same-browser tab sync |
| `http.ts` | History API stubs (POST to lorosync host) |
| `server/dev-server.mjs` | Local dev server (`npm run dev:lorosync`) |

Dev data: `dev-data/laper-lorosync/` (migrates from legacy `dev-data/lorosync/` on read).

**Auth:** the dev server verifies the browser’s Supabase JWT **locally** (decode `sub` / `exp`, optional `SUPABASE_JWT_SECRET` for signature). It does **not** call `auth.getUser()` on every WebSocket unless you set `LOROSYNC_AUTH_REMOTE=true` (often times out when Supabase is unreachable).
