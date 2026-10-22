-- 2026 local government election candidates, nationwide (all 215 municipalities,
-- 4 485 wards). Scraped from electai.co.za's published pages, which source it
-- from the IEC's certified candidate list of 16 September 2026. Public data,
-- same information the IEC itself publishes.
--
-- Deliberately separate from civicrewards_councillors / the WARDS_BY_MUNICIPALITY
-- directory in src/lib/wardDirectory.ts — those are 2021-term SITTING councillors
-- for the 9 metros CivicRewards already covers. This is 2026-election CANDIDATES
-- (pre-election, from the certified list) for every municipality in the country.
-- Do not merge the two until after the 4 Nov 2026 election produces real results.
--
-- Run this once in the Supabase SQL editor for project egzzgezgpwxgwmuipvmf,
-- then run scripts/import-election-2026-candidates.mjs to load the data.

create table if not exists election_2026_municipalities (
  slug           text primary key,
  name           text not null,
  province       text,
  ward_count     integer not null default 0,
  source_url     text,
  created_at     timestamptz not null default now()
);

create table if not exists election_2026_candidates (
  id              bigint generated always as identity primary key,
  municipality_slug text not null references election_2026_municipalities(slug) on delete cascade,
  ward_number     text not null,
  areas           text,
  candidate_name  text not null,
  candidate_age   integer,
  party           text not null,
  created_at      timestamptz not null default now()
);

create index if not exists election_2026_candidates_ward_idx
  on election_2026_candidates (municipality_slug, ward_number);

create index if not exists election_2026_candidates_party_idx
  on election_2026_candidates (party);

alter table election_2026_municipalities enable row level security;
alter table election_2026_candidates enable row level security;

-- Public, read-only. This is published IEC candidate data — same information
-- the source site shows to anyone, no auth gate needed. No insert/update/delete
-- policy exists for anon/authenticated on purpose: writes only happen via the
-- service-role import script.
create policy "Anyone can read 2026 election municipalities"
  on election_2026_municipalities for select
  using (true);

create policy "Anyone can read 2026 election candidates"
  on election_2026_candidates for select
  using (true);
