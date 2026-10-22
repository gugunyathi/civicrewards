-- Follow-up to sql/2026-10-22-shadow-councillor-claims.sql, addressing two
-- accepted gaps from that file:
--
-- 1. No identity check on claims. There's no real fix available — the IEC
--    candidate list has no phone/ID data to verify against, and an OTP to a
--    self-provided WhatsApp number would only prove the claimant controls
--    *a* phone number, not that they're really that candidate. What this
--    migration adds instead: a required, logged attestation at claim time
--    (binding statement + timestamp), and a public report channel so a real
--    impersonation gets caught and can be investigated/removed fast rather
--    than silently trusted forever.
-- 2. No edit-after-claim flow. Adds a per-claim edit_token (shown once,
--    right after a successful claim) that lets the claimant update their
--    own bio/photo/contact later without going through Thami by hand.
--
-- Run this once in the Supabase SQL editor for project egzzgezgpwxgwmuipvmf,
-- after sql/2026-10-22-shadow-councillor-claims.sql.

alter table shadow_councillor_claims add column if not exists edit_token text;
alter table shadow_councillor_claims add column if not exists attestation_confirmed_at timestamptz;

-- Backfill any row created before this migration (e.g. a manual
-- end-to-end payment test) so the NOT NULL constraints below don't fail.
-- Not a cryptographically strong token — real claims going forward get
-- one generated with Web Crypto in submitShadowCouncillorClaim; this is
-- only here so a pre-existing test row doesn't block the migration.
update shadow_councillor_claims
set edit_token = md5(random()::text || clock_timestamp()::text),
    attestation_confirmed_at = paid_at
where edit_token is null;

alter table shadow_councillor_claims
  alter column edit_token set not null,
  alter column attestation_confirmed_at set not null;

create unique index if not exists shadow_councillor_claims_edit_token_key
  on shadow_councillor_claims (edit_token);

-- Public, insert-only. Reports are reviewed by Thami directly in the
-- Supabase table editor — same minimal-admin-surface pattern as
-- everything else in this app (no admin UI built for this).
create table if not exists shadow_councillor_claim_reports (
  id            uuid primary key default gen_random_uuid(),
  candidate_id  bigint not null references election_2026_candidates(id) on delete cascade,
  reason        text not null,
  reporter_email text,
  created_at    timestamptz not null default now()
);

alter table shadow_councillor_claim_reports enable row level security;

create policy "Anyone can report a shadow councillor profile"
  on shadow_councillor_claim_reports for insert
  with check (true);

-- No select policy for anon/authenticated on purpose — reports are only
-- readable via the service-role key (Supabase table editor), never by
-- the public or by other claimants.
