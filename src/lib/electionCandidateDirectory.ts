import { createServerFn } from "@tanstack/react-start";
import { getSupabasePublicReader } from "./supabaseAdmin";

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
    const admin = getSupabasePublicReader();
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
    const admin = getSupabasePublicReader();
    const byWard = new Map<string, { areas: string | null; count: number }>();

    const PAGE_SIZE = 1000;
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data: rows, error } = await admin
        .from("election_2026_candidates")
        .select("ward_number, areas")
        .eq("municipality_slug", data.municipalitySlug)
        .order("id")
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!rows || rows.length === 0) break;

      for (const row of rows) {
        const existing = byWard.get(row.ward_number);
        if (existing) {
          existing.count += 1;
        } else {
          byWard.set(row.ward_number, { areas: row.areas, count: 1 });
        }
      }

      if (rows.length < PAGE_SIZE) break;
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

export interface MunicipalityCandidateItem extends CandidateListItem {
  wardNumber: string;
  areas: string | null;
}

export const getCandidatesForMunicipality = createServerFn({ method: "POST" })
  .validator(validateMunicipalitySlug)
  .handler(async ({ data }): Promise<MunicipalityCandidateItem[]> => {
    const admin = getSupabasePublicReader();
    const all: MunicipalityCandidateItem[] = [];

    const PAGE_SIZE = 1000;
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data: rows, error } = await admin
        .from("election_2026_candidates")
        .select("id, ward_number, areas, candidate_name, candidate_age, party")
        .eq("municipality_slug", data.municipalitySlug)
        .order("id")
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      if (!rows || rows.length === 0) break;

      for (const r of rows) {
        all.push({
          id: r.id,
          wardNumber: r.ward_number,
          areas: r.areas,
          name: r.candidate_name,
          age: r.candidate_age,
          party: r.party,
        });
      }

      if (rows.length < PAGE_SIZE) break;
    }

    return all.sort((a, b) => {
      const wDiff = parseInt(a.wardNumber, 10) - parseInt(b.wardNumber, 10);
      if (wDiff !== 0) return wDiff;
      const pDiff = a.party.localeCompare(b.party);
      if (pDiff !== 0) return pDiff;
      return a.name.localeCompare(b.name);
    });
  });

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

export interface WardCandidatesPayload {
  municipalityName: string | null;
  province: string | null;
  areas: string | null;
  candidates: CandidateListItem[];
}

export const getCandidatesForWard = createServerFn({ method: "POST" })
  .validator(validateWardLookup)
  .handler(async ({ data }): Promise<WardCandidatesPayload | null> => {
    const admin = getSupabasePublicReader();
    const [{ data: muni }, { data: rows, error }] = await Promise.all([
      admin
        .from("election_2026_municipalities")
        .select("name, province")
        .eq("slug", data.municipalitySlug)
        .maybeSingle(),
      admin
        .from("election_2026_candidates")
        .select("id, areas, candidate_name, candidate_age, party")
        .eq("municipality_slug", data.municipalitySlug)
        .eq("ward_number", data.wardNumber)
        .order("party"),
    ]);
    if (error) throw new Error(error.message);
    if (!rows || rows.length === 0) return null;

    return {
      municipalityName: muni?.name ?? null,
      province: muni?.province ?? null,
      areas: rows[0]?.areas ?? null,
      candidates: rows.map((r) => ({
        id: r.id,
        name: r.candidate_name,
        age: r.candidate_age,
        party: r.party,
      })),
    };
  });
