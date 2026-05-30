-- Project collaboration: link access mode + invited members

alter table public.laper_projects
  add column if not exists collab_access_mode text not null default 'ANYONE_CAN_VIEW'
    check (collab_access_mode in ('ANYONE_CAN_VIEW', 'ANYONE_CAN_EDIT', 'INVITED_ONLY'));

alter table public.laper_projects
  add column if not exists collab_viewer_can_export boolean not null default false;

create table if not exists public.laper_project_members (
  project_id uuid not null references public.laper_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('ADMIN', 'EDITOR', 'VIEWER')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index if not exists laper_project_members_user_idx
  on public.laper_project_members (user_id);
