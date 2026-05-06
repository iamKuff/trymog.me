create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text not null default 'new challenger',
  avatar_url text,
  headline text,
  bio text,
  rank_points integer not null default 1200,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  scan_score numeric(5, 2),
  latest_scan_metrics jsonb not null default '{}'::jsonb,
  age_acknowledged_at timestamptz,
  verified_until timestamptz,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guest_sessions (
  id uuid primary key default gen_random_uuid(),
  session_token text not null unique,
  username text not null unique,
  display_name text not null,
  headline text,
  rank_points integer not null default 1200,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  age_acknowledged_at timestamptz,
  verified_until timestamptz,
  scan_score numeric(5, 2),
  latest_scan_metrics jsonb not null default '{}'::jsonb,
  claimed_by uuid references auth.users (id) on delete set null,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scan_reports (
  id uuid primary key default gen_random_uuid(),
  entrant_kind text not null check (entrant_kind in ('guest', 'profile')),
  profile_id uuid references public.profiles (id) on delete cascade,
  guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  overall_score numeric(5, 2) not null,
  verdict text not null,
  metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (
    (entrant_kind = 'profile' and profile_id is not null and guest_session_id is null)
    or (entrant_kind = 'guest' and guest_session_id is not null and profile_id is null)
  )
);

create table if not exists public.match_queue (
  id uuid primary key default gen_random_uuid(),
  entrant_kind text not null check (entrant_kind in ('guest', 'profile')),
  profile_id uuid references public.profiles (id) on delete cascade,
  guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  scan_report_id uuid references public.scan_reports (id) on delete set null,
  desired_mode text not null default 'ranked' check (desired_mode in ('ranked', 'private')),
  status text not null default 'waiting' check (status in ('waiting', 'matched', 'cancelled')),
  match_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.private_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_kind text not null check (host_kind in ('guest', 'profile')),
  host_profile_id uuid references public.profiles (id) on delete cascade,
  host_guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  host_scan_report_id uuid references public.scan_reports (id) on delete set null,
  guest_kind text check (guest_kind in ('guest', 'profile')),
  guest_profile_id uuid references public.profiles (id) on delete cascade,
  guest_guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  guest_scan_report_id uuid references public.scan_reports (id) on delete set null,
  match_id uuid,
  expires_at timestamptz not null default now() + interval '2 hours',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('ranked', 'private')),
  state text not null default 'matched' check (state in ('waiting', 'matched', 'live', 'completed', 'abandoned', 'cancelled')),
  room_code text,
  player_a_kind text not null check (player_a_kind in ('guest', 'profile')),
  player_a_profile_id uuid references public.profiles (id) on delete cascade,
  player_a_guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  player_a_scan_report_id uuid references public.scan_reports (id) on delete set null,
  player_a_label text not null,
  player_a_score numeric(5, 2),
  player_a_rating_before integer not null default 1200,
  player_a_rating_after integer,
  player_a_rating_delta integer not null default 0,
  player_b_kind text not null check (player_b_kind in ('guest', 'profile')),
  player_b_profile_id uuid references public.profiles (id) on delete cascade,
  player_b_guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  player_b_scan_report_id uuid references public.scan_reports (id) on delete set null,
  player_b_label text not null,
  player_b_score numeric(5, 2),
  player_b_rating_before integer not null default 1200,
  player_b_rating_after integer,
  player_b_rating_delta integer not null default 0,
  winner_slot text check (winner_slot in ('a', 'b')),
  summary text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

do $$
begin
  alter table public.match_queue
    add constraint match_queue_match_id_fkey
    foreign key (match_id) references public.matches (id) on delete set null;
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter table public.private_rooms
    add constraint private_rooms_match_id_fkey
    foreign key (match_id) references public.matches (id) on delete set null;
exception
  when duplicate_object then null;
end
$$;

create table if not exists public.match_signals (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_slot text not null check (sender_slot in ('a', 'b')),
  recipient_slot text not null check (recipient_slot in ('a', 'b')),
  signal_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.matches (id) on delete set null,
  reporter_kind text not null check (reporter_kind in ('guest', 'profile')),
  reporter_profile_id uuid references public.profiles (id) on delete cascade,
  reporter_guest_session_id uuid references public.guest_sessions (id) on delete cascade,
  reported_slot text not null check (reported_slot in ('a', 'b')),
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);

create index if not exists profiles_rank_points_idx on public.profiles (rank_points desc);
create index if not exists guest_sessions_rank_points_idx on public.guest_sessions (rank_points desc);
create index if not exists match_queue_status_idx on public.match_queue (status, created_at);
create index if not exists private_rooms_code_idx on public.private_rooms (code);
create index if not exists match_signals_match_idx on public.match_signals (match_id, recipient_slot, id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    new.raw_user_meta_data ->> 'user_name',
    split_part(new.email, '@', 1),
    'challenger' || substr(replace(new.id::text, '-', ''), 1, 6)
  );

  insert into public.profiles (
    id,
    username,
    display_name,
    avatar_url,
    headline
  )
  values (
    new.id,
    lower(regexp_replace(fallback_name, '[^a-zA-Z0-9]+', '', 'g')),
    fallback_name,
    new.raw_user_meta_data ->> 'avatar_url',
    'claimed contender'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
before update on public.profiles
for each row
execute function public.touch_updated_at();

drop trigger if exists guest_sessions_touch_updated_at on public.guest_sessions;
create trigger guest_sessions_touch_updated_at
before update on public.guest_sessions
for each row
execute function public.touch_updated_at();

drop trigger if exists match_queue_touch_updated_at on public.match_queue;
create trigger match_queue_touch_updated_at
before update on public.match_queue
for each row
execute function public.touch_updated_at();

drop trigger if exists private_rooms_touch_updated_at on public.private_rooms;
create trigger private_rooms_touch_updated_at
before update on public.private_rooms
for each row
execute function public.touch_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_profile();

alter table public.profiles enable row level security;
alter table public.guest_sessions enable row level security;
alter table public.scan_reports enable row level security;
alter table public.match_queue enable row level security;
alter table public.private_rooms enable row level security;
alter table public.matches enable row level security;
alter table public.match_signals enable row level security;
alter table public.reports enable row level security;

create policy "profiles are readable by owner"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

create policy "profiles are updatable by owner"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create or replace view public.public_leaderboard
as
select
  'profile-' || p.id::text as id,
  'profile'::text as entrant_kind,
  p.username as handle,
  p.display_name,
  p.rank_points,
  p.wins,
  p.losses,
  p.streak,
  p.scan_score,
  p.headline as tagline
from public.profiles p
where p.age_acknowledged_at is not null

union all

select
  'guest-' || g.id::text as id,
  'guest'::text as entrant_kind,
  g.username as handle,
  g.display_name,
  g.rank_points,
  g.wins,
  g.losses,
  g.streak,
  g.scan_score,
  g.headline as tagline
from public.guest_sessions g
where g.age_acknowledged_at is not null;

grant select on public.public_leaderboard to anon, authenticated;
