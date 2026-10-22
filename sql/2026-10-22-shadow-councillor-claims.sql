-- Shadow Councillor profiles: any 2026 election candidate (see
-- election_2026_candidates, sql/2026-10-21-election-2026-candidates.sql)
-- can claim their own public profile for a once-off R20 payment via
-- Paystack. Payment verification IS the gate — there's no manual
-- approval step like civicrewards_councillors. One claim per candidate
-- (unique constraint): first successfully-verified payment wins.
--
-- Known gap, accepted for v1: nothing here verifies the claimant is
-- actually that candidate — R20 buys the profile slot for whoever pays
-- first. No edit-after-claim flow yet either; changes go through Thami by
-- hand for now, same deliberate-gap pattern as civicrewards_councillors.
--
-- Run this once in the Supabase SQL editor for project egzzgezgpwxgwmuipvmf,
-- no seed/import script needed — rows are created directly by
-- submitShadowCouncillorClaim after a verified payment.

create table if not exists shadow_councillor_claims (
  id                 uuid primary key default gen_random_uuid(),
  candidate_id       bigint not null unique references election_2026_candidates(id) on delete cascade,
  full_name          text not null,
  phone_number       text,
  email              text,
  whatsapp_number    text,
  photo_url          text,
  bio                text,
  payment_reference  text not null unique,
  payment_amount_zar numeric not null,
  paid_at            timestamptz not null,
  created_at         timestamptz not null default now()
);

alter table shadow_councillor_claims enable row level security;

-- Public, read-only — a claimed profile is meant to be seen on the
-- candidate's ward page, same as an approved civicrewards_councillors
-- profile. No insert/update/delete policy for anon/authenticated on
-- purpose: writes only happen via submitShadowCouncillorClaim, which
-- verifies the Paystack payment server-side (with the service-role key)
-- before writing anything.
create policy "Anyone can read claimed shadow councillor profiles"
  on shadow_councillor_claims for select
  using (true);
