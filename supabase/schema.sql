-- =====================================================================
-- RUDRAX ESPORTS — Production Supabase (PostgreSQL) Schema + RLS
-- Apply inside Supabase SQL Editor when switching DATA_BACKEND=supabase
-- =====================================================================

create extension if not exists "pgcrypto";

create type user_role as enum ('PLAYER', 'CAPTAIN', 'SCORER', 'ADMIN', 'SUPER_ADMIN');
create type ingame_role as enum ('RUSHER', 'IGL', 'SNIPER', 'SUPPORT', 'FLEX');
create type tournament_status as enum ('DRAFT', 'OPEN', 'LIVE', 'COMPLETED', 'CANCELLED');
create type tournament_format as enum ('SQUAD', 'DUO', 'SOLO');

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  ign text not null,
  ff_uid text not null unique check (ff_uid ~ '^[0-9]{7,14}$'),
  phone text not null,
  role user_role not null default 'PLAYER',
  in_game_role ingame_role not null default 'RUSHER',
  verified boolean not null default false,
  banned boolean not null default false,
  ban_reason text,
  looking_for_team boolean not null default false,
  bio text not null default '',
  matches_played integer not null default 0,
  kills integer not null default 0,
  booyahs integer not null default 0,
  earnings_inr numeric(12,2) not null default 0,
  win_rate numeric(5,2) not null default 0,
  kd numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tag text not null check (length(tag) between 2 and 4),
  logo_accent text not null default '#FF331F',
  captain_id uuid not null references profiles(id),
  invite_code text not null unique,
  verified boolean not null default false,
  region text not null default 'India',
  created_at timestamptz not null default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  ign text not null,
  ff_uid text not null,
  in_game_role ingame_role not null,
  is_substitute boolean not null default false,
  unique (team_id, ff_uid)
);

create table if not exists tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null,
  tier text not null,
  game text not null default 'Free Fire MAX',
  format tournament_format not null default 'SQUAD',
  status tournament_status not null default 'OPEN',
  entry_fee_inr integer not null default 0 check (entry_fee_inr >= 0),
  prize_pool_inr integer not null default 0 check (prize_pool_inr >= 0),
  max_slots integer not null default 12 check (max_slots between 4 and 48),
  start_at timestamptz not null,
  end_at timestamptz not null,
  cover_image text not null default '/images/tournament-finals.jpg',
  stream_url text not null default '',
  is_live boolean not null default false,
  active_match_number integer not null default 1,
  points_preset jsonb not null,
  rules jsonb not null default '[]'::jsonb,
  maps jsonb not null default '["Bermuda","Purgatory","Kalahari"]'::jsonb,
  prize_breakdown jsonb not null default '[]'::jsonb,
  booyah_banner jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Separate strictly RLS-protected table for Room ID & Password!
create table if not exists tournament_rooms (
  tournament_id uuid primary key references tournaments(id) on delete cascade,
  room_id text not null,
  room_password text not null,
  released boolean not null default false,
  server_region text not null default 'India',
  check_in_note text not null default '',
  released_at timestamptz
);

create table if not exists tournament_registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (tournament_id, team_id)
);

create table if not exists tournament_matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  match_number integer not null,
  map text not null,
  status text not null default 'SCHEDULED',
  results jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  unique (tournament_id, match_number)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  actor_role user_role not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_tournaments_status on tournaments(status);
create index if not exists idx_matches_tournament on tournament_matches(tournament_id);

-- Enable Row Level Security (Least Privilege)
alter table profiles enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table tournaments enable row level security;
alter table tournament_rooms enable row level security;
alter table tournament_registrations enable row level security;
alter table tournament_matches enable row level security;
alter table audit_logs enable row level security;

-- Public read policies (non-sensitive catalog data)
create policy "Public read tournaments" on tournaments for select using (true);
create policy "Public read matches" on tournament_matches for select using (true);
create policy "Public read teams" on teams for select using (true);
create policy "Public read registrations" on tournament_registrations for select using (true);

-- Owner-only read policies
create policy "Users read own profile" on profiles for select using (auth.uid() = id);
create policy "Users update own profile" on profiles for update using (auth.uid() = id);

-- Room ID/Password strictly gated to registered team members (when released) or staff
create policy "Authorized room read" on tournament_rooms for select using (
  exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.role in ('SCORER', 'ADMIN', 'SUPER_ADMIN')
  )
  or (
    released = true and exists (
      select 1 from tournament_registrations tr
      join team_members tm on tm.team_id = tr.team_id
      where tr.tournament_id = tournament_rooms.tournament_id
        and tm.user_id = auth.uid()
    )
  )
);

-- Realtime publication for live points tables & broadcast overlays
alter publication supabase_realtime add table tournaments;
alter publication supabase_realtime add table tournament_matches;
