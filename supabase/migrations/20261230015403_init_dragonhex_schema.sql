-- =====================================================================
-- DRAGONHEX ESPORTS — Production Supabase (PostgreSQL) Schema + RLS
-- Paste and run inside Supabase SQL Editor, then set DATA_BACKEND=supabase
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PRIMARY SERVER-SIDE APPLICATION STATE (RLS LOCKED — SERVICE ROLE ONLY)
-- Stores users, sessions, teams, tournaments, scrims, Champion Rush,
-- POV submissions, host chat, voice channels/messages, audit logs,
-- and OBS overlay visibility/replay state with optimistic version locking.
-- Zero public policies = completely inaccessible from anon/browser keys.
-- ---------------------------------------------------------------------
create table if not exists app_state (
  id text primary key,
  data jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

-- No public SELECT/INSERT/UPDATE/DELETE policies intentionally.
-- Only the Next.js backend using SUPABASE_SERVICE_ROLE_KEY can access app_state.

-- ---------------------------------------------------------------------
-- 2. OPTIONAL NORMALIZED REFERENCE TABLES (FUTURE MIGRATION / ANALYTICS)
-- ---------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('PLAYER', 'CAPTAIN', 'SCORER', 'ADMIN', 'SUPER_ADMIN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ingame_role as enum ('RUSHER', 'IGL', 'SNIPER', 'SUPPORT', 'FLEX');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tournament_status as enum ('DRAFT', 'OPEN', 'LIVE', 'COMPLETED', 'CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tournament_format as enum ('SQUAD', 'DUO', 'SOLO');
exception when duplicate_object then null; end $$;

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
  logo_accent text not null default '#7759c2',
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

create index if not exists idx_tournaments_status on tournaments(status);
create index if not exists idx_matches_tournament on tournament_matches(tournament_id);

alter table profiles enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table tournaments enable row level security;
alter table tournament_rooms enable row level security;
alter table tournament_registrations enable row level security;
alter table tournament_matches enable row level security;
alter table audit_logs enable row level security;
