-- Laper Chat (chat.laper.ai) — sessions, messages, monthly usage
-- Run in your dev Supabase project (SQL Editor or supabase db push).

-- ---------------------------------------------------------------------------
-- Chat sessions (per user × project)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null,
  title text not null default 'Screenwriting copilot',
  title_source text not null default 'auto',
  model text not null default 'deepseek-chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists laper_chat_sessions_user_project_idx
  on public.laper_chat_sessions (user_id, project_id, updated_at desc)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Chat messages (UIMessage parts stored in content jsonb)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.laper_chat_sessions (id) on delete cascade,
  role text not null check (role in ('system', 'user', 'assistant', 'tool')),
  content jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  tokens_input integer,
  tokens_output integer,
  tokens_cached integer,
  cost_usd numeric
);

create index if not exists laper_chat_messages_session_idx
  on public.laper_chat_messages (session_id, created_at asc);

-- ---------------------------------------------------------------------------
-- Monthly chat round counter (1 user message = 1 round)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_chat_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, period)
);

-- ---------------------------------------------------------------------------
-- Row Level Security (client reads via user JWT; laper-chat uses service role)
-- ---------------------------------------------------------------------------
alter table public.laper_chat_sessions enable row level security;
alter table public.laper_chat_messages enable row level security;
alter table public.laper_chat_usage enable row level security;

create policy laper_chat_sessions_select on public.laper_chat_sessions
  for select using (auth.uid() = user_id and deleted_at is null);

create policy laper_chat_sessions_insert on public.laper_chat_sessions
  for insert with check (auth.uid() = user_id);

create policy laper_chat_sessions_update on public.laper_chat_sessions
  for update using (auth.uid() = user_id);

create policy laper_chat_messages_select on public.laper_chat_messages
  for select using (
    exists (
      select 1 from public.laper_chat_sessions s
      where s.id = session_id and s.user_id = auth.uid() and s.deleted_at is null
    )
  );

create policy laper_chat_messages_insert on public.laper_chat_messages
  for insert with check (
    exists (
      select 1 from public.laper_chat_sessions s
      where s.id = session_id and s.user_id = auth.uid() and s.deleted_at is null
    )
  );

create policy laper_chat_usage_select on public.laper_chat_usage
  for select using (auth.uid() = user_id);
