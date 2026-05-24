-- Laper companion API schema (run in your local Supabase project SQL editor or via CLI)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Projects (metadata only; script body stays in Loro / IndexedDB client-side)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled screenplay',
  description text not null default '',
  visibility text not null default 'private'
    check (visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  last_opened_at timestamptz
);

create index if not exists laper_projects_user_id_idx
  on public.laper_projects (user_id);

create index if not exists laper_projects_user_active_idx
  on public.laper_projects (user_id, updated_at desc)
  where deleted_at is null;

create index if not exists laper_projects_public_idx
  on public.laper_projects (visibility, updated_at desc)
  where deleted_at is null and visibility = 'public';

-- ---------------------------------------------------------------------------
-- User profiles (credits, referral)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  credit_balance integer not null default 100,
  referral_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.laper_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount integer not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists laper_credit_ledger_user_idx
  on public.laper_credit_ledger (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Community
-- ---------------------------------------------------------------------------
create table if not exists public.laper_community_likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.laper_projects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create table if not exists public.laper_community_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.laper_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists laper_community_comments_project_idx
  on public.laper_community_comments (project_id, created_at desc);

create table if not exists public.laper_community_views (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.laper_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists laper_community_views_project_idx
  on public.laper_community_views (project_id, created_at desc);

create table if not exists public.laper_community_copies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.laper_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists laper_community_copies_project_idx
  on public.laper_community_copies (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- AI design tasks (stub records for the Design tab)
-- ---------------------------------------------------------------------------
create table if not exists public.laper_design_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text,
  status text not null default 'completed',
  preview_url text,
  title text,
  created_at timestamptz not null default now()
);

create index if not exists laper_design_tasks_user_idx
  on public.laper_design_tasks (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.laper_projects enable row level security;
alter table public.laper_user_profiles enable row level security;
alter table public.laper_credit_ledger enable row level security;
alter table public.laper_community_likes enable row level security;
alter table public.laper_community_comments enable row level security;
alter table public.laper_community_views enable row level security;
alter table public.laper_community_copies enable row level security;
alter table public.laper_design_tasks enable row level security;

-- Projects: owner full access; anyone can read public non-deleted
create policy laper_projects_select on public.laper_projects
  for select using (
    auth.uid() = user_id
    or (visibility = 'public' and deleted_at is null)
  );

create policy laper_projects_insert on public.laper_projects
  for insert with check (auth.uid() = user_id);

create policy laper_projects_update on public.laper_projects
  for update using (auth.uid() = user_id);

create policy laper_projects_delete on public.laper_projects
  for delete using (auth.uid() = user_id);

create policy laper_profiles_select on public.laper_user_profiles
  for select using (auth.uid() = user_id);

create policy laper_profiles_insert on public.laper_user_profiles
  for insert with check (auth.uid() = user_id);

create policy laper_profiles_update on public.laper_user_profiles
  for update using (auth.uid() = user_id);

create policy laper_ledger_select on public.laper_credit_ledger
  for select using (auth.uid() = user_id);

create policy laper_ledger_insert on public.laper_credit_ledger
  for insert with check (auth.uid() = user_id);

create policy laper_likes_select on public.laper_community_likes
  for select using (true);

create policy laper_likes_mutate on public.laper_community_likes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy laper_comments_select on public.laper_community_comments
  for select using (true);

create policy laper_comments_insert on public.laper_community_comments
  for insert with check (auth.uid() = user_id);

create policy laper_comments_delete on public.laper_community_comments
  for delete using (auth.uid() = user_id);

create policy laper_views_select on public.laper_community_views
  for select using (true);

create policy laper_views_insert on public.laper_community_views
  for insert with check (auth.uid() = user_id);

create policy laper_copies_select on public.laper_community_copies
  for select using (true);

create policy laper_copies_insert on public.laper_community_copies
  for insert with check (auth.uid() = user_id);

create policy laper_design_select on public.laper_design_tasks
  for select using (auth.uid() = user_id);

create policy laper_design_insert on public.laper_design_tasks
  for insert with check (auth.uid() = user_id);

create policy laper_design_update on public.laper_design_tasks
  for update using (auth.uid() = user_id);

create policy laper_design_delete on public.laper_design_tasks
  for delete using (auth.uid() = user_id);
