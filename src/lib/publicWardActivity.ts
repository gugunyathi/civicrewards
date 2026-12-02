import { createServerFn } from "@tanstack/react-start";
import { getSupabasePublicReader } from "./supabaseAdmin";
import { wardStatusToBucket, CATEGORY_COLORS, type ReportBucket } from "./wardReportUtils";

export interface PublicTimelineReport {
  id: string;
  referenceNumber: string | null;
  category: string;
  bucket: ReportBucket;
  statusLabel: string;
  severity: string;
  suburb: string;
  summary: string;
  createdAt: string;
  resolvedAt: string | null;
  lat: number | null;
  lng: number | null;
  source: "live" | "local" | "sample";
}

export interface CategoryStat {
  category: string;
  label: string;
  count: number;
  color: string;
}

export interface StatusStat {
  bucket: ReportBucket;
  label: string;
  count: number;
  color: string;
}

export interface DailyActivityPoint {
  date: string;
  dayLabel: string;
  opened: number;
  resolved: number;
}

export interface SuburbStat {
  name: string;
  reportCount: number;
  openCount: number;
}

export interface PartyBallotStat {
  party: string;
  count: number;
  color: string;
}

export interface WardMapCenter {
  lat: number;
  lng: number;
  label: string;
}

export interface PublicWardActivityPayload {
  municipalityId: string;
  wardNumber: string;
  hasLiveFeed: boolean;
  totalReports: number;
  openCount: number;
  pendingCount: number;
  escalatedCount: number;
  resolvedCount: number;
  avgResolutionHours: number | null;
  suburbs: string[];
  suburbStats: SuburbStat[];
  byCategory: CategoryStat[];
  byStatus: StatusStat[];
  dailyTrend: DailyActivityPoint[];
  partyBreakdown: PartyBallotStat[];
  timeline: PublicTimelineReport[];
  mapCenter: WardMapCenter;
}

export interface LocalSavedReportInput {
  municipalityId?: string;
  wardNumber?: string;
  referenceNumber: string | null;
  category: string;
  suburb: string;
  description: string;
}

const LOCAL_REPORTS_KEY = "civicrewards_resident_reports_v1";

const MUNICIPALITY_COORDS: Record<string, WardMapCenter> = {
  coj: { lat: -26.0241, lng: 28.0113, label: "City of Johannesburg" },
  coct: { lat: -33.9249, lng: 18.4241, label: "City of Cape Town" },
  ethekwini: { lat: -29.8587, lng: 31.0218, label: "eThekwini (Durban)" },
  tshwane: { lat: -25.7479, lng: 28.2293, label: "City of Tshwane (Pretoria)" },
  ekurhuleni: { lat: -26.1753, lng: 28.3168, label: "Ekurhuleni (East Rand)" },
  "nelson-mandela-bay": { lat: -33.9608, lng: 25.6022, label: "Nelson Mandela Bay" },
  "buffalo-city": { lat: -33.0153, lng: 27.9116, label: "Buffalo City (East London)" },
  mangaung: { lat: -29.0852, lng: 26.1596, label: "Mangaung (Bloemfontein)" },
  msunduzi: { lat: -29.6006, lng: 30.3794, label: "Msunduzi (Pietermaritzburg)" },
};

const MUNICIPALITY_TO_CANDIDATE_SLUG: Record<string, string> = {
  coj: "city-of-johannesburg-jhb",
  coct: "city-of-cape-town-cpt",
  ethekwini: "ethekwini-eth",
  tshwane: "city-of-tshwane-tsh",
  ekurhuleni: "ekurhuleni-eku",
  "nelson-mandela-bay": "nelson-mandela-bay-nma",
  "buffalo-city": "buffalo-city-buf",
  mangaung: "mangaung-man",
  msunduzi: "the-msunduzi-kzn225",
};

const CANDIDATE_SLUG_TO_MUNICIPALITY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(MUNICIPALITY_TO_CANDIDATE_SLUG).map(([id, slug]) => [slug, id]),
);

const KNOWN_SUBURBS_BY_WARD: Record<string, string[]> = {
  "coj:115": [
    "Fourways",
    "Craigavon",
    "Bloubosrand",
    "Jukskei Park",
    "Cedar Lakes",
    "Broadacres",
    "Magaliessig",
    "Kengies",
    "Witkoppen",
    "Norscot",
  ],
};

const CATEGORY_LABELS: Record<string, string> = {
  water: "Water & Leaks",
  roads: "Roads & Potholes",
  electricity: "Electricity",
  city_power: "City Power",
  eskom: "Eskom",
  refuse: "Refuse & Waste",
  safety: "Public Safety",
  billing: "Billing & Meters",
  parks: "Parks & Trees",
  emergency: "Emergency",
  other: "General / Streetlights",
};

const PARTY_COLORS: Record<string, string> = {
  DA: "#005BA6",
  ANC: "#007A3D",
  EFF: "#C8102E",
  ASA: "#16A34A",
  IFP: "#B91C1C",
  PA: "#1E3A8A",
  VF: "#EA580C",
  MK: "#15803D",
  BOSA: "#6366F1",
  RISE: "#0284C7",
  GOOD: "#F97316",
};

const STATUS_LABELS: Record<ReportBucket, string> = {
  pending: "Pending Review",
  escalated: "Escalated to Dept",
  resolved: "Resolved",
  generic: "Community Update",
};

const STATUS_COLORS: Record<ReportBucket, string> = {
  pending: "#F59E0B",
  escalated: "#3B82F6",
  resolved: "#10B981",
  generic: "#64748B",
};

export function formatCategoryLabel(raw: string): string {
  const key = raw.toLowerCase().trim();
  return CATEGORY_LABELS[key] ?? (raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "Other");
}

function getCategoryColor(raw: string): string {
  const key = raw.toLowerCase().trim();
  return CATEGORY_COLORS[key] ?? "#64748B";
}

function parseSuburbsList(
  rawStrings: Array<string | null | undefined>,
  municipalityId: string,
  wardNumber: string,
): string[] {
  const seen = new Map<string, string>();
  const addSuburb = (candidate: string) => {
    const cleaned = candidate
      .replace(/\(\+\d+\s*more\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned || /^area not yet listed$/i.test(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) seen.set(key, cleaned);
  };

  const known = KNOWN_SUBURBS_BY_WARD[`${municipalityId}:${wardNumber}`];
  if (known) {
    for (const s of known) addSuburb(s);
  }

  for (const str of rawStrings) {
    if (!str) continue;
    const parts = str.split(/[/,;•|]+/);
    for (const part of parts) addSuburb(part);
  }

  return Array.from(seen.values());
}

function computeWardMapCenter(municipalityId: string, wardNumber: string): WardMapCenter {
  const base = MUNICIPALITY_COORDS[municipalityId] ?? {
    lat: -26.2041,
    lng: 28.0473,
    label: "South Africa",
  };
  const num = parseInt(wardNumber, 10) || 1;
  if (municipalityId === "coj" && num === 115) {
    return { lat: -26.0241, lng: 28.0113, label: "Ward 115 — Fourways / Norscot" };
  }
  const angle = (num * 137.5 * Math.PI) / 180;
  const radius = 0.015 + (num % 7) * 0.008;
  return {
    lat: Number((base.lat + Math.sin(angle) * radius).toFixed(4)),
    lng: Number((base.lng + Math.cos(angle) * radius).toFixed(4)),
    label: `${base.label} — Ward ${wardNumber}`,
  };
}

function build14DaySkeleton(
  now: Date,
): Map<string, { dayLabel: string; opened: number; resolved: number }> {
  const map = new Map<string, { dayLabel: string; opened: number; resolved: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
    map.set(iso, { dayLabel, opened: 0, resolved: 0 });
  }
  return map;
}

function partyAbbrevForColor(party: string): string {
  const upper = party.toUpperCase();
  if (upper.includes("DEMOCRATIC ALLIANCE")) return "DA";
  if (upper.includes("AFRICAN NATIONAL CONGRESS")) return "ANC";
  if (upper.includes("ECONOMIC FREEDOM FIGHTERS")) return "EFF";
  if (upper.includes("ACTIONSA") || upper.includes("ACTION SA")) return "ASA";
  if (upper.includes("INKATHA")) return "IFP";
  if (upper.includes("PATRIOTIC ALLIANCE")) return "PA";
  if (upper.includes("VRYHEIDSFRONT") || upper.includes("FREEDOM FRONT")) return "VF";
  if (upper.includes("UMKHONTO")) return "MK";
  if (upper.includes("BUILD ONE")) return "BOSA";
  if (upper.includes("RISE MZANSI")) return "RISE";
  if (upper === "GOOD") return "GOOD";
  return "#64748B";
}

function partyColor(party: string): string {
  const key = partyAbbrevForColor(party);
  return PARTY_COLORS[key] ?? "#64748B";
}

function sanitizeSummary(description: string, category: string, suburb: string): string {
  const trimmed = description.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return `${formatCategoryLabel(category)} logged in ${suburb}`;
  }
  // Redact phone numbers or email-like strings for public timeline safety
  const redacted = trimmed
    .replace(/\b0\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g, "[phone hidden]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email hidden]");
  return redacted.length > 150 ? `${redacted.slice(0, 147)}...` : redacted;
}

function validateActivityInput(data: unknown): {
  municipalityId: string;
  municipalitySlug?: string;
  wardNumber: string;
  regionName?: string;
} {
  const d = data as {
    municipalityId?: unknown;
    municipalitySlug?: unknown;
    wardNumber?: unknown;
    regionName?: unknown;
  } | null;
  if (!d || typeof d.wardNumber !== "string") {
    throw new Error("wardNumber is required");
  }
  const rawSlug = typeof d.municipalitySlug === "string" ? d.municipalitySlug.trim() : undefined;
  const rawId =
    typeof d.municipalityId === "string" && d.municipalityId.trim()
      ? d.municipalityId.trim()
      : rawSlug
        ? (CANDIDATE_SLUG_TO_MUNICIPALITY_ID[rawSlug] ?? rawSlug)
        : "";
  if (!rawId) {
    throw new Error("municipalityId or municipalitySlug is required");
  }
  const regionName = typeof d.regionName === "string" ? d.regionName : undefined;
  return {
    municipalityId: rawId,
    wardNumber: d.wardNumber.trim(),
    ...(rawSlug ? { municipalitySlug: rawSlug } : {}),
    ...(regionName ? { regionName } : {}),
  };
}

interface PublicWardReportRow {
  id: string;
  reference_number: string | null;
  category: string;
  description: string | null;
  status: string;
  severity: string | null;
  reporter_suburb: string | null;
  created_at: string;
  resolved_at: string | null;
  lat: number | null;
  lng: number | null;
}

export function buildOptimisticWardActivity(
  municipalityId: string,
  wardNumber: string,
  regionName?: string,
): PublicWardActivityPayload {
  const mapCenter = computeWardMapCenter(municipalityId, wardNumber);
  const suburbs = parseSuburbsList([regionName], municipalityId, wardNumber);
  const dailyMap = build14DaySkeleton(new Date());

  return {
    municipalityId,
    wardNumber,
    hasLiveFeed: false,
    totalReports: 0,
    openCount: 0,
    pendingCount: 0,
    escalatedCount: 0,
    resolvedCount: 0,
    avgResolutionHours: null,
    suburbs,
    suburbStats: suburbs.map((name) => ({ name, reportCount: 0, openCount: 0 })),
    byCategory: [],
    byStatus: (["pending", "escalated", "resolved", "generic"] as const).map((bucket) => ({
      bucket,
      label: STATUS_LABELS[bucket],
      count: 0,
      color: STATUS_COLORS[bucket],
    })),
    dailyTrend: Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      dayLabel: val.dayLabel,
      opened: val.opened,
      resolved: val.resolved,
    })),
    partyBreakdown: [],
    timeline: [],
    mapCenter,
  };
}

export const getPublicWardActivity = createServerFn({ method: "POST" })
  .validator(validateActivityInput)
  .handler(async ({ data }): Promise<PublicWardActivityPayload> => {
    const { municipalityId, municipalitySlug, wardNumber, regionName } = data;
    const mapCenter = computeWardMapCenter(municipalityId, wardNumber);
    const reader = getSupabasePublicReader();
    const candidateSlug = municipalitySlug ?? MUNICIPALITY_TO_CANDIDATE_SLUG[municipalityId];

    const hasServiceRole =
      Boolean(process.env["VITE_SUPABASE_URL"]) &&
      Boolean(process.env["SUPABASE_SERVICE_ROLE_KEY"]);

    const candidatePromise = candidateSlug
      ? reader
          .from("election_2026_candidates")
          .select("party, areas")
          .eq("municipality_slug", candidateSlug)
          .eq("ward_number", wardNumber)
      : Promise.resolve({ data: null, error: null });

    const reportsPromise =
      hasServiceRole && municipalityId === "coj"
        ? reader
            .from("ward_reports")
            .select(
              "id, reference_number, category, description, status, severity, reporter_suburb, created_at, resolved_at, lat, lng",
            )
            .eq("ward_number", wardNumber)
            .order("created_at", { ascending: false })
            .limit(300)
        : Promise.resolve({ data: null, error: null });

    const [candidatesResult, reportsResult] = await Promise.all([candidatePromise, reportsPromise]);

    // 1. Real 2026 ward areas + ballot party breakdown (public table)
    const candidateAreaStrings: string[] = [];
    const partyCounts = new Map<string, number>();

    for (const row of (candidatesResult.data ?? []) as Array<{
      party: string;
      areas: string | null;
    }>) {
      if (row.areas) candidateAreaStrings.push(row.areas);
      const party = row.party?.trim() || "Independent";
      partyCounts.set(party, (partyCounts.get(party) ?? 0) + 1);
    }

    const partyBreakdown: PartyBallotStat[] = Array.from(partyCounts.entries())
      .map(([party, count]) => ({ party, count, color: partyColor(party) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // 2. Live municipal ward_reports if service role key is configured (CoJ)
    let rawReports: PublicWardReportRow[] = [];
    let hasLiveFeed = false;

    if (hasServiceRole && municipalityId === "coj" && !reportsResult.error && reportsResult.data) {
      hasLiveFeed = true;
      rawReports = reportsResult.data as PublicWardReportRow[];
    }

    const now = new Date();
    const dailyMap = build14DaySkeleton(now);
    const categoryCounts = new Map<string, number>();
    const statusBuckets: Record<ReportBucket, number> = {
      pending: 0,
      escalated: 0,
      resolved: 0,
      generic: 0,
    };
    const suburbCounter = new Map<string, { total: number; open: number }>();
    let resolvedHoursSum = 0;
    let resolvedDurationCount = 0;

    const timeline: PublicTimelineReport[] = [];

    for (const r of rawReports) {
      const bucket = wardStatusToBucket(r.status);
      statusBuckets[bucket] += 1;

      const catKey = (r.category || "other").toLowerCase().trim();
      categoryCounts.set(catKey, (categoryCounts.get(catKey) ?? 0) + 1);

      const suburbName = r.reporter_suburb?.trim() || `Ward ${wardNumber}`;
      const subEntry = suburbCounter.get(suburbName) ?? { total: 0, open: 0 };
      subEntry.total += 1;
      if (bucket === "pending" || bucket === "escalated") {
        subEntry.open += 1;
      }
      suburbCounter.set(suburbName, subEntry);

      const createdIso = r.created_at.slice(0, 10);
      const dayEntry = dailyMap.get(createdIso);
      if (dayEntry) dayEntry.opened += 1;

      if (r.resolved_at) {
        const resIso = r.resolved_at.slice(0, 10);
        const resDay = dailyMap.get(resIso);
        if (resDay) resDay.resolved += 1;

        const diffMs = new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime();
        if (diffMs > 0) {
          resolvedHoursSum += diffMs / (1000 * 60 * 60);
          resolvedDurationCount += 1;
        }
      }

      if (timeline.length < 60) {
        timeline.push({
          id: r.id,
          referenceNumber: r.reference_number,
          category: catKey,
          bucket,
          statusLabel: STATUS_LABELS[bucket],
          severity: r.severity ?? "medium",
          suburb: suburbName,
          summary: sanitizeSummary(r.description ?? "", catKey, suburbName),
          createdAt: r.created_at,
          resolvedAt: r.resolved_at,
          lat: r.lat != null ? Number(r.lat.toFixed(3)) : null,
          lng: r.lng != null ? Number(r.lng.toFixed(3)) : null,
          source: "live",
        });
      }
    }

    const suburbs = parseSuburbsList(
      [regionName, ...candidateAreaStrings, ...Array.from(suburbCounter.keys())],
      municipalityId,
      wardNumber,
    );

    const suburbStats: SuburbStat[] = suburbs
      .map((name) => {
        const counts = suburbCounter.get(name) ?? { total: 0, open: 0 };
        return { name, reportCount: counts.total, openCount: counts.open };
      })
      .sort((a, b) => b.reportCount - a.reportCount || a.name.localeCompare(b.name));

    const byCategory: CategoryStat[] = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({
        category,
        label: formatCategoryLabel(category),
        count,
        color: getCategoryColor(category),
      }))
      .sort((a, b) => b.count - a.count);

    const byStatus: StatusStat[] = (["pending", "escalated", "resolved", "generic"] as const).map(
      (bucket) => ({
        bucket,
        label: STATUS_LABELS[bucket],
        count: statusBuckets[bucket],
        color: STATUS_COLORS[bucket],
      }),
    );

    const dailyTrend: DailyActivityPoint[] = Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      dayLabel: val.dayLabel,
      opened: val.opened,
      resolved: val.resolved,
    }));

    return {
      municipalityId,
      wardNumber,
      hasLiveFeed,
      totalReports: rawReports.length,
      openCount: statusBuckets.pending + statusBuckets.escalated,
      pendingCount: statusBuckets.pending,
      escalatedCount: statusBuckets.escalated,
      resolvedCount: statusBuckets.resolved,
      avgResolutionHours:
        resolvedDurationCount > 0 ? Math.round(resolvedHoursSum / resolvedDurationCount) : null,
      suburbs,
      suburbStats,
      byCategory,
      byStatus,
      dailyTrend,
      partyBreakdown,
      timeline,
      mapCenter,
    };
  });

// ---- Client-side local report cache (captures live /ReportApp submissions immediately) ----

interface StoredLocalReport {
  id: string;
  municipalityId: string;
  wardNumber: string;
  referenceNumber: string | null;
  category: string;
  suburb: string;
  summary: string;
  createdAt: string;
}

export function saveLocalWardReport(input: LocalSavedReportInput): void {
  if (typeof window === "undefined") return;
  try {
    const existingRaw = window.localStorage.getItem(LOCAL_REPORTS_KEY);
    const existing: StoredLocalReport[] = existingRaw
      ? (JSON.parse(existingRaw) as StoredLocalReport[])
      : [];
    const next: StoredLocalReport = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      municipalityId: input.municipalityId ?? "coj",
      wardNumber: input.wardNumber ?? "115",
      referenceNumber: input.referenceNumber,
      category: input.category,
      suburb: input.suburb || "Ward 115",
      summary: sanitizeSummary(input.description, input.category, input.suburb || "Ward 115"),
      createdAt: new Date().toISOString(),
    };
    const merged = [next, ...existing].slice(0, 40);
    window.localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalWardReports(
  municipalityId: string,
  wardNumber: string,
): PublicTimelineReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredLocalReport[];
    return parsed
      .filter((r) => r.municipalityId === municipalityId && r.wardNumber === wardNumber)
      .map((r) => ({
        id: r.id,
        referenceNumber: r.referenceNumber,
        category: r.category,
        bucket: "pending" as const,
        statusLabel: "Logged via Reporting App",
        severity: "medium",
        suburb: r.suburb,
        summary: r.summary,
        createdAt: r.createdAt,
        resolvedAt: null,
        lat: null,
        lng: null,
        source: "local" as const,
      }));
  } catch {
    return [];
  }
}

export function buildSampleWardActivity(
  payload: PublicWardActivityPayload,
): PublicWardActivityPayload {
  const suburbs =
    payload.suburbs.length > 0
      ? payload.suburbs
      : [`Ward ${payload.wardNumber} Central`, "North Sector", "South Sector", "Main Corridor"];

  const now = new Date();
  const sampleSpecs: Array<{
    cat: string;
    bucket: ReportBucket;
    daysAgo: number;
    summary: string;
    ref: string;
  }> = [
    {
      cat: "water",
      bucket: "escalated",
      daysAgo: 0,
      summary: "Burst water main on corner feeder pipe — valve isolation team dispatched.",
      ref: "JWAPP-40912",
    },
    {
      cat: "roads",
      bucket: "pending",
      daysAgo: 1,
      summary: "Deep pothole cluster near school crossing following heavy rainfall.",
      ref: "JRA-88341",
    },
    {
      cat: "electricity",
      bucket: "resolved",
      daysAgo: 2,
      summary: "Mini-substation trip affecting two residential blocks restored.",
      ref: "CPW-19204",
    },
    {
      cat: "refuse",
      bucket: "resolved",
      daysAgo: 3,
      summary: "Missed Pikitup collection cleared and bin backlog resolved.",
      ref: "PIK-77410",
    },
    {
      cat: "other",
      bucket: "escalated",
      daysAgo: 4,
      summary: "Three consecutive streetlamps out along main pedestrian route.",
      ref: "CPW-18842",
    },
    {
      cat: "water",
      bucket: "resolved",
      daysAgo: 6,
      summary: "Fire hydrant slow leak repaired and pressure stabilized.",
      ref: "JWAPP-40129",
    },
    {
      cat: "safety",
      bucket: "pending",
      daysAgo: 7,
      summary: "Damaged traffic signal controller at busy intersection reported.",
      ref: "JRA-87903",
    },
    {
      cat: "roads",
      bucket: "resolved",
      daysAgo: 9,
      summary: "Blocked stormwater drain cleared ahead of weekend rain.",
      ref: "JRA-87215",
    },
    {
      cat: "billing",
      bucket: "pending",
      daysAgo: 11,
      summary: "Estimated meter reading dispute escalated to revenue query desk.",
      ref: "REV-55210",
    },
    {
      cat: "electricity",
      bucket: "resolved",
      daysAgo: 12,
      summary: "Overhead cable fault cleared by regional maintenance crew.",
      ref: "CPW-17901",
    },
  ];

  const categoryCounts = new Map<string, number>();
  const statusBuckets: Record<ReportBucket, number> = {
    pending: 0,
    escalated: 0,
    resolved: 0,
    generic: 0,
  };
  const dailyMap = build14DaySkeleton(now);
  const suburbCounter = new Map<string, { total: number; open: number }>();

  const timeline: PublicTimelineReport[] = sampleSpecs.map((spec, idx) => {
    const createdDate = new Date(now);
    createdDate.setDate(now.getDate() - spec.daysAgo);
    createdDate.setHours(9 + (idx % 8), 15, 0, 0);

    const resolvedDate =
      spec.bucket === "resolved"
        ? new Date(createdDate.getTime() + (18 + idx * 4) * 60 * 60 * 1000)
        : null;

    const suburb = suburbs[idx % suburbs.length]!;
    const angle = ((idx * 67 + 25) * Math.PI) / 180;
    const lat = Number((payload.mapCenter.lat + Math.sin(angle) * 0.008).toFixed(4));
    const lng = Number((payload.mapCenter.lng + Math.cos(angle) * 0.009).toFixed(4));

    statusBuckets[spec.bucket] += 1;
    categoryCounts.set(spec.cat, (categoryCounts.get(spec.cat) ?? 0) + 1);

    const subEntry = suburbCounter.get(suburb) ?? { total: 0, open: 0 };
    subEntry.total += 1;
    if (spec.bucket === "pending" || spec.bucket === "escalated") subEntry.open += 1;
    suburbCounter.set(suburb, subEntry);

    const dayKey = createdDate.toISOString().slice(0, 10);
    const dayEntry = dailyMap.get(dayKey);
    if (dayEntry) {
      dayEntry.opened += 1;
      if (spec.bucket === "resolved") dayEntry.resolved += 1;
    }

    return {
      id: `sample-${idx}`,
      referenceNumber: spec.ref,
      category: spec.cat,
      bucket: spec.bucket,
      statusLabel: STATUS_LABELS[spec.bucket],
      severity: spec.bucket === "escalated" ? "high" : "medium",
      suburb,
      summary: spec.summary,
      createdAt: createdDate.toISOString(),
      resolvedAt: resolvedDate ? resolvedDate.toISOString() : null,
      lat,
      lng,
      source: "sample",
    };
  });

  const suburbStats: SuburbStat[] = suburbs.map((name) => {
    const counts = suburbCounter.get(name) ?? { total: 0, open: 0 };
    return { name, reportCount: counts.total, openCount: counts.open };
  });

  const byCategory: CategoryStat[] = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({
      category,
      label: formatCategoryLabel(category),
      count,
      color: getCategoryColor(category),
    }))
    .sort((a, b) => b.count - a.count);

  const byStatus: StatusStat[] = (["pending", "escalated", "resolved", "generic"] as const).map(
    (bucket) => ({
      bucket,
      label: STATUS_LABELS[bucket],
      count: statusBuckets[bucket],
      color: STATUS_COLORS[bucket],
    }),
  );

  const dailyTrend: DailyActivityPoint[] = Array.from(dailyMap.entries()).map(([date, val]) => ({
    date,
    dayLabel: val.dayLabel,
    opened: val.opened,
    resolved: val.resolved,
  }));

  return {
    ...payload,
    totalReports: timeline.length,
    openCount: statusBuckets.pending + statusBuckets.escalated,
    pendingCount: statusBuckets.pending,
    escalatedCount: statusBuckets.escalated,
    resolvedCount: statusBuckets.resolved,
    avgResolutionHours: 29,
    suburbStats,
    byCategory,
    byStatus,
    dailyTrend,
    timeline,
  };
}

export function mergeLocalReportsIntoActivity(
  payload: PublicWardActivityPayload,
  localReports: PublicTimelineReport[],
): PublicWardActivityPayload {
  if (localReports.length === 0) return payload;

  const categoryCounts = new Map<string, number>(
    payload.byCategory.map((c) => [c.category, c.count]),
  );
  const statusBuckets: Record<ReportBucket, number> = {
    pending: payload.pendingCount,
    escalated: payload.escalatedCount,
    resolved: payload.resolvedCount,
    generic: payload.byStatus.find((s) => s.bucket === "generic")?.count ?? 0,
  };
  const suburbCounter = new Map<string, { total: number; open: number }>(
    payload.suburbStats.map((s) => [s.name, { total: s.reportCount, open: s.openCount }]),
  );
  const dailyMap = new Map<string, DailyActivityPoint>(
    payload.dailyTrend.map((d) => [d.date, { ...d }]),
  );

  for (const rep of localReports) {
    statusBuckets[rep.bucket] += 1;
    categoryCounts.set(rep.category, (categoryCounts.get(rep.category) ?? 0) + 1);
    const subEntry = suburbCounter.get(rep.suburb) ?? { total: 0, open: 0 };
    subEntry.total += 1;
    if (rep.bucket === "pending" || rep.bucket === "escalated") subEntry.open += 1;
    suburbCounter.set(rep.suburb, subEntry);

    const dayKey = rep.createdAt.slice(0, 10);
    const dayEntry = dailyMap.get(dayKey);
    if (dayEntry) dayEntry.opened += 1;
  }

  const mergedSuburbs = Array.from(
    new Set([...payload.suburbs, ...localReports.map((r) => r.suburb)]),
  );

  return {
    ...payload,
    totalReports: payload.totalReports + localReports.length,
    openCount: statusBuckets.pending + statusBuckets.escalated,
    pendingCount: statusBuckets.pending,
    escalatedCount: statusBuckets.escalated,
    resolvedCount: statusBuckets.resolved,
    suburbs: mergedSuburbs,
    suburbStats: mergedSuburbs
      .map((name) => {
        const counts = suburbCounter.get(name) ?? { total: 0, open: 0 };
        return { name, reportCount: counts.total, openCount: counts.open };
      })
      .sort((a, b) => b.reportCount - a.reportCount || a.name.localeCompare(b.name)),
    byCategory: Array.from(categoryCounts.entries())
      .map(([category, count]) => ({
        category,
        label: formatCategoryLabel(category),
        count,
        color: getCategoryColor(category),
      }))
      .sort((a, b) => b.count - a.count),
    byStatus: (["pending", "escalated", "resolved", "generic"] as const).map((bucket) => ({
      bucket,
      label: STATUS_LABELS[bucket],
      count: statusBuckets[bucket],
      color: STATUS_COLORS[bucket],
    })),
    dailyTrend: Array.from(dailyMap.values()),
    timeline: [...localReports, ...payload.timeline].slice(0, 60),
  };
}
