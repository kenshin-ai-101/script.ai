# Laper platform stack

| Service | Stack | Repo path |
|---------|-------|-----------|
| **Laper-App** | TS · React 19 · Vite · Plate · Loro CRDT | `laper-app/` |
| **Laper-CMS-admin** | JS · React 19 · Vite · shadcn | `laper-cms-admin/` |
| **Laper-backend** | Go · Gin · Supabase REST · Goroutine Pool | `laper-backend/go/` |
| **Laper-backend (dev)** | Node · `@laper/backend-api` | `laper-backend/node-api/` |
| **laper-lorosync** | Node · WebSocket · `@laper/lorosync` | `laper-lorosync/` |
| **Laper-Agent** | Python 3.13 · Google ADK · FastAPI | `laper-agent/` |
| **Laper-Chat** | TS · Bun · Mastra · Hono · ai-sdk | `laper-chat/` |
| **Laper Web (transition)** | Next.js 16 | repo root `src/` |

See [ARCHITECTURE.md](./ARCHITECTURE.md) for monorepo layout and migration status.
