-- Referral invite tracking (referrer → invitee)

alter table public.laper_user_profiles
  add column if not exists referred_by uuid references auth.users (id) on delete set null;

create table if not exists public.laper_referral_records (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references auth.users (id) on delete cascade,
  invitee_user_id uuid not null unique references auth.users (id) on delete cascade,
  invitee_email text,
  invitee_nickname text,
  invited_at timestamptz not null default now()
);

create index if not exists laper_referral_records_referrer_idx
  on public.laper_referral_records (referrer_user_id, invited_at desc);

alter table public.laper_referral_records enable row level security;

create policy laper_referral_records_select on public.laper_referral_records
  for select using (auth.uid() = referrer_user_id);

create policy laper_referral_records_insert on public.laper_referral_records
  for insert with check (auth.uid() = invitee_user_id);
