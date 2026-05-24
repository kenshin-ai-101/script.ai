-- AI generation tasks (location scouting, etc.)

create table if not exists public.laper_gen_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_type text not null,
  project_id text,
  entity_type text,
  entity_id text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'succeeded', 'failed')),
  result_url text,
  created_at timestamptz not null default now()
);

create index if not exists laper_gen_tasks_user_idx
  on public.laper_gen_tasks (user_id, created_at desc);

create index if not exists laper_gen_tasks_entity_idx
  on public.laper_gen_tasks (user_id, project_id, entity_id, created_at desc);

alter table public.laper_gen_tasks enable row level security;

create policy laper_gen_tasks_select on public.laper_gen_tasks
  for select using (auth.uid() = user_id);

create policy laper_gen_tasks_insert on public.laper_gen_tasks
  for insert with check (auth.uid() = user_id);

create policy laper_gen_tasks_update on public.laper_gen_tasks
  for update using (auth.uid() = user_id);

create policy laper_gen_tasks_delete on public.laper_gen_tasks
  for delete using (auth.uid() = user_id);
