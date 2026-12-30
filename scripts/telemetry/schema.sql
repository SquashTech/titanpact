-- Paste into the Supabase SQL editor; safe to run again. docs/telemetry.md.
create table if not exists public.runs (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  player_id text not null,
  run_id text not null unique,
  build text not null,
  started_at timestamptz,
  outcome text not null check (outcome in ('win', 'loss', 'abandoned')),
  cycle int not null,
  act_reached int not null,
  encounters_won int not null,
  duration_ms bigint,
  location_ids jsonb,
  drafted jsonb not null,
  roster jsonb,
  companion_type text,
  fights jsonb not null,
  check (octet_length(fights::text) < 200000)
);

alter table public.runs enable row level security;

-- The game holds only the public anon key: it can add rows and read nothing back.
drop policy if exists "game inserts runs" on public.runs;
create policy "game inserts runs" on public.runs for insert to anon with check (true);

-- The campaign: a row an event, so a campaign nobody finishes still says how far it got.
create table if not exists public.campaign_events (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  player_id text not null,
  campaign_id text not null,
  seq int not null,
  build text not null,
  at timestamptz not null,
  kind text not null,
  chapter text,
  chapter_no int,
  area int,
  play_ms bigint not null,
  area_ms bigint not null,
  chapters_cleared int not null,
  party jsonb not null,
  data jsonb not null,
  unique (campaign_id, seq),
  check (octet_length(party::text) + octet_length(data::text) < 20000)
);

alter table public.campaign_events enable row level security;

grant insert on public.campaign_events to anon;
grant select on public.campaign_events to service_role;

drop policy if exists "game inserts campaign events" on public.campaign_events;
create policy "game inserts campaign events" on public.campaign_events for insert to anon with check (true);
