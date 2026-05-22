# Laper monorepo

Laper 平台 monorepo：官网 + 创造页（过渡期合一于 Next）、共享包、lorosync 与后端 API。

**架构说明：** [ARCHITECTURE.md](./ARCHITECTURE.md) · **技术栈：** [tech-stack.md](./tech-stack.md)

| 子项目 | 目录 |
|--------|------|
| 创造页 App | `laper-app/` |
| 官网 / CMS | `laper-cms-admin/` |
| API 服务 | `laper-backend/` |
| 剧本同步 | `laper-lorosync/` |
| AI Agent | `laper-agent/` |
| Chat | `laper-chat/` |
| 过渡期 Web | 根目录 `src/`（Next.js 16） |

---

## Laper Web（本地开发）

Local development replica of the [Laper](https://laper.ai) site, built with Next.js 16, React 19, Tailwind CSS v4, and Framer Motion.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to `/en` (also `/zh`, `/es`).

### Supabase + app data (login & scripts)

Production and local use the **same client stack**; only backend URLs differ so data stays isolated.

| Layer | Production | Local default (`isolated`) | Local parity (`aligned`) |
|-------|------------|---------------------------|--------------------------|
| Auth | Supabase | Your Supabase project | Your Supabase project |
| Project list | `api.laper.ai` | IndexedDB in this browser | Your staging API URL |
| Script body | Loro + IndexedDB + lorosync WS | Loro + IndexedDB (+ tab sync) | Loro + IndexedDB + your lorosync URL |

1. Copy `.env.example` → `.env.local`.
2. Create a **separate** Supabase project → **Settings → API** → URL + anon key (never production’s project).
3. **Default (`isolated`)**: leave `NEXT_PUBLIC_LAPER_API_URL` unset — projects stay in IndexedDB; scripts still use Loro/IDB like production’s editor.
4. **Parity (`aligned`)**: set `NEXT_PUBLIC_APP_STORAGE_MODE=aligned`, plus staging `NEXT_PUBLIC_LAPER_API_URL` and `NEXT_PUBLIC_LORO_SYNC_URL` (do not use `api.laper.ai` / `lorosync.laper.ai` unless you explicitly allow production data).
5. **Authentication → URL configuration**: Site URL `http://localhost:3000`; redirect `http://localhost:3000/auth/callback`.
6. Run `npm run check:supabase` and `npm run check:app-storage`, then `npm run dev` → [http://localhost:3000/login](http://localhost:3000/login).

Details: `.env.example`, `src/lib/app-storage/config.ts`.

### Built-in Laper API (local companion server)

This repo includes a **minimal `api.laper.ai`-compatible backend** at `/api/v1/*`, backed by **your Supabase Postgres** (not production).

1. Run SQL in `supabase/migrations/20260520000000_laper_api.sql` (see `supabase/README.md`).
2. In `.env.local`:

   ```bash
   NEXT_PUBLIC_APP_STORAGE_MODE=aligned
   NEXT_PUBLIC_LAPER_API_URL=http://localhost:3000
   ```

3. `npm run dev` — project list, trash, credits, community, and design tabs call `http://localhost:3000/api/v1/...` with your Supabase JWT.

Implementation: `laper-backend/node-api/` (`@laper/backend-api`), route `src/app/api/v1/[...path]/route.ts`.

### Local lorosync (cross-browser script sync)

Production stores script CRDT updates on `lorosync.laper.ai`. For local dev, run the minimal server in this repo:

```bash
# .env.local
NEXT_PUBLIC_LORO_SYNC_URL=ws://127.0.0.1:8787

# two terminals
npm run dev:lorosync   # ws://127.0.0.1:8787 — see laper-lorosync/
npm run dev
```

Sign in with the same Supabase account in each browser; open the same project. Script bodies sync over WebSocket (IndexedDB remains the local cache).

## Stack (this repo)

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS v4 + design tokens from laper.ai |
| Background | Canvas waves (vertical lines + mouse interaction) |
| WebGL (buttons) | Three.js prismatic burst on CTA buttons |
| Motion | Framer Motion |
| Icons | Lucide React |

## Stack (production laper.ai — from reverse engineering)

| Layer | Technology |
|-------|------------|
| Frontend | Vite + React SPA (code-split chunks) |
| Styling | Tailwind CSS v4, Montserrat |
| Realtime | Loro CRDT (WASM) |
| Auth | Supabase (Google OAuth) |
| Assets | Cloudflare Images, Cloudflare R2 |
| Analytics | Google Analytics, Mixpanel, Datafa.st |
| i18n | Locale in `NEXT_LOCALE` cookie (URLs match production: no `/en` or `/zh` prefix) |

## Project structure

```
src/
  app/[locale]/  # internal rewrite from /pricing etc.; cookie picks en | zh | es
  app/auth/      # OAuth callback
  components/waves/  # Page background (canvas)
  i18n/ + messages/  # Dictionaries
  lib/supabase/      # Auth clients
```

## Parity vs laper.ai

| Module | Status |
|--------|--------|
| Waves page background | ✓ `PageWaves` on home |
| Supabase / Google login | ✓ wired (needs `.env.local`) |
| App (editor shell) | ✓ `/app` mock screenplay editor |
| i18n (en / zh / es) | ✓ middleware + message files |
| Pricing / docs / blog | ✓ localized sub-pages |

Hero still uses the official watercolor **video** over the waves layer (matches marketing site). Production editor (Loro CRDT, full modules) is not ported — only a UI shell.
