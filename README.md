# Laper.ai — Marketing Site (Local Clone)

Local development replica of the [Laper](https://laper.ai) marketing landing page, built with Next.js 16, React 19, Tailwind CSS v4, and Framer Motion.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to `/en` (also `/zh`, `/es`).

### Supabase (login)

Use a **separate Supabase project** for local dev (not the production Laper project). Auth is only for signing in; project/script data stays in the browser unless you opt into a remote API.

1. Copy `.env.example` → `.env.local`.
2. Create a project at [Supabase Dashboard](https://supabase.com/dashboard) → **Settings → API** → copy URL + anon key.
3. Leave `NEXT_PUBLIC_LAPER_API_URL` **unset** so scripts never call production `api.laper.ai`.
4. **Authentication → URL configuration**: Site URL `http://localhost:3000`; add redirect `http://localhost:3000/auth/callback`.
5. Run `npm run check:supabase`, then `npm run dev` → [http://localhost:3000/login](http://localhost:3000/login).

Full checklist is in `.env.example`.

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
