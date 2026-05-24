# Laper-Chat (local production parity)

Local **Mastra + `/v1/*`** chat service that mirrors production `https://chat.laper.ai` without the production server repo.

| Layer | Production | Local (`laper-chat`) |
|-------|------------|----------------------|
| Runtime | Mastra Server | Mastra + Hono (`@mastra/hono`) |
| Agent | `script-agent` | Same id + production instructions (`script-agent.instructions.md`) |
| Chat API | `POST /v1/chat` (AI SDK stream) | Same |
| Auth | Supabase JWT | `SUPABASE_JWT_SECRET` local verify |
| Sessions | Supabase Postgres | Supabase when `SUPABASE_SERVICE_ROLE_KEY` set **and** `project_id` is a remote UUID; local projects (`local_*`) use `dev-data/laper-chat/` JSON |
| Screenplay tools | Browser `onToolCall` | Same (via `@laper/agent`) |
| Workspace tools | S3 per session | `dev-data/laper-chat/workspace/...` |
| Quota | `get_chat_quota` | Same tiers (env `LAPER_CHAT_DEV_TIER`) |

## Quick start

1. Root `.env.local` (same as Next + lorosync):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_JWT_SECRET=your-jwt-secret   # Dashboard → API → JWT Secret (HS256 legacy; optional if project uses JWT Signing Keys)
NEXT_PUBLIC_SUPABASE_URL=...          # Required for ES256 user tokens (JWKS at /auth/v1/.well-known/jwks.json)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # optional — persist sessions in Supabase
DEEPSEEK_API_KEY=your-key
```

2. Point the web app at local chat:

```bash
NEXT_PUBLIC_LAPER_CHAT_URL=http://127.0.0.1:8090
```

3. Run (two terminals):

```bash
npm run dev:chat   # port 8090
npm run dev        # Next on :3000
```

4. Sign in on localhost, open a project, use **Laper AI**.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev:chat` | Mastra + `/v1` (from repo root) |
| `npm run dev:agent` | Alias of `dev:chat` |
| `npm run typecheck -w laper-chat` | Typecheck |
| `npm run sync:instructions -w laper-chat` | Pull `script-agent` instructions from production `/api/agents` |

## Optional env

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` / `LAPER_CHAT_PORT` | `8090` | Listen port |
| `DEEPSEEK_BASE_URL` | `https://api.deepseek.com` | LLM API |
| `DEEPSEEK_MODEL` | `deepseek-chat` | Model id |
| `LAPER_CHAT_DEV_TIER` | `senior` | `junior` / `senior` / `master` quota |
| `SUPABASE_SERVICE_ROLE_KEY` | _(unset)_ | When set with `NEXT_PUBLIC_SUPABASE_URL`, sessions/messages/usage use Supabase |
| `LAPER_CHAT_AGENTS_URL` | `https://chat.laper.ai/api/agents` | Override for `sync:instructions` |

## Endpoints

- `GET /health` — `{ success: true }`
- `GET /api/agents` — Mastra agent catalog (like production landing page)
- `POST /v1/sessions`, `GET /v1/sessions`, … — same contract as `@laper/agent` client
- `POST /v1/chat` — streaming copilot (client-side screenplay tools)
- `GET /v1/usage/me` — monthly usage snapshot

## Supabase tables (optional)

Run `supabase/migrations/20260523000000_laper_chat.sql` in your dev project SQL Editor (or `supabase db push`).

| Table | Purpose |
|-------|---------|
| `laper_chat_sessions` | Per user × project chat threads |
| `laper_chat_messages` | UIMessage parts (`content` jsonb) |
| `laper_chat_usage` | Monthly round counter |

Without `SUPABASE_SERVICE_ROLE_KEY`, the server falls back to file storage:

```
dev-data/laper-chat/
  sessions.json
  messages/<sessionId>.json
  usage.json
  workspace/<userId>/<projectId>/<sessionId>/   # uploaded files for read_file
```

## Production instructions

`src/mastra/agents/script-agent.instructions.md` is synced from production. Refresh:

```bash
npm run sync:instructions -w laper-chat
```

`POST /v1/chat` and Mastra `script-agent` both read this file (not the shortened `@laper/agent` prompt).

## vs `laper-agent` dev server

`laper-agent/src/server` is a minimal Hono stub. **`dev:chat` replaces it** for local work: use Mastra, JWT, persistence, workspace + quota tools.

To hit production chat instead, unset `NEXT_PUBLIC_LAPER_CHAT_URL` (defaults to `https://chat.laper.ai`).
