import {
  boundaryPath as ward115BoundaryPath,
  center as ward115Center,
  extent as ward115Extent,
  isInWard as isInWard115,
  outerRing as ward115OuterRing,
  rings as ward115Rings,
  services as ward115Services,
  type Coordinate,
  type ServiceId,
} from "./ward115Data";

export interface WardExtent {
  west: number;
  east: number;
  south: number;
  north: number;
}

export interface WardGeometrySpec {
  rings: Coordinate[][];
  outerRing: Coordinate[];
  center: Coordinate;
  extent: WardExtent;
  boundaryPath: string;
  isOfficialBoundary: boolean;
  isInWard: (point: Coordinate) => boolean;
}

export interface MunicipalServiceItem {
  id: ServiceId;
  title: string;
  provider: string;
  description: string;
  href: string;
  logo?: string;
}

const MUNICIPAL_MAP_CENTERS: Record<string, { lat: number; lng: number }> = {
  coj: { lat: -26.0241, lng: 28.0113 },
  "city-of-johannesburg-jhb": { lat: -26.2041, lng: 28.0473 },
  coct: { lat: -33.9249, lng: 18.4241 },
  "city-of-cape-town-cpt": { lat: -33.9249, lng: 18.4241 },
  ethekwini: { lat: -29.8587, lng: 31.0218 },
  "ethekwini-eth": { lat: -29.8587, lng: 31.0218 },
  tshwane: { lat: -25.7479, lng: 28.2293 },
  "city-of-tshwane-tsh": { lat: -25.7479, lng: 28.2293 },
  ekurhuleni: { lat: -26.1753, lng: 28.3168 },
  "ekurhuleni-eku": { lat: -26.1753, lng: 28.3168 },
  "nelson-mandela-bay": { lat: -33.9608, lng: 25.6022 },
  "nelson-mandela-bay-nma": { lat: -33.9608, lng: 25.6022 },
  "buffalo-city": { lat: -33.0153, lng: 27.9116 },
  "buffalo-city-buf": { lat: -33.0153, lng: 27.9116 },
  mangaung: { lat: -29.0852, lng: 26.1596 },
  "mangaung-man": { lat: -29.0852, lng: 26.1596 },
  msunduzi: { lat: -29.6006, lng: 30.3794 },
  "the-msunduzi-kzn225": { lat: -29.6006, lng: 30.3794 },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function isOfficialCojWard115(municipalityId: string, wardNumber: string): boolean {
  const id = municipalityId.trim().toLowerCase();
  return (id === "coj" || id === "city-of-johannesburg-jhb") && wardNumber.trim() === "115";
}

export function resolveWardCenter(
  municipalityId: string,
  wardNumber: string,
  providedCenter?: { lat: number; lng: number } | null,
): Coordinate {
  if (isOfficialCojWard115(municipalityId, wardNumber)) {
    return ward115Center;
  }
  if (
    providedCenter &&
    Number.isFinite(providedCenter.lat) &&
    Number.isFinite(providedCenter.lng)
  ) {
    return [providedCenter.lng, providedCenter.lat];
  }
  const id = municipalityId.trim().toLowerCase();
  const base = MUNICIPAL_MAP_CENTERS[id] ?? { lat: -26.2041, lng: 28.0473 };
  const num = parseInt(wardNumber, 10) || 1;
  const angle = (num * 137.5 * Math.PI) / 180;
  const radius = 0.015 + (num % 7) * 0.008;
  return [
    Number((base.lng + Math.cos(angle) * radius).toFixed(4)),
    Number((base.lat + Math.sin(angle) * radius).toFixed(4)),
  ];
}

function pointInRing(point: Coordinate, ring: Coordinate[]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (!a || !b) continue;
    const cross = (x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0]);
    if (
      Math.abs(cross) < 1e-12 &&
      x >= Math.min(a[0], b[0]) &&
      x <= Math.max(a[0], b[0]) &&
      y >= Math.min(a[1], b[1]) &&
      y <= Math.max(a[1], b[1])
    ) {
      return true;
    }
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside;
}

export function buildBoundaryPathFromRing(ring: Coordinate[], extent: WardExtent): string {
  const lonSpan = Math.max(extent.east - extent.west, 0.0001);
  const latSpan = Math.max(extent.north - extent.south, 0.0001);
  return (
    ring
      .map(
        ([lon, lat], i) =>
          `${i ? "L" : "M"}${(((lon - extent.west) / lonSpan) * 600 + 100).toFixed(1)},${(((extent.north - lat) / latSpan) * 580 + 100).toFixed(1)}`,
      )
      .join(" ") + " Z"
  );
}

export function getWardGeometry(
  municipalityId: string,
  wardNumber: string,
  providedCenter?: { lat: number; lng: number } | null,
): WardGeometrySpec {
  if (isOfficialCojWard115(municipalityId, wardNumber)) {
    return {
      rings: ward115Rings,
      outerRing: ward115OuterRing,
      center: ward115Center,
      extent: ward115Extent,
      boundaryPath: ward115BoundaryPath(),
      isOfficialBoundary: true,
      isInWard: isInWard115,
    };
  }

  const center = resolveWardCenter(municipalityId, wardNumber, providedCenter);
  const seed = hashSeed(`${municipalityId.toLowerCase()}:${wardNumber.trim()}`);
  const vertexCount = 24;
  const rx = 0.0155;
  const ry = 0.0125;
  const p1 = (seed % 7) + 2;
  const p2 = ((seed >>> 4) % 5) + 3;
  const phase1 = ((seed >>> 8) % 360) * (Math.PI / 180);
  const phase2 = ((seed >>> 16) % 360) * (Math.PI / 180);

  const outerRing: Coordinate[] = [];
  for (let i = 0; i < vertexCount; i++) {
    const theta = (i / vertexCount) * Math.PI * 2;
    const harmonic =
      1 +
      0.24 * Math.sin(p1 * theta + phase1) +
      0.16 * Math.cos(p2 * theta + phase2) +
      0.08 * Math.sin((p1 + 2) * theta);
    const lon = Number((center[0] + Math.cos(theta) * rx * harmonic).toFixed(5));
    const lat = Number((center[1] + Math.sin(theta) * ry * harmonic).toFixed(5));
    outerRing.push([lon, lat]);
  }
  outerRing.push(outerRing[0]!);

  const xs = outerRing.map((p) => p[0]);
  const ys = outerRing.map((p) => p[1]);
  const extent: WardExtent = {
    west: Math.min(...xs),
    east: Math.max(...xs),
    south: Math.min(...ys),
    north: Math.max(...ys),
  };

  return {
    rings: [outerRing],
    outerRing,
    center,
    extent,
    boundaryPath: buildBoundaryPathFromRing(outerRing, extent),
    isOfficialBoundary: false,
    isInWard: (point: Coordinate) => pointInRing(point, outerRing),
  };
}

export function getMunicipalServices(
  municipalityId: string,
  municipalityName: string,
): readonly MunicipalServiceItem[] {
  const id = municipalityId.trim().toLowerCase();
  if (id === "coj" || id === "city-of-johannesburg-jhb") {
    return ward115Services;
  }

  const label = municipalityName || "Your Municipality";
  return [
    {
      id: "electricity",
      title: "Electricity",
      provider: `${label} Power / Eskom`,
      description: "Power outages, tripped substations & streetlight faults",
      href: "/ReportApp",
    },
    {
      id: "water",
      title: "Water & sanitation",
      provider: `${label} Water Desk`,
      description: "Water outages, burst pipes, leaks & sewer blockages",
      href: "/ReportApp",
    },
    {
      id: "roads",
      title: "Roads & traffic signals",
      provider: `${label} Roads & Stormwater`,
      description: "Potholes, traffic signals & stormwater drainage",
      href: "/ReportApp",
    },
    {
      id: "waste",
      title: "Refuse & waste",
      provider: `${label} Waste Services`,
      description: "Missed collections, illegal dumping & public cleansing",
      href: "/ReportApp",
    },
    {
      id: "other",
      title: "Other municipal services",
      provider: label,
      description: "Parks, by-laws, rates queries & local escalations",
      href: "/ReportApp",
    },
  ];
}

export function parseWardSuburbs(
  suburbsInput: string[] | undefined,
  regionName: string | null | undefined,
  wardNumber: string,
): string[] {
  const seen = new Map<string, string>();
  const add = (val: string) => {
    const cleaned = val
      .replace(/\(\+\d+\s*more\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned || /^area not yet listed$/i.test(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) seen.set(key, cleaned);
  };

  for (const s of suburbsInput ?? []) add(s);
  if (regionName) {
    for (const part of regionName.split(/[/,;•|]+/)) add(part);
  }

  const list = Array.from(seen.values());
  if (list.length > 0) return list;
  return [
    `Ward ${wardNumber} Central`,
    `Ward ${wardNumber} North`,
    `Ward ${wardNumber} South`,
    `Ward ${wardNumber} East`,
    `Ward ${wardNumber} West`,
  ];
}
