// Loads scripts/.data/election-2026-candidates.json (produced by
// scrape-electai-candidates.py) into election_2026_municipalities and
// election_2026_candidates.
//
// Run this AFTER sql/2026-10-21-election-2026-candidates.sql has been applied
// in the Supabase SQL editor for project egzzgezgpwxgwmuipvmf — this script
// only inserts rows, it doesn't create the tables.
//
// Idempotent: deletes any existing rows for a municipality before
// re-inserting, so re-running after a fresh scrape (e.g. once the IEC
// publishes final results post-4 Nov) replaces cleanly rather than
// duplicating.
//
// Usage: node scripts/import-election-2026-candidates.mjs
// Reads VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function loadEnvLocal() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const env = {};
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match) env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
  return env;
}

const env = loadEnvLocal();
const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DATA_PATH = new URL("./.data/election-2026-candidates.json", import.meta.url);
const BATCH_SIZE = 500;

async function insertInBatches(table, rows) {
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.from(table).insert(batch);
    if (error) throw new Error(`${table} insert failed at row ${i}: ${error.message}`);
  }
}

async function main() {
  const { municipalities } = JSON.parse(readFileSync(DATA_PATH, "utf8"));
  console.log(`Loaded ${municipalities.length} municipalities from ${DATA_PATH.pathname}`);

  const slugs = municipalities.map((m) => m.municipality_slug);

  console.log("Clearing any existing rows for these municipalities...");
  const { error: delCandidatesError } = await supabase
    .from("election_2026_candidates")
    .delete()
    .in("municipality_slug", slugs);
  if (delCandidatesError)
    throw new Error(`Delete candidates failed: ${delCandidatesError.message}`);

  const { error: delMuniError } = await supabase
    .from("election_2026_municipalities")
    .delete()
    .in("slug", slugs);
  if (delMuniError) throw new Error(`Delete municipalities failed: ${delMuniError.message}`);

  const municipalityRows = municipalities.map((m) => ({
    slug: m.municipality_slug,
    name: m.municipality_name,
    province: m.province,
    ward_count: m.ward_count,
    source_url: m.source_url,
  }));
  console.log(`Inserting ${municipalityRows.length} municipalities...`);
  await insertInBatches("election_2026_municipalities", municipalityRows);

  const candidateRows = [];
  for (const m of municipalities) {
    for (const w of m.wards) {
      for (const c of w.candidates) {
        candidateRows.push({
          municipality_slug: m.municipality_slug,
          ward_number: w.ward_number,
          areas: w.areas,
          candidate_name: c.name,
          candidate_age: c.age,
          party: c.party,
        });
      }
    }
  }
  console.log(`Inserting ${candidateRows.length} candidates in batches of ${BATCH_SIZE}...`);
  await insertInBatches("election_2026_candidates", candidateRows);

  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
