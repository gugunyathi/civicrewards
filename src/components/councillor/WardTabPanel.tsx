import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Flame,
  Layers,
  MapPin,
  Navigation,
  PlusCircle,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  formatCategoryLabel,
  type PublicTimelineReport,
  type PublicWardActivityPayload,
} from "@/lib/publicWardActivity";
import { CATEGORY_COLORS, type ReportBucket } from "@/lib/wardReportUtils";

type MapMode = "interactive" | "street";
type TimelineFilter = "all" | ReportBucket;

const BUCKET_META: Record<
  ReportBucket,
  { label: string; dotColor: string; badgeLight: string; badgeDark: string }
> = {
  pending: {
    label: "Pending",
    dotColor: "#F59E0B",
    badgeLight: "bg-amber-50 text-amber-800 border-amber-200",
    badgeDark: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  escalated: {
    label: "Escalated",
    dotColor: "#3B82F6",
    badgeLight: "bg-sky-50 text-sky-800 border-sky-200",
    badgeDark: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  resolved: {
    label: "Resolved",
    dotColor: "#10B981",
    badgeLight: "bg-emerald-50 text-emerald-800 border-emerald-200",
    badgeDark: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  generic: {
    label: "Update",
    dotColor: "#64748B",
    badgeLight: "bg-slate-100 text-slate-700 border-slate-200",
    badgeDark: "bg-slate-800 text-slate-300 border-slate-700",
  },
};

function formatTimelineDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

interface PositionedPin {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  bucket: ReportBucket | "suburb";
  color: string;
  categoryLabel?: string;
  referenceNumber?: string | null;
  createdAt?: string;
}

export function WardTabPanel({
  activity,
  municipalityName,
  wardNumber,
  isDark,
  showSamplePreview,
  onToggleSamplePreview,
}: {
  activity: PublicWardActivityPayload;
  municipalityName: string;
  wardNumber: string;
  isDark: boolean;
  showSamplePreview: boolean;
  onToggleSamplePreview: () => void;
}) {
  const [mapMode, setMapMode] = useState<MapMode>("interactive");
  const [zoom, setZoom] = useState(1);
  const [statusFilter, setStatusFilter] = useState<TimelineFilter>("all");
  const [selectedSuburb, setSelectedSuburb] = useState<string | null>(null);
  const [suburbQuery, setSuburbQuery] = useState("");
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const filteredSuburbs = useMemo(() => {
    const q = suburbQuery.trim().toLowerCase();
    if (!q) return activity.suburbStats;
    return activity.suburbStats.filter((s) => s.name.toLowerCase().includes(q));
  }, [activity.suburbStats, suburbQuery]);

  const filteredTimeline = useMemo(() => {
    return activity.timeline.filter((item) => {
      if (statusFilter !== "all" && item.bucket !== statusFilter) return false;
      if (selectedSuburb && item.suburb.toLowerCase() !== selectedSuburb.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [activity.timeline, statusFilter, selectedSuburb]);

  // Project report coordinates or suburb hubs onto our interactive SVG map (560x300 viewBox)
  const mapPins: PositionedPin[] = useMemo(() => {
    const pins: PositionedPin[] = [];
    const centerLat = activity.mapCenter.lat;
    const centerLng = activity.mapCenter.lng;

    // Add report pins (up to 24 most recent filtered reports)
    filteredTimeline.slice(0, 24).forEach((rep: PublicTimelineReport, idx: number) => {
      let x = 280;
      let y = 150;
      if (rep.lat != null && rep.lng != null) {
        const dx = (rep.lng - centerLng) * 8500;
        const dy = (centerLat - rep.lat) * 8500;
        x = Math.max(46, Math.min(514, 280 + dx));
        y = Math.max(40, Math.min(260, 150 + dy));
      } else {
        const angle = ((idx * 53 + 20) * Math.PI) / 180;
        const dist = 36 + (idx % 5) * 24;
        x = Math.max(46, Math.min(514, 280 + Math.cos(angle) * dist * 1.4));
        y = Math.max(40, Math.min(260, 150 + Math.sin(angle) * dist * 0.85));
      }
      pins.push({
        id: `rep-${rep.id}`,
        x,
        y,
        title: formatCategoryLabel(rep.category),
        subtitle: `${rep.suburb} — ${rep.summary}`,
        bucket: rep.bucket,
        color: BUCKET_META[rep.bucket].dotColor,
        categoryLabel: rep.statusLabel,
        referenceNumber: rep.referenceNumber,
        createdAt: rep.createdAt,
      });
    });

    // Always place suburb markers so the ward map is informative even with 0 reports
    if (pins.length === 0) {
      const displaySubs =
        activity.suburbs.length > 0 ? activity.suburbs.slice(0, 10) : [`Ward ${wardNumber} Centre`];
      displaySubs.forEach((sub, idx) => {
        const angle = (idx * (360 / displaySubs.length) * Math.PI) / 180;
        const rx = displaySubs.length === 1 ? 0 : 125;
        const ry = displaySubs.length === 1 ? 0 : 72;
        pins.push({
          id: `sub-${sub}`,
          x: 280 + Math.cos(angle) * rx,
          y: 150 + Math.sin(angle) * ry,
          title: sub,
          subtitle: `Community area in ${municipalityName} Ward ${wardNumber}`,
          bucket: "suburb",
          color: "#1B8A6B",
        });
      });
    }

    return pins;
  }, [filteredTimeline, activity.mapCenter, activity.suburbs, municipalityName, wardNumber]);

  const selectedPin = useMemo(
    () => mapPins.find((p) => p.id === selectedPinId) ?? mapPins[0] ?? null,
    [mapPins, selectedPinId],
  );

  const osmEmbedUrl = useMemo(() => {
    const deltaLng = 0.025 / zoom;
    const deltaLat = 0.018 / zoom;
    const { lat, lng } = activity.mapCenter;
    const bbox = `${(lng - deltaLng).toFixed(4)},${(lat - deltaLat).toFixed(4)},${(lng + deltaLng).toFixed(4)},${(lat + deltaLat).toFixed(4)}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  }, [activity.mapCenter, zoom]);

  const osmDirectUrl = `https://www.openstreetmap.org/?mlat=${activity.mapCenter.lat}&mlon=${activity.mapCenter.lng}#map=14/${activity.mapCenter.lat}/${activity.mapCenter.lng}`;

  const cardSurface = isDark
    ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
    : "bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  return (
    <div className="space-y-5">
      {/* Live feed / preview banner when Ward Reports service key is absent */}
      {!activity.hasLiveFeed && (
        <div
          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark
              ? "bg-slate-900/80 border-slate-700 text-slate-300"
              : "bg-mint/60 border-brand/25 text-ink"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className={`size-4 mt-0.5 shrink-0 ${isDark ? "text-emerald-400" : "text-brand-deep"}`}
            />
            <div className="text-xs leading-relaxed">
              <p className="font-bold">
                {showSamplePreview
                  ? `Showing Sample Activity Preview for Ward ${wardNumber}`
                  : `Live municipal database feed is disconnected in preview mode`}
              </p>
              <p className={isDark ? "text-slate-400" : "text-ink/70"}>
                Suburb boundaries and{" "}
                {activity.partyBreakdown.length > 0 ? "2026 ballot data" : "ward map"} are live. Any
                issues you log in the Reporting App appear here immediately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSamplePreview}
            className={`shrink-0 rounded-xl px-3 py-1.5 font-display text-xs font-bold border transition cursor-pointer ${
              showSamplePreview
                ? isDark
                  ? "bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700"
                  : "bg-white text-ink border-ink/15 hover:bg-cream"
                : isDark
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400"
                  : "bg-brand text-white border-brand hover:bg-brand-deep"
            }`}
          >
            {showSamplePreview ? "Hide Sample Activity" : "Preview Sample Activity"}
          </button>
        </div>
      )}

      {/* 1. WARD MAP */}
      <section className={`rounded-2xl border overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
            isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-[#f8fafc]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`grid size-8 place-items-center rounded-xl shrink-0 ${
                isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-mint text-brand-deep"
              }`}
            >
              <Compass className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-extrabold leading-tight truncate">
                Ward {wardNumber} Map &amp; Fault Pins
              </h3>
              <p className={`text-[11px] truncate ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                {activity.mapCenter.label} ({activity.mapCenter.lat}, {activity.mapCenter.lng})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div
              role="group"
              aria-label="Map view mode"
              className={`inline-flex rounded-xl p-0.5 border ${
                isDark ? "border-slate-700 bg-slate-900" : "border-ink/10 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => setMapMode("interactive")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  mapMode === "interactive"
                    ? isDark
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-brand text-white"
                    : isDark
                      ? "text-slate-400 hover:text-white"
                      : "text-ink/70 hover:text-ink"
                }`}
              >
                <Layers className="size-3" />
                Ward Pins
              </button>
              <button
                type="button"
                onClick={() => setMapMode("street")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  mapMode === "street"
                    ? isDark
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-brand text-white"
                    : isDark
                      ? "text-slate-400 hover:text-white"
                      : "text-ink/70 hover:text-ink"
                }`}
              >
                <Navigation className="size-3" />
                Street Map
              </button>
            </div>

            <a
              href={osmDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition ${
                isDark
                  ? "border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                  : "border-ink/10 bg-white text-ink/80 hover:border-brand/40 hover:text-brand-deep"
              }`}
            >
              <span>Open Map</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {mapMode === "street" ? (
          <div className="relative h-[280px] sm:h-[340px] w-full bg-slate-900/10">
            <iframe
              title={`Ward ${wardNumber} Street Map`}
              src={osmEmbedUrl}
              className="w-full h-full border-0"
              loading="lazy"
            />
            <div className="absolute top-3 right-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
                aria-label="Zoom in map"
                className="grid size-8 place-items-center rounded-lg bg-white text-ink shadow-md border border-ink/15 hover:bg-cream cursor-pointer"
              >
                <ZoomIn className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))}
                aria-label="Zoom out map"
                className="grid size-8 place-items-center rounded-lg bg-white text-ink shadow-md border border-ink/15 hover:bg-cream cursor-pointer"
              >
                <ZoomOut className="size-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3.5 sm:p-4 space-y-3">
            <div
              className={`relative rounded-xl border overflow-hidden ${
                isDark ? "border-slate-800 bg-[#0b1220]" : "border-ink/10 bg-[#eef5f2]"
              }`}
            >
              {/* Zoom controls */}
              <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(2))))}
                  aria-label="Zoom in"
                  className={`grid size-7 place-items-center rounded-lg border text-xs font-bold cursor-pointer ${
                    isDark
                      ? "bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800"
                      : "bg-white/95 border-ink/15 text-ink hover:bg-cream"
                  }`}
                >
                  <ZoomIn className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
                  aria-label="Zoom out"
                  className={`grid size-7 place-items-center rounded-lg border text-xs font-bold cursor-pointer ${
                    isDark
                      ? "bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800"
                      : "bg-white/95 border-ink/15 text-ink hover:bg-cream"
                  }`}
                >
                  <ZoomOut className="size-3.5" />
                </button>
              </div>

              {/* Cartographic Interactive Ward SVG Map */}
              <svg
                viewBox="0 0 560 300"
                className="w-full h-[230px] sm:h-[290px] block select-none"
                role="img"
                aria-label={`Interactive Ward ${wardNumber} Sector Map`}
              >
                <defs>
                  <pattern id="wardGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path
                      d="M 28 0 L 0 0 0 28"
                      fill="none"
                      stroke={isDark ? "#1e293b" : "#cbd5e1"}
                      strokeWidth="0.7"
                      strokeOpacity="0.65"
                    />
                  </pattern>
                </defs>
                <rect width="560" height="300" fill="url(#wardGrid)" />

                <g
                  transform={`translate(280,150) scale(${zoom}) translate(-280,-150)`}
                  className="transition-transform duration-200"
                >
                  {/* Simulated arterial roads */}
                  <path
                    d="M 20 220 Q 170 165 280 150 T 540 85"
                    fill="none"
                    stroke={isDark ? "#334155" : "#ffffff"}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 110 20 Q 220 110 280 150 T 420 285"
                    fill="none"
                    stroke={isDark ? "#334155" : "#ffffff"}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />

                  {/* Ward Boundary Polygon */}
                  <polygon
                    points="120,56 260,34 420,58 468,148 418,246 250,264 114,228 84,132"
                    fill={isDark ? "rgba(16,185,129,0.09)" : "rgba(40,90,72,0.08)"}
                    stroke={isDark ? "#34d399" : "#285a48"}
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />

                  <text
                    x="280"
                    y="28"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill={isDark ? "#94a3b8" : "#475569"}
                  >
                    WARD {wardNumber} SERVICE ZONE
                  </text>

                  {/* Pins */}
                  {mapPins.map((pin) => {
                    const isSelected = selectedPin?.id === pin.id;
                    return (
                      <g
                        key={pin.id}
                        transform={`translate(${pin.x}, ${pin.y})`}
                        onClick={() => setSelectedPinId(pin.id)}
                        className="cursor-pointer"
                      >
                        {isSelected && <circle r="15" fill={pin.color} fillOpacity="0.24" />}
                        <circle
                          r={isSelected ? 8 : 6.5}
                          fill={pin.color}
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        {pin.bucket === "suburb" && (
                          <text
                            y="18"
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="700"
                            fill={isDark ? "#e2e8f0" : "#0f172a"}
                          >
                            {pin.title}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Map Legend */}
              <div
                className={`px-3 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                  isDark
                    ? "border-slate-800 bg-[#0f1723] text-slate-300"
                    : "border-ink/10 bg-white text-ink/75"
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="size-2.5 rounded-full bg-amber-500" />
                    Pending
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="size-2.5 rounded-full bg-blue-500" />
                    Escalated
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="size-2.5 rounded-full bg-emerald-500" />
                    Resolved
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="size-2.5 rounded-full bg-[#1B8A6B]" />
                    Suburb Hub
                  </span>
                </div>
                <span className="font-bold tabular-nums">
                  {activity.timeline.length} mapped report
                  {activity.timeline.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            {/* Selected Pin Readout */}
            {selectedPin && (
              <div
                className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-cream/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: selectedPin.color }}
                    />
                    <p className="font-display text-xs sm:text-sm font-extrabold truncate">
                      {selectedPin.title}
                    </p>
                    {selectedPin.referenceNumber && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          isDark
                            ? "bg-slate-800 text-slate-300"
                            : "bg-white text-ink/80 border border-ink/10"
                        }`}
                      >
                        Ref: {selectedPin.referenceNumber}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs mt-1 line-clamp-2 ${isDark ? "text-slate-400" : "text-ink/70"}`}
                  >
                    {selectedPin.subtitle}
                  </p>
                </div>

                <Link
                  to="/ReportApp"
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 font-display text-xs font-bold shrink-0 transition ${
                    isDark
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-brand text-white hover:bg-brand-deep"
                  }`}
                >
                  <PlusCircle className="size-3.5" />
                  Report Here
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. SUBURBS LIST */}
      <section className={`rounded-2xl border overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-[#f8fafc]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`grid size-8 place-items-center rounded-xl shrink-0 ${
                isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-mint text-brand-deep"
              }`}
            >
              <MapPin className="size-4" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-extrabold leading-tight">
                Suburbs &amp; Estates in Ward {wardNumber}
              </h3>
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                Tap a suburb to filter the report timeline or log a fault there
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className={`size-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                isDark ? "text-slate-400" : "text-ink/50"
              }`}
            />
            <input
              type="search"
              value={suburbQuery}
              onChange={(e) => setSuburbQuery(e.target.value)}
              placeholder="Filter suburbs…"
              className={`w-full rounded-xl pl-8 pr-3 py-1.5 text-xs border outline-none transition ${
                isDark
                  ? "bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500"
                  : "bg-white border-ink/15 text-ink placeholder:text-ink/45 focus:border-brand"
              }`}
            />
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {filteredSuburbs.length === 0 ? (
            <div className="text-center py-4 space-y-2">
              <p className={`text-xs font-semibold ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                {suburbQuery
                  ? `No suburbs matching "${suburbQuery}" in Ward ${wardNumber}.`
                  : `Suburb boundary breakdown for Ward ${wardNumber} is being expanded as residents submit geo-tagged reports.`}
              </p>
              <Link
                to="/ReportApp"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-bold transition ${
                  isDark
                    ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                    : "bg-brand text-white hover:bg-brand-deep"
                }`}
              >
                <PlusCircle className="size-3.5" />
                Report Issue in Ward {wardNumber}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredSuburbs.map((sub) => {
                const isSelected = selectedSuburb?.toLowerCase() === sub.name.toLowerCase();
                return (
                  <div
                    key={sub.name}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? isDark
                          ? "bg-emerald-500/15 border-emerald-400/50"
                          : "bg-mint/70 border-brand/50"
                        : isDark
                          ? "bg-[#0f1723] border-slate-800 hover:border-slate-600"
                          : "bg-cream/40 border-ink/10 hover:border-brand/30"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSuburb(isSelected ? null : sub.name)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="font-display text-xs sm:text-sm font-bold truncate">
                        {sub.name}
                      </p>
                      <p
                        className={`text-[11px] tabular-nums ${
                          isDark ? "text-slate-400" : "text-ink/65"
                        }`}
                      >
                        {sub.reportCount > 0
                          ? `${sub.reportCount} report${sub.reportCount === 1 ? "" : "s"} (${sub.openCount} open)`
                          : "Covered in ward boundary"}
                      </p>
                    </button>

                    <Link
                      to="/ReportApp"
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border shrink-0 transition ${
                        isDark
                          ? "bg-slate-800 border-slate-700 text-emerald-300 hover:bg-slate-700"
                          : "bg-white border-ink/10 text-brand-deep hover:border-brand/40"
                      }`}
                    >
                      Report
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {selectedSuburb && (
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className={isDark ? "text-emerald-300" : "text-brand-deep"}>
                Filtering timeline for: <strong>{selectedSuburb}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedSuburb(null)}
                className="font-bold underline cursor-pointer"
              >
                Clear suburb filter
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. TIMELINE OF REPORTS */}
      <section className={`rounded-2xl border overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-[#f8fafc]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`grid size-8 place-items-center rounded-xl shrink-0 ${
                isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-mint text-brand-deep"
              }`}
            >
              <Clock className="size-4" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-extrabold leading-tight">
                Timeline of Reports
              </h3>
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                Anonymized service delivery log &amp; SLA progression (personal info hidden)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "pending", "escalated", "resolved"] as const).map((bucket) => {
              const active = statusFilter === bucket;
              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => setStatusFilter(bucket)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer ${
                    active
                      ? isDark
                        ? "bg-emerald-500 text-slate-950 border-emerald-400"
                        : "bg-brand text-white border-brand"
                      : isDark
                        ? "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                        : "bg-white text-ink/70 border-ink/10 hover:text-ink"
                  }`}
                >
                  {bucket === "all" ? "All" : BUCKET_META[bucket].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {filteredTimeline.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center space-y-2.5">
              <p className="font-display text-sm font-bold">
                No {statusFilter === "all" ? "" : `${statusFilter} `}reports logged yet
                {selectedSuburb ? ` for ${selectedSuburb}` : ""}
              </p>
              <p
                className={`text-xs max-w-md mx-auto ${isDark ? "text-slate-400" : "text-ink/65"}`}
              >
                Submit a pothole, water leak, power outage, or waste issue via the Reporting App to
                track it live on this timeline.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Link
                  to="/ReportApp"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                    isDark
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-brand text-white hover:bg-brand-deep"
                  }`}
                >
                  <PlusCircle className="size-3.5" />
                  Log First Ward Report
                </Link>
                {!activity.hasLiveFeed && !showSamplePreview && (
                  <button
                    type="button"
                    onClick={onToggleSamplePreview}
                    className={`rounded-xl px-3.5 py-2 font-display text-xs font-bold border transition cursor-pointer ${
                      isDark
                        ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                        : "border-ink/15 bg-white text-ink hover:bg-cream"
                    }`}
                  >
                    Preview Sample Activity
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ol className="relative space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700/80">
              {filteredTimeline.slice(0, 25).map((item) => {
                const meta = BUCKET_META[item.bucket];
                const catColor = CATEGORY_COLORS[item.category] ?? "#64748B";
                return (
                  <li key={item.id} className="relative pl-8">
                    <span
                      className="absolute left-0 top-1.5 grid size-6 place-items-center rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: meta.dotColor }}
                    >
                      {item.bucket === "resolved" ? (
                        <CheckCircle2 className="size-3 text-white" />
                      ) : item.bucket === "escalated" ? (
                        <Flame className="size-3 text-white" />
                      ) : (
                        <Clock className="size-3 text-white" />
                      )}
                    </span>

                    <div
                      className={`rounded-xl border p-3 transition ${
                        isDark ? "border-slate-800 bg-[#0f1723]" : "border-ink/10 bg-cream/35"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold text-white"
                            style={{ backgroundColor: catColor }}
                          >
                            {formatCategoryLabel(item.category)}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                              isDark ? meta.badgeDark : meta.badgeLight
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isDark ? "text-slate-300" : "text-ink/80"
                            }`}
                          >
                            • {item.suburb}
                          </span>
                        </div>

                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isDark ? "text-slate-400" : "text-ink/60"
                          }`}
                        >
                          {formatTimelineDate(item.createdAt)}
                        </span>
                      </div>

                      <p
                        className={`text-xs sm:text-[13px] mt-1.5 leading-relaxed ${
                          isDark ? "text-slate-200" : "text-ink/90"
                        }`}
                      >
                        {item.summary}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px]">
                        {item.referenceNumber && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono font-bold tabular-nums ${
                              isDark
                                ? "bg-slate-800 text-slate-300"
                                : "bg-white text-ink/75 border border-ink/10"
                            }`}
                          >
                            Ref: {item.referenceNumber}
                          </span>
                        )}
                        {item.source === "local" && (
                          <span className="rounded px-1.5 py-0.5 font-bold bg-emerald-500/15 text-emerald-500">
                            Submitted by You
                          </span>
                        )}
                        {item.source === "sample" && (
                          <span className="rounded px-1.5 py-0.5 font-bold bg-amber-500/15 text-amber-500">
                            Sample Preview
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
