# Laper API database (local Supabase)

The built-in companion API (`/api/v1/*` in this Next.js app) stores **project metadata** in your Supabase Postgres. Script bodies still use Loro + IndexedDB on the client.

## Setup

1. Create a **dev-only** Supabase project (not production Laper).
2. Copy `.env.example` → `.env.local` with URL + anon key.
3. In Supabase Dashboard → **SQL Editor**, run the migration:

   `supabase/migrations/20260520000000_laper_api.sql`  
   `supabase/migrations/20260523000000_laper_chat.sql` (local `laper-chat` sessions)

4. Point the frontend at this app’s API:

   ```bash
   NEXT_PUBLIC_APP_STORAGE_MODE=aligned
   NEXT_PUBLIC_LAPER_API_URL=http://localhost:3000
   ```

5. `npm run dev` → sign in → `/app/all_projects`

## Verify

```bash
npm run check:supabase
npm run check:app-storage
```

## Tables

| Table | Purpose |
|-------|---------|
| `laper_projects` | Titles, descriptions, trash, recents |
| `laper_user_profiles` | Credits + referral code |
| `laper_credit_ledger` | Credit history |
| `laper_community_*` | Likes & comments on public projects |
| `laper_design_tasks` | Design tab task list |
| `laper_chat_sessions` | Chat copilot sessions (`laper-chat` / `chat.laper.ai`) |
| `laper_chat_messages` | Chat message history (UIMessage parts in `content`) |
| `laper_chat_usage` | Monthly chat round counter per user |

Row Level Security uses the user’s JWT (`Authorization: Bearer …`).
