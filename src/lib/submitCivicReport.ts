import { createServerFn } from "@tanstack/react-start";

// Real civic case pipeline (Buildvessel/signal-desk-v4, branch
// feat/civic-intake-outbox — not yet merged there either). Replaces the
// legacy /api/ward/submit-report path (submitWardReport.ts, kept for
// reference/rollback but no longer called from ReportApp.tsx): that path
// hardcoded wardNumber 115 with no real lookup and could leak another
// reporter's case by reference collision. This one resolves the real DA
// ward/councillor from the typed address server-side, refuses anything
// outside Ward 115, and forces isTest=true — there is no live DA-approved
// recipient data outside Mark's own pilot row, so nothing submitted here can
// be a real resident case yet.
const CIVIC_BACKEND_BASE_URL =
  process.env["CIVIC_BACKEND_BASE_URL"] ?? "https://www.signaldesk.co.za";
const CIVIC_SERVICE_KEY = process.env["CIVIC_SERVICE_KEY"];
const CIVIC_ACTOR_PREFIX = "civicrewards-web";

export class CivicProxyError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

function actorId(rawId: string): string {
  const cleaned = `${CIVIC_ACTOR_PREFIX}:${rawId}`.replace(/[^A-Za-z0-9_:@.+-]/g, "").slice(0, 160);
  return cleaned.length >= 3 ? cleaned : `${CIVIC_ACTOR_PREFIX}:anon-${Date.now()}`;
}

async function civicFetch(path: string, actor: string, body: unknown) {
  if (!CIVIC_SERVICE_KEY) throw new CivicProxyError("civic_backend_not_configured");
  const res = await fetch(`${CIVIC_BACKEND_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-civic-service-key": CIVIC_SERVICE_KEY,
      "x-civic-actor-id": actor,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new CivicProxyError(data?.error ?? "civic_backend_error");
  return data;
}

// Free, keyless geocoder — same choice as CivicRewardsApp's server-civic.ts,
// deliberately not a paid provider so this pilot never needs a new spend
// decision.
async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const query = `${address}, Johannesburg, South Africa`;
  try {
    // limit=3 (not 1) is deliberate, not cosmetic: confirmed empirically
    // (signal-desk-v4, 14 Nov 2026) that Nominatim's own result ranking
    // differs by limit value — the identical query can return the correct
    // street as result #1 of 3, but a different, wrong, same-named street
    // elsewhere in the city when limit=1. Always take rows[0] of a limit=3+
    // request, never request limit=1 directly.
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=za&q=${encodeURIComponent(query)}`,
      {
        headers: { "User-Agent": "CivicRewards-Pilot/1.0 (civicrewards.co.za)" },
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ lat: string; lon: string }>;
    const first = rows[0];
    if (!first) return null;
    return { lat: Number(first.lat), lng: Number(first.lon) };
  } catch {
    return null;
  }
}

export type ResolvedWard = {
  wardCode: string;
  wardNumber: string;
  municipalityName: string;
  councillorName: string | null;
};

export interface ResolveWardInput {
  address: string;
}

// Called as the resident finishes the address field — shows the real ward
// and councillor before they can submit, instead of the static "Ward 115 is
// live" badge this page used to show regardless of the typed address.
export const resolveWardForAddress = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    const d = data as Partial<ResolveWardInput> | null;
    if (!d?.address?.trim()) throw new Error("address_required");
    return { address: d.address.trim() };
  })
  .handler(async ({ data }): Promise<{ ward: ResolvedWard } | { error: string }> => {
    try {
      const geo = await geocodeAddress(data.address);
      if (!geo) return { error: "address_not_found" };
      const result = await civicFetch("/api/civic/resolve-ward", actorId("resolve"), {
        latitude: geo.lat,
        longitude: geo.lng,
      });
      const ward = result.ward as ResolvedWard;
      if (ward.wardNumber !== "115") return { error: "pilot_limited_to_ward_115" };
      return { ward };
    } catch (err) {
      return { error: err instanceof CivicProxyError ? err.code : "civic_service_unavailable" };
    }
  });

export const CIVIC_REPORT_CATEGORIES = [
  "water",
  "roads",
  "electricity",
  "city_power",
  "eskom",
  "refuse",
  "safety",
  "billing",
  "other",
] as const;
export type CivicReportCategory = (typeof CIVIC_REPORT_CATEGORIES)[number];

export interface SubmitCivicReportInput {
  name: string;
  phone: string;
  address: string;
  category: CivicReportCategory;
  description: string;
  municipalReference: string;
}

export interface SubmitCivicReportResult {
  reportId: string;
  deliveryStatus: string;
  isTest: boolean;
}

function validateInput(data: unknown): SubmitCivicReportInput {
  const d = data as Partial<SubmitCivicReportInput> | null;
  if (
    !d ||
    !d.name?.trim() ||
    !d.phone?.trim() ||
    !d.address?.trim() ||
    !d.description?.trim() ||
    !d.municipalReference?.trim() ||
    typeof d.category !== "string" ||
    !CIVIC_REPORT_CATEGORIES.includes(d.category as CivicReportCategory)
  ) {
    throw new Error("Please fill in all required fields, including a municipal reference number");
  }
  if (!/test/i.test(d.description)) {
    throw new Error('Pilot stage: please include the word "TEST" in the description');
  }
  return {
    name: d.name.trim(),
    phone: d.phone.trim(),
    address: d.address.trim(),
    category: d.category as CivicReportCategory,
    description: d.description.trim(),
    municipalReference: d.municipalReference.trim(),
  };
}

export const submitCivicReport = createServerFn({ method: "POST" })
  .validator(validateInput)
  .handler(async ({ data }): Promise<SubmitCivicReportResult> => {
    const geo = await geocodeAddress(data.address);
    if (!geo)
      throw new Error(
        "Sorry, we couldn't place that address — please include street number, street name and suburb.",
      );
    const wardResult = await civicFetch("/api/civic/resolve-ward", actorId(data.phone), {
      latitude: geo.lat,
      longitude: geo.lng,
    });
    const ward = wardResult.ward as ResolvedWard;
    if (ward.wardNumber !== "115") {
      throw new Error(
        "This pilot currently only covers Ward 115 (Fourways area) — we'll widen coverage once the DA data partnership is confirmed.",
      );
    }
    const result = await civicFetch("/api/civic/reports", actorId(data.phone), {
      idempotencyKey: crypto.randomUUID(),
      municipalReference: data.municipalReference,
      name: data.name,
      phone: data.phone,
      address: data.address,
      latitude: geo.lat,
      longitude: geo.lng,
      category: data.category,
      description: data.description,
      consentToShare: true,
      // Hardcoded server-side, never trusts a client-supplied value — see
      // file header. No live DA-approved recipient data outside the pilot
      // row exists yet.
      isTest: true,
    });
    return { reportId: result.reportId, deliveryStatus: result.deliveryStatus, isTest: true };
  });
