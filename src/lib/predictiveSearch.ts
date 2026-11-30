import { createServerFn } from "@tanstack/react-start";
import { getSupabaseAdmin, getSupabasePublicReader } from "./supabaseAdmin";
import { TOP_MUNICIPALITIES, WARDS_BY_MUNICIPALITY } from "./wardDirectory";

export type PredictiveSuggestionKind = "municipality" | "ward" | "candidate" | "area" | "party";

export interface PredictiveSuggestion {
  id: string;
  kind: PredictiveSuggestionKind;
  title: string;
  subtitle: string;
  badge?: string | undefined;
  source: "site" | "database";
  municipalityId?: string | undefined;
  municipalitySlug?: string | undefined;
  wardNumber?: string | undefined;
  candidateId?: number | undefined;
  filterText?: string | undefined;
  partyName?: string | undefined;
  claimed?: boolean | undefined;
}

export interface PredictiveSearchPayload {
  suggestions: PredictiveSuggestion[];
  query: string;
}

const SLUG_TO_WARD_MUNI: Record<string, string> = {
  "city-of-johannesburg-jhb": "coj",
  "city-of-cape-town-cpt": "coct",
  "ethekwini-eth": "ethekwini",
  "city-of-tshwane-tsh": "tshwane",
  "ekurhuleni-eku": "ekurhuleni",
  "nelson-mandela-bay-nma": "nelson-mandela-bay",
  "buffalo-city-buf": "buffalo-city",
  "mangaung-man": "mangaung",
  "the-msunduzi-kzn225": "msunduzi",
};

const WARD_MUNI_TO_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(SLUG_TO_WARD_MUNI).map(([slug, id]) => [id, slug]),
);

function sanitizeTerm(raw: string): string {
  return raw
    .trim()
    .replace(/[,()*%\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 64);
}

function extractWardDigits(clean: string): string | null {
  const m = clean.match(/^(?:ward\s*)?(\d{1,3})$/i);
  return m?.[1] ?? null;
}

function validateSearchInput(data: unknown): {
  query: string;
  scope: "councillor" | "candidates" | "all";
  municipalityId?: string | undefined;
  municipalitySlug?: string | undefined;
} {
  const d = (data ?? {}) as Record<string, unknown>;
  const query = typeof d["query"] === "string" ? d["query"].trim().slice(0, 80) : "";
  const rawScope = d["scope"];
  const scope =
    rawScope === "councillor" || rawScope === "candidates" || rawScope === "all" ? rawScope : "all";
  const municipalityId =
    typeof d["municipalityId"] === "string" && d["municipalityId"].trim()
      ? d["municipalityId"].trim()
      : undefined;
  const municipalitySlug =
    typeof d["municipalitySlug"] === "string" && d["municipalitySlug"].trim()
      ? d["municipalitySlug"].trim()
      : undefined;
  return { query, scope, municipalityId, municipalitySlug };
}

export const searchDirectoryPredictive = createServerFn({ method: "POST" })
  .validator(validateSearchInput)
  .handler(async ({ data }): Promise<PredictiveSearchPayload> => {
    const clean = sanitizeTerm(data.query);
    if (clean.length < 2) {
      return { suggestions: [], query: data.query };
    }

    const qLower = clean.toLowerCase();
    const wardDigits = extractWardDigits(clean);
    const activeWardMuni =
      data.municipalityId ??
      (data.municipalitySlug ? SLUG_TO_WARD_MUNI[data.municipalitySlug] : undefined);
    const activeSlug =
      data.municipalitySlug ??
      (data.municipalityId ? WARD_MUNI_TO_SLUG[data.municipalityId] : undefined);

    const suggestions: PredictiveSuggestion[] = [];
    const seen = new Set<string>();
    const pushUnique = (item: PredictiveSuggestion) => {
      if (seen.has(item.id)) return;
      seen.add(item.id);
      suggestions.push(item);
    };

    // 1. Site Contents: Sitting Metro Municipalities & Wards/Councillors
    if (data.scope === "councillor" || data.scope === "all") {
      for (const m of TOP_MUNICIPALITIES) {
        if (
          m.name.toLowerCase().includes(qLower) ||
          m.abbreviation.toLowerCase().includes(qLower)
        ) {
          const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
          pushUnique({
            id: `site-muni-${m.id}`,
            kind: "municipality",
            title: m.name,
            subtitle: `${m.abbreviation} · ${count} sitting wards`,
            badge: "Metro",
            source: "site",
            municipalityId: m.id,
            municipalitySlug: WARD_MUNI_TO_SLUG[m.id],
          });
        }
      }

      // Prioritize active municipality wards, then other metros
      const muniEntries = Object.entries(WARDS_BY_MUNICIPALITY).sort(([a], [b]) => {
        if (a === activeWardMuni) return -1;
        if (b === activeWardMuni) return 1;
        return 0;
      });

      let wardHits = 0;
      const matchedParties = new Map<string, number>();
      const matchedAreas = new Set<string>();

      for (const [muniId, list] of muniEntries) {
        const muniName = TOP_MUNICIPALITIES.find((m) => m.id === muniId)?.abbreviation ?? muniId;
        for (const w of list) {
          const councillor = w.councillorName ?? "";
          const region = w.regionName === "Area not yet listed" ? "" : w.regionName;
          const party = w.party ?? "";

          if (party && party.toLowerCase().includes(qLower)) {
            matchedParties.set(party, (matchedParties.get(party) ?? 0) + 1);
          }

          if (region && region.toLowerCase().includes(qLower) && matchedAreas.size < 4) {
            const parts = region
              .replace(/\(\+\d+\s*more\)/g, "")
              .split("/")
              .map((s) => s.trim())
              .filter(Boolean);
            for (const part of parts) {
              if (part.toLowerCase().includes(qLower) && !matchedAreas.has(part.toLowerCase())) {
                matchedAreas.add(part.toLowerCase());
                pushUnique({
                  id: `site-area-${muniId}-${w.wardNumber}-${part}`,
                  kind: "area",
                  title: part,
                  subtitle: `Suburb in Ward ${w.wardNumber} · ${muniName}`,
                  badge: `Ward ${w.wardNumber}`,
                  source: "site",
                  municipalityId: muniId,
                  municipalitySlug: WARD_MUNI_TO_SLUG[muniId],
                  wardNumber: w.wardNumber,
                  filterText: part,
                });
                break;
              }
            }
          }

          const matchesWard =
            (wardDigits !== null && w.wardNumber === wardDigits) ||
            `ward ${w.wardNumber}`.includes(qLower) ||
            councillor.toLowerCase().includes(qLower) ||
            region.toLowerCase().includes(qLower) ||
            (party.toLowerCase().includes(qLower) && muniId === activeWardMuni);

          if (matchesWard && wardHits < 8) {
            wardHits += 1;
            const displayCouncillor =
              muniId === "coj" && w.wardNumber === "115"
                ? "Mark Van der Merwe"
                : councillor || `Ward ${w.wardNumber} Profile`;
            pushUnique({
              id: `site-ward-${muniId}-${w.wardNumber}`,
              kind: "ward",
              title: `Ward ${w.wardNumber} · ${displayCouncillor}`,
              subtitle: `${muniName}${party ? ` · ${party}` : ""}${region ? ` · ${region.slice(0, 60)}` : ""}`,
              badge: w.approved ? "Verified" : muniName,
              source: "site",
              municipalityId: muniId,
              wardNumber: w.wardNumber,
              claimed: w.approved,
            });
          }
        }
      }

      for (const [partyName, count] of Array.from(matchedParties.entries()).slice(0, 3)) {
        pushUnique({
          id: `site-party-${partyName}`,
          kind: "party",
          title: partyName,
          subtitle: `Filter sitting wards across ${count} metro seats`,
          badge: "Party",
          source: "site",
          filterText: partyName,
          partyName,
        });
      }
    }

    // 2. Database Contents (Supabase: election_2026_municipalities, election_2026_candidates,
    //    shadow_councillor_claims, and optional civicrewards_councillors)
    try {
      const reader = getSupabasePublicReader();

      // 2a. Municipalities across all 215 in DB
      const { data: dbMunis } = await reader
        .from("election_2026_municipalities")
        .select("slug, name, province, ward_count")
        .or(`name.ilike.%${clean}%,province.ilike.%${clean}%`)
        .order("ward_count", { ascending: false })
        .limit(5);

      for (const m of dbMunis ?? []) {
        pushUnique({
          id: `db-muni-${m.slug}`,
          kind: "municipality",
          title: m.name,
          subtitle: `${m.province ?? "South Africa"} · ${m.ward_count} wards`,
          badge: "2026 DB",
          source: "database",
          municipalitySlug: m.slug,
          municipalityId: SLUG_TO_WARD_MUNI[m.slug],
        });
      }

      // 2b. Certified 2026 Candidates & Areas in DB (prioritize activeSlug, then nationwide)
      const orConditions = [
        `candidate_name.ilike.%${clean}%`,
        `areas.ilike.%${clean}%`,
        `party.ilike.%${clean}%`,
      ];
      if (wardDigits) {
        orConditions.push(`ward_number.eq.${wardDigits}`);
      }
      const orFilter = orConditions.join(",");

      const [scopedRes, globalRes] = await Promise.all([
        activeSlug
          ? reader
              .from("election_2026_candidates")
              .select("id, municipality_slug, ward_number, areas, candidate_name, party")
              .eq("municipality_slug", activeSlug)
              .or(orFilter)
              .limit(6)
          : Promise.resolve({ data: [] as never[] }),
        reader
          .from("election_2026_candidates")
          .select("id, municipality_slug, ward_number, areas, candidate_name, party")
          .or(orFilter)
          .limit(10),
      ]);

      const mergedCandidates = [...(scopedRes.data ?? []), ...(globalRes.data ?? [])];
      const uniqueSlugs = Array.from(new Set(mergedCandidates.map((c) => c.municipality_slug)));
      const candidateIds = Array.from(new Set(mergedCandidates.map((c) => c.id)));

      const [{ data: muniNames }, { data: claimRows }] = await Promise.all([
        uniqueSlugs.length > 0
          ? reader.from("election_2026_municipalities").select("slug, name").in("slug", uniqueSlugs)
          : Promise.resolve({ data: [] as { slug: string; name: string }[] }),
        candidateIds.length > 0
          ? reader
              .from("shadow_councillor_claims")
              .select("candidate_id")
              .in("candidate_id", candidateIds)
          : Promise.resolve({ data: [] as { candidate_id: number }[] }),
      ]);

      const muniNameBySlug = new Map((muniNames ?? []).map((m) => [m.slug, m.name]));
      const claimedSet = new Set((claimRows ?? []).map((r) => r.candidate_id));

      // Surface DB suburb matches as quick area jumps too
      const dbAreaSeen = new Set<string>();
      for (const row of mergedCandidates) {
        if (row.areas && row.areas.toLowerCase().includes(qLower) && dbAreaSeen.size < 4) {
          const areaParts = row.areas
            .replace(/\(\+\d+\s*more\)/g, "")
            .split(/[/,;•]/)
            .map((s: string) => s.trim())
            .filter(Boolean);
          for (const part of areaParts) {
            if (part.toLowerCase().includes(qLower) && !dbAreaSeen.has(part.toLowerCase())) {
              dbAreaSeen.add(part.toLowerCase());
              const mName = muniNameBySlug.get(row.municipality_slug) ?? row.municipality_slug;
              pushUnique({
                id: `db-area-${row.municipality_slug}-${row.ward_number}-${part}`,
                kind: "area",
                title: part,
                subtitle: `Ward ${row.ward_number} · ${mName}`,
                badge: `Ward ${row.ward_number}`,
                source: "database",
                municipalitySlug: row.municipality_slug,
                municipalityId: SLUG_TO_WARD_MUNI[row.municipality_slug],
                wardNumber: row.ward_number,
                filterText: part,
              });
              break;
            }
          }
        }
      }

      for (const c of mergedCandidates.slice(0, 10)) {
        const mName = muniNameBySlug.get(c.municipality_slug) ?? c.municipality_slug;
        const isClaimed = claimedSet.has(c.id);
        pushUnique({
          id: `db-cand-${c.id}`,
          kind: "candidate",
          title: c.candidate_name,
          subtitle: `Ward ${c.ward_number} · ${mName} · ${c.party}`,
          badge: isClaimed ? "Claimed" : `Ward ${c.ward_number}`,
          source: "database",
          municipalitySlug: c.municipality_slug,
          municipalityId: SLUG_TO_WARD_MUNI[c.municipality_slug],
          wardNumber: c.ward_number,
          candidateId: c.id,
          claimed: isClaimed,
        });
      }
    } catch {
      // Public reader gracefully degrades to site-content matches if offline
    }

    // 2c. Live approved councillor claims from civicrewards_councillors (when admin key configured)
    try {
      const admin = getSupabaseAdmin();
      const { data: liveCouncillors } = await admin
        .from("civicrewards_councillors")
        .select("ward_number, municipality, email")
        .eq("approved", true)
        .or(`ward_number.ilike.%${clean}%,municipality.ilike.%${clean}%`)
        .limit(4);

      for (const lc of liveCouncillors ?? []) {
        const wardInfo = WARDS_BY_MUNICIPALITY[lc.municipality]?.find(
          (w) => w.wardNumber === lc.ward_number,
        );
        const mLabel =
          TOP_MUNICIPALITIES.find((m) => m.id === lc.municipality)?.abbreviation ?? lc.municipality;
        pushUnique({
          id: `db-live-cllr-${lc.municipality}-${lc.ward_number}`,
          kind: "ward",
          title: `Ward ${lc.ward_number} · ${wardInfo?.councillorName ?? "Verified Councillor"}`,
          subtitle: `${mLabel} · Active Dashboard Profile`,
          badge: "Live Profile",
          source: "database",
          municipalityId: lc.municipality,
          wardNumber: lc.ward_number,
          claimed: true,
        });
      }
    } catch {
      // Optional admin-only table enrichment
    }

    return {
      suggestions: suggestions.slice(0, 16),
      query: data.query,
    };
  });
