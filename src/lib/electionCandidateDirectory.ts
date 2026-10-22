import { createServerFn } from "@tanstack/react-start";
import { getSupabaseAdmin } from "./supabaseAdmin";

// 2026 local government election candidates, nationwide. Separate from
// src/lib/wardDirectory.ts on purpose — that file is 2021-term SITTING
// councillors for the 9 metros CivicRewards already covers; this is
// 2026-election CANDIDATES (pre-election, from the IEC's certified list) for
// every one of the country's 215 municipalities. See
// sql/2026-10-21-election-2026-candidates.sql for the schema and why these
// stay apart until after the 4 Nov 2026 election produces real results.

export interface CandidateMunicipality {
  slug: string;
  name: string;
  province: string | null;
  wardCount: number;
}

export const getCandidateMunicipalities = createServerFn({ method: "POST" }).handler(
  async (): Promise<CandidateMunicipality[]> => {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("election_2026_municipalities")
      .select("slug, name, province, ward_count")
      .order("province")
      .order("name");
    if (error) throw new Error(error.message);
    return (data ?? []).map((m) => ({
      slug: m.slug,
      name: m.name,
      province: m.province,
      wardCount: m.ward_count,
    }));
  },
);

export interface CandidateWardSummary {
  wardNumber: string;
  areas: string | null;
  candidateCount: number;
}

function validateMunicipalitySlug(data: unknown): { municipalitySlug: string } {
  const slug = (data as { municipalitySlug?: unknown })?.municipalitySlug;
  if (typeof slug !== "string" || !slug.trim()) {
    throw new Error("Municipality is required");
  }
  return { municipalitySlug: slug.trim() };
}

export const getCandidateWards = createServerFn({ method: "POST" })
  .validator(validateMunicipalitySlug)
  .handler(async ({ data }): Promise<CandidateWardSummary[]> => {
    const admin = getSupabaseAdmin();
    const { data: rows, error } = await admin
      .from("election_2026_candidates")
      .select("ward_number, areas")
      .eq("municipality_slug", data.municipalitySlug);
    if (error) throw new Error(error.message);

    const byWard = new Map<string, { areas: string | null; count: number }>();
    for (const row of rows ?? []) {
      const existing = byWard.get(row.ward_number);
      if (existing) {
        existing.count += 1;
      } else {
        byWard.set(row.ward_number, { areas: row.areas, count: 1 });
      }
    }

    return Array.from(byWard.entries())
      .map(([wardNumber, v]) => ({ wardNumber, areas: v.areas, candidateCount: v.count }))
      .sort((a, b) => parseInt(a.wardNumber, 10) - parseInt(b.wardNumber, 10));
  });

export interface CandidateListItem {
  id: number;
  name: string;
  age: number | null;
  party: string;
}

function validateWardLookup(data: unknown): { municipalitySlug: string; wardNumber: string } {
  const d = data as { municipalitySlug?: unknown; wardNumber?: unknown };
  if (typeof d?.municipalitySlug !== "string" || !d.municipalitySlug.trim()) {
    throw new Error("Municipality is required");
  }
  if (typeof d?.wardNumber !== "string" || !d.wardNumber.trim()) {
    throw new Error("Ward number is required");
  }
  return { municipalitySlug: d.municipalitySlug.trim(), wardNumber: d.wardNumber.trim() };
}

export const getCandidatesForWard = createServerFn({ method: "POST" })
  .validator(validateWardLookup)
  .handler(
    async ({ data }): Promise<{ areas: string | null; candidates: CandidateListItem[] } | null> => {
      const admin = getSupabaseAdmin();
      const { data: rows, error } = await admin
        .from("election_2026_candidates")
        .select("id, areas, candidate_name, candidate_age, party")
        .eq("municipality_slug", data.municipalitySlug)
        .eq("ward_number", data.wardNumber)
        .order("party");
      if (error) throw new Error(error.message);
      if (!rows || rows.length === 0) return null;

      return {
        areas: rows[0]?.areas ?? null,
        candidates: rows.map((r) => ({
          id: r.id,
          name: r.candidate_name,
          age: r.candidate_age,
          party: r.party,
        })),
      };
    },
  );
