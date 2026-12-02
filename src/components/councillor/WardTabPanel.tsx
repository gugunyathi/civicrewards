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
import {
  DA_THEME,
  getPartyEditorialStyle,
  type PartyEditorialPalette,
  type PartyTheme,
} from "@/components/councillor/partyTheme";
import { usePanZoom } from "@/lib/useTouchGestures";

type MapMode = "interactive" | "street";
type TimelineFilter = "all" | ReportBucket;

const BUCKET_META: Record<
  ReportBucket,
  {
    label: string;
    dotColor: string;
    badgeLight: string;
    badgeDark: string;
  }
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

function getEditorialBucketColor(bucket: ReportBucket, palette: PartyEditorialPalette): string {
  switch (bucket) {
    case "pending":
      return palette.water;
    case "escalated":
      return palette.sapphire;
    case "resolved":
      return palette.royal;
    default:
      return palette.secondary;
  }
}

function getEditorialBucketBadgeStyle(
  bucket: ReportBucket,
  palette: PartyEditorialPalette,
  isDark: boolean,
): { backgroundColor: string; color: string; borderColor: string } {
  if (bucket === "pending") {
    return isDark
      ? {
          backgroundColor: `${palette.sapphire}33`,
          color: palette.sky,
          borderColor: `${palette.sky}4d`,
        }
      : {
          backgroundColor: `${palette.border}66`,
          color: palette.royal,
          borderColor: palette.border,
        };
  }
  if (bucket === "escalated") {
    return isDark
      ? {
          backgroundColor: `${palette.sapphire}40`,
          color: palette.ivory,
          borderColor: `${palette.sky}66`,
        }
      : { backgroundColor: `${palette.sky}26`, color: palette.navy, borderColor: palette.sapphire };
  }
  if (bucket === "resolved") {
    return isDark
      ? { backgroundColor: `${palette.sky}33`, color: palette.sky, borderColor: `${palette.sky}66` }
      : { backgroundColor: palette.navy, color: palette.ivory, borderColor: palette.navy };
  }
  return isDark
    ? {
        backgroundColor: palette.pagerBg,
        color: palette.mist,
        borderColor: `${palette.sapphire}4d`,
      }
    : { backgroundColor: palette.ivory, color: palette.secondary, borderColor: palette.border };
}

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
  variant = "default",
  partyTheme = DA_THEME,
}: {
  activity: PublicWardActivityPayload;
  municipalityName: string;
  wardNumber: string;
  isDark: boolean;
  showSamplePreview: boolean;
  onToggleSamplePreview: () => void;
  variant?: "default" | "ward115";
  partyTheme?: PartyTheme;
}) {
  const isW115 = variant === "ward115";
  const palette = partyTheme.editorial;
  const gridPatternId = `wardGrid-${variant}-${wardNumber.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [mapMode, setMapMode] = useState<MapMode>("interactive");
  const [streetZoom, setStreetZoom] = useState(1);
  const {
    scale: svgScale,
    offset: svgOffset,
    isInteracting: isSvgPanning,
    didPanRef: didSvgPanRef,
    zoomIn: svgZoomIn,
    zoomOut: svgZoomOut,
    reset: svgReset,
    handlers: svgPanZoomHandlers,
  } = usePanZoom({ minScale: 0.9, maxScale: 3.2, step: 0.35 });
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

  const mapPins: PositionedPin[] = useMemo(() => {
    const pins: PositionedPin[] = [];
    const centerLat = activity.mapCenter.lat;
    const centerLng = activity.mapCenter.lng;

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
        color: isW115
          ? getEditorialBucketColor(rep.bucket, palette)
          : BUCKET_META[rep.bucket].dotColor,
        categoryLabel: rep.statusLabel,
        referenceNumber: rep.referenceNumber,
        createdAt: rep.createdAt,
      });
    });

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
          color: isW115 ? (isDark ? palette.sky : palette.royal) : "#1B8A6B",
        });
      });
    }

    return pins;
  }, [
    filteredTimeline,
    activity.mapCenter,
    activity.suburbs,
    municipalityName,
    wardNumber,
    isW115,
    isDark,
    palette,
  ]);

  const selectedPin = useMemo(
    () => mapPins.find((p) => p.id === selectedPinId) ?? mapPins[0] ?? null,
    [mapPins, selectedPinId],
  );

  const osmEmbedUrl = useMemo(() => {
    const deltaLng = 0.025 / streetZoom;
    const deltaLat = 0.018 / streetZoom;
    const { lat, lng } = activity.mapCenter;
    const bbox = `${(lng - deltaLng).toFixed(4)},${(lat - deltaLat).toFixed(4)},${(lng + deltaLng).toFixed(4)},${(lat + deltaLat).toFixed(4)}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  }, [activity.mapCenter, streetZoom]);

  const osmDirectUrl = `https://www.openstreetmap.org/?mlat=${activity.mapCenter.lat}&mlon=${activity.mapCenter.lng}#map=14/${activity.mapCenter.lat}/${activity.mapCenter.lng}`;

  const cardSurface = isW115
    ? isDark
      ? "rounded-[3px] border border-[var(--ward-sapphire)]/35 bg-[var(--ward-pager-bg)] text-[var(--ward-ivory)]"
      : "rounded-[3px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)]"
    : isDark
      ? "rounded-2xl border bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
      : "rounded-2xl border bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  const cardHeaderClass = isW115
    ? isDark
      ? "border-[var(--ward-sapphire)]/30 bg-[var(--ward-navy)]"
      : "border-[var(--ward-border)] bg-[var(--ward-ivory)]"
    : isDark
      ? "border-slate-800 bg-[#0f1723]"
      : "border-ink/10 bg-[#f8fafc]";

  const headingFontClass = isW115
    ? "ward115-font-serif text-xl sm:text-2xl"
    : "font-display text-sm sm:text-base font-extrabold";

  const primaryBtnClass = isW115
    ? isDark
      ? "rounded-[2px] bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white font-semibold"
      : "rounded-[2px] bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)] font-semibold"
    : isDark
      ? "rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-display font-bold"
      : "rounded-xl bg-brand text-white hover:bg-brand-deep font-display font-bold";

  const secondaryBtnClass = isW115
    ? isDark
      ? "rounded-[2px] border border-[var(--ward-sky)]/30 bg-transparent text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25 font-semibold"
      : "rounded-[2px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)] font-semibold"
    : isDark
      ? "rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 font-display font-bold"
      : "rounded-xl border-ink/15 bg-white text-ink hover:bg-cream font-display font-bold";

  return (
    <div className="space-y-6" style={isW115 ? getPartyEditorialStyle(partyTheme) : undefined}>
      {isW115 && (
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b ${
            isDark ? "border-[var(--ward-sapphire)]/30" : "border-[var(--ward-navy)]/15"
          }`}
        >
          <div>
            <span
              className={`eyebrow ${isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-secondary)]"}`}
            >
              02 / Service Operations &amp; Incidents
            </span>
            <h2
              className={`ward115-font-serif text-3xl sm:text-5xl leading-[1.03] mt-2 ${
                isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
              }`}
            >
              Fault pins &amp;{" "}
              <em className={isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-secondary)]"}>
                service timeline.
              </em>
            </h2>
          </div>
          <p
            className={`text-xs sm:text-[13px] max-w-sm leading-relaxed ${
              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
            }`}
          >
            Inspect mapped municipal faults, filter by Ward {wardNumber} suburb, and follow
            anonymized escalation status updates.
          </p>
        </div>
      )}

      {/* Live feed / preview banner when Ward Reports service key is absent */}
      {!activity.hasLiveFeed && (
        <div
          className={`border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isW115
              ? isDark
                ? "rounded-[3px] bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)]"
                : "rounded-[3px] bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)]"
              : isDark
                ? "rounded-2xl bg-slate-900/80 border-slate-700 text-slate-300"
                : "rounded-2xl bg-mint/60 border-brand/25 text-ink"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className={`size-4 mt-0.5 shrink-0 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-royal)]"
                  : isDark
                    ? "text-emerald-400"
                    : "text-brand-deep"
              }`}
            />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">
                {showSamplePreview
                  ? `Showing sample activity preview for Ward ${wardNumber}`
                  : `Live municipal database feed is disconnected in preview mode`}
              </p>
              <p
                className={
                  isW115
                    ? isDark
                      ? "text-[var(--ward-mist)]"
                      : "text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/70"
                }
              >
                Suburb boundaries and{" "}
                {activity.partyBreakdown.length > 0 ? "2026 ballot data" : "ward map"} are live. Any
                issues you log in the Reporting App appear here immediately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSamplePreview}
            className={`shrink-0 px-3.5 py-2.5 min-h-[44px] sm:min-h-[38px] text-xs border transition cursor-pointer whitespace-nowrap active:scale-[0.98] ${
              showSamplePreview ? secondaryBtnClass : primaryBtnClass
            }`}
          >
            {showSamplePreview ? "Hide Sample Activity" : "Preview Sample Activity"}
          </button>
        </div>
      )}

      {/* 1. WARD MAP */}
      <section className={`overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${cardHeaderClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`grid size-8 place-items-center shrink-0 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 text-[var(--ward-sky)] border border-[var(--ward-sky)]/30"
                    : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-royal)] border border-[var(--ward-border)]"
                  : isDark
                    ? "rounded-xl bg-emerald-500/15 text-emerald-400"
                    : "rounded-xl bg-mint text-brand-deep"
              }`}
            >
              <Compass className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className={`${headingFontClass} leading-tight truncate`}>
                Ward {wardNumber} Map &amp; Fault Pins
              </h3>
              <p
                className={`text-[11px] truncate ${
                  isW115
                    ? isDark
                      ? "ward115-font-mono text-[var(--ward-mist)]"
                      : "ward115-font-mono text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/65"
                }`}
              >
                {activity.mapCenter.label} ({activity.mapCenter.lat}, {activity.mapCenter.lng})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div
              role="group"
              aria-label="Map view mode"
              className={`inline-flex p-0.5 border ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/40 bg-[var(--ward-navy)]"
                    : "rounded-[2px] border-[var(--ward-border)] bg-white"
                  : isDark
                    ? "rounded-xl border-slate-700 bg-slate-900"
                    : "rounded-xl border-ink/10 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => setMapMode("interactive")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-[11px] font-semibold transition cursor-pointer ${
                  isW115 ? "rounded-[2px]" : "rounded-lg font-bold"
                } ${
                  mapMode === "interactive"
                    ? isW115
                      ? isDark
                        ? "bg-[var(--ward-sky)] text-[var(--ward-navy)]"
                        : "bg-[var(--ward-royal)] text-white"
                      : isDark
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-brand text-white"
                    : isW115
                      ? isDark
                        ? "text-[var(--ward-mist)] hover:text-white"
                        : "text-[var(--ward-secondary)] hover:text-[var(--ward-navy)]"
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
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-[11px] font-semibold transition cursor-pointer ${
                  isW115 ? "rounded-[2px]" : "rounded-lg font-bold"
                } ${
                  mapMode === "street"
                    ? isW115
                      ? isDark
                        ? "bg-[var(--ward-sky)] text-[var(--ward-navy)]"
                        : "bg-[var(--ward-royal)] text-white"
                      : isDark
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-brand text-white"
                    : isW115
                      ? isDark
                        ? "text-[var(--ward-mist)] hover:text-white"
                        : "text-[var(--ward-secondary)] hover:text-[var(--ward-navy)]"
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
              className={`inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] sm:min-h-0 text-[11px] border transition ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/40 bg-[var(--ward-navy)] text-[var(--ward-sky)] hover:bg-[var(--ward-sapphire)]/25 font-semibold"
                    : "rounded-[2px] border-[var(--ward-border)] bg-white text-[var(--ward-royal)] hover:bg-[var(--ward-ivory)] font-semibold"
                  : isDark
                    ? "rounded-xl border-slate-700 bg-slate-800 text-slate-300 hover:text-white font-bold"
                    : "rounded-xl border-ink/10 bg-white text-ink/80 hover:border-brand/40 hover:text-brand-deep font-bold"
              }`}
            >
              <span>Open Map</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {mapMode === "street" ? (
          <div
            className="relative h-[280px] sm:h-[340px] w-full bg-slate-900/10"
            data-no-swipe="true"
          >
            <iframe
              title={`Ward ${wardNumber} Street Map`}
              src={osmEmbedUrl}
              className="w-full h-full border-0"
              loading="lazy"
            />
            <div className="absolute top-3 right-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setStreetZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
                aria-label="Zoom in map"
                className={`grid size-9 place-items-center bg-white text-[var(--ward-navy)] shadow-md border border-[var(--ward-border)] hover:bg-[var(--ward-ivory)] cursor-pointer active:scale-95 ${
                  isW115 ? "rounded-[2px]" : "rounded-lg"
                }`}
              >
                <ZoomIn className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setStreetZoom((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))}
                aria-label="Zoom out map"
                className={`grid size-9 place-items-center bg-white text-[var(--ward-navy)] shadow-md border border-[var(--ward-border)] hover:bg-[var(--ward-ivory)] cursor-pointer active:scale-95 ${
                  isW115 ? "rounded-[2px]" : "rounded-lg"
                }`}
              >
                <ZoomOut className="size-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3.5 sm:p-4 space-y-3">
            <div
              className={`relative border overflow-hidden ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/35 bg-[var(--ward-charcoal)]"
                    : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]"
                  : isDark
                    ? "rounded-xl border-slate-800 bg-[#0b1220]"
                    : "rounded-xl border-ink/10 bg-[#eef5f2]"
              }`}
            >
              {/* Zoom & Reset Pan/Zoom controls */}
              <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                {(svgScale !== 1 || svgOffset.x !== 0 || svgOffset.y !== 0) && (
                  <button
                    type="button"
                    onClick={svgReset}
                    aria-label="Reset map pan and zoom"
                    className={`px-2.5 h-9 sm:h-7 border text-[10px] font-bold cursor-pointer active:scale-95 ${
                      isW115
                        ? isDark
                          ? "rounded-[2px] bg-[var(--ward-navy)]/90 border-[var(--ward-sapphire)]/40 text-[var(--ward-sky)] hover:bg-[var(--ward-pager-bg)]"
                          : "rounded-[2px] bg-white/95 border-[var(--ward-border)] text-[var(--ward-royal)] hover:bg-[var(--ward-ivory)]"
                        : isDark
                          ? "rounded-lg bg-slate-900/90 border-slate-700 text-emerald-300 hover:bg-slate-800"
                          : "rounded-lg bg-white/95 border-ink/15 text-brand-deep hover:bg-cream"
                    }`}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={svgZoomIn}
                  aria-label="Zoom in"
                  className={`grid size-9 sm:size-7 place-items-center border text-xs font-bold cursor-pointer active:scale-95 ${
                    isW115
                      ? isDark
                        ? "rounded-[2px] bg-[var(--ward-navy)]/90 border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)] hover:bg-[var(--ward-pager-bg)]"
                        : "rounded-[2px] bg-white/95 border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)]"
                      : isDark
                        ? "rounded-lg bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800"
                        : "rounded-lg bg-white/95 border-ink/15 text-ink hover:bg-cream"
                  }`}
                >
                  <ZoomIn className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={svgZoomOut}
                  aria-label="Zoom out"
                  className={`grid size-9 sm:size-7 place-items-center border text-xs font-bold cursor-pointer active:scale-95 ${
                    isW115
                      ? isDark
                        ? "rounded-[2px] bg-[var(--ward-navy)]/90 border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)] hover:bg-[var(--ward-pager-bg)]"
                        : "rounded-[2px] bg-white/95 border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)]"
                      : isDark
                        ? "rounded-lg bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800"
                        : "rounded-lg bg-white/95 border-ink/15 text-ink hover:bg-cream"
                  }`}
                >
                  <ZoomOut className="size-3.5" />
                </button>
              </div>

              {/* Touch Pan/Pinch Gesture Hint */}
              <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded px-2 py-0.5 text-[10px] font-medium bg-black/45 text-white/90">
                Drag · Pinch or double-tap to zoom
              </div>

              {/* Cartographic Interactive Ward SVG Map */}
              <svg
                viewBox="0 0 560 300"
                data-no-swipe="true"
                {...svgPanZoomHandlers}
                className={`w-full h-[240px] sm:h-[290px] block select-none touch-none ${
                  isSvgPanning ? "cursor-grabbing" : "cursor-grab"
                }`}
                role="img"
                aria-label={`Interactive Ward ${wardNumber} Sector Map`}
              >
                <defs>
                  <pattern id={gridPatternId} width="28" height="28" patternUnits="userSpaceOnUse">
                    <path
                      d="M 28 0 L 0 0 0 28"
                      fill="none"
                      stroke={
                        isW115
                          ? isDark
                            ? palette.sapphire
                            : palette.border
                          : isDark
                            ? "#1e293b"
                            : "#cbd5e1"
                      }
                      strokeWidth="0.7"
                      strokeOpacity={isW115 && isDark ? "0.45" : "0.65"}
                    />
                  </pattern>
                </defs>
                <rect width="560" height="300" fill={`url(#${gridPatternId})`} />

                <g
                  transform={`translate(${280 + svgOffset.x},${150 + svgOffset.y}) scale(${svgScale}) translate(-280,-150)`}
                  className={isSvgPanning ? "" : "transition-transform duration-200"}
                >
                  <path
                    d="M 20 220 Q 170 165 280 150 T 540 85"
                    fill="none"
                    stroke={
                      isW115
                        ? isDark
                          ? palette.sapphire
                          : "#ffffff"
                        : isDark
                          ? "#334155"
                          : "#ffffff"
                    }
                    strokeOpacity={isW115 && isDark ? "0.45" : "1"}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 110 20 Q 220 110 280 150 T 420 285"
                    fill="none"
                    stroke={
                      isW115
                        ? isDark
                          ? palette.sapphire
                          : "#ffffff"
                        : isDark
                          ? "#334155"
                          : "#ffffff"
                    }
                    strokeOpacity={isW115 && isDark ? "0.45" : "1"}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />

                  <polygon
                    points="120,56 260,34 420,58 468,148 418,246 250,264 114,228 84,132"
                    fill={
                      isW115
                        ? isDark
                          ? `${palette.sky}1a`
                          : `${palette.royal}12`
                        : isDark
                          ? "rgba(16,185,129,0.09)"
                          : "rgba(40,90,72,0.08)"
                    }
                    stroke={
                      isW115
                        ? isDark
                          ? palette.sky
                          : palette.royal
                        : isDark
                          ? "#34d399"
                          : "#285a48"
                    }
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />

                  <text
                    x="280"
                    y="28"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill={
                      isW115
                        ? isDark
                          ? palette.mist
                          : palette.secondary
                        : isDark
                          ? "#94a3b8"
                          : "#475569"
                    }
                    style={
                      isW115
                        ? { fontFamily: "JetBrains Mono, monospace", letterSpacing: "0.08em" }
                        : undefined
                    }
                  >
                    WARD {wardNumber} SERVICE ZONE
                  </text>

                  {mapPins.map((pin) => {
                    const isSelected = selectedPin?.id === pin.id;
                    return (
                      <g
                        key={pin.id}
                        transform={`translate(${pin.x}, ${pin.y})`}
                        onClick={() => {
                          if (didSvgPanRef.current) return;
                          setSelectedPinId(pin.id);
                        }}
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
                            fill={
                              isW115
                                ? isDark
                                  ? palette.ivory
                                  : palette.navy
                                : isDark
                                  ? "#e2e8f0"
                                  : "#0f172a"
                            }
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
                className={`px-3.5 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                  isW115
                    ? isDark
                      ? "border-[var(--ward-sapphire)]/30 bg-[var(--ward-navy)] text-[var(--ward-mist)]"
                      : "border-[var(--ward-border)] bg-white text-[var(--ward-secondary)]"
                    : isDark
                      ? "border-slate-800 bg-[#0f1723] text-slate-300"
                      : "border-ink/10 bg-white text-ink/75"
                }`}
              >
                <div className="flex flex-wrap items-center gap-3.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor: isW115
                          ? getEditorialBucketColor("pending", palette)
                          : BUCKET_META.pending.dotColor,
                      }}
                    />
                    Pending
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor: isW115
                          ? getEditorialBucketColor("escalated", palette)
                          : BUCKET_META.escalated.dotColor,
                      }}
                    />
                    Escalated
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor: isW115
                          ? getEditorialBucketColor("resolved", palette)
                          : BUCKET_META.resolved.dotColor,
                      }}
                    />
                    Resolved
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor: isW115
                          ? isDark
                            ? palette.sky
                            : palette.royal
                          : "#1B8A6B",
                      }}
                    />
                    Suburb Hub
                  </span>
                </div>
                <span
                  className={`font-bold tabular-nums ${isW115 ? "ward115-font-mono text-[10px]" : ""}`}
                >
                  {activity.timeline.length} mapped report
                  {activity.timeline.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            {/* Selected Pin Readout */}
            {selectedPin && (
              <div
                className={`border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isW115
                    ? isDark
                      ? "rounded-[2px] border-[var(--ward-sapphire)]/35 bg-[var(--ward-navy)]"
                      : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]"
                    : isDark
                      ? "rounded-xl border-slate-800 bg-[#0f1723]"
                      : "rounded-xl border-ink/10 bg-cream/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: selectedPin.color }}
                    />
                    <p
                      className={`truncate ${
                        isW115
                          ? "ward115-font-serif text-lg leading-none"
                          : "font-display text-xs sm:text-sm font-extrabold"
                      }`}
                    >
                      {selectedPin.title}
                    </p>
                    {selectedPin.referenceNumber && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          isW115
                            ? isDark
                              ? "rounded-[2px] ward115-font-mono bg-[var(--ward-pager-bg)] text-[var(--ward-sky)] border border-[var(--ward-sapphire)]/40"
                              : "rounded-[2px] ward115-font-mono bg-white text-[var(--ward-royal)] border border-[var(--ward-border)]"
                            : isDark
                              ? "rounded-md bg-slate-800 text-slate-300"
                              : "rounded-md bg-white text-ink/80 border border-ink/10"
                        }`}
                      >
                        Ref: {selectedPin.referenceNumber}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs mt-1 line-clamp-2 ${
                      isW115
                        ? isDark
                          ? "text-[var(--ward-mist)]"
                          : "text-[var(--ward-secondary)]"
                        : isDark
                          ? "text-slate-400"
                          : "text-ink/70"
                    }`}
                  >
                    {selectedPin.subtitle}
                  </p>
                </div>

                <Link
                  to="/ReportApp"
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs shrink-0 transition ${primaryBtnClass}`}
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
      <section className={`overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardHeaderClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`grid size-8 place-items-center shrink-0 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 text-[var(--ward-sky)] border border-[var(--ward-sky)]/30"
                    : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-royal)] border border-[var(--ward-border)]"
                  : isDark
                    ? "rounded-xl bg-emerald-500/15 text-emerald-400"
                    : "rounded-xl bg-mint text-brand-deep"
              }`}
            >
              <MapPin className="size-4" />
            </div>
            <div>
              <h3 className={`${headingFontClass} leading-tight`}>
                Suburbs &amp; Estates in Ward {wardNumber}
              </h3>
              <p
                className={`text-[11px] ${
                  isW115
                    ? isDark
                      ? "text-[var(--ward-mist)]"
                      : "text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/65"
                }`}
              >
                Tap a suburb to filter the report timeline or log a fault there
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className={`size-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-secondary)]"
                  : isDark
                    ? "text-slate-400"
                    : "text-ink/50"
              }`}
            />
            <input
              type="search"
              value={suburbQuery}
              onChange={(e) => setSuburbQuery(e.target.value)}
              placeholder="Filter suburbs…"
              className={`w-full pl-8 pr-3 py-2 min-h-[42px] sm:min-h-0 text-base sm:text-xs border outline-none transition ${
                isW115
                  ? isDark
                    ? "rounded-[2px] bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/45 text-[var(--ward-ivory)] placeholder:text-[var(--ward-mist)]/50 focus:border-[var(--ward-sky)]"
                    : "rounded-[2px] bg-white border-[var(--ward-border)] text-[var(--ward-navy)] placeholder:text-[var(--ward-secondary)]/60 focus:border-[var(--ward-royal)]"
                  : isDark
                    ? "rounded-xl bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500"
                    : "rounded-xl bg-white border-ink/15 text-ink placeholder:text-ink/45 focus:border-brand"
              }`}
            />
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {filteredSuburbs.length === 0 ? (
            <div className="text-center py-4 space-y-2.5">
              <p
                className={`text-xs font-semibold ${
                  isW115
                    ? isDark
                      ? "text-[var(--ward-mist)]"
                      : "text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/65"
                }`}
              >
                {suburbQuery
                  ? `No suburbs matching "${suburbQuery}" in Ward ${wardNumber}.`
                  : `Suburb boundary breakdown for Ward ${wardNumber} is being expanded as residents submit geo-tagged reports.`}
              </p>
              <Link
                to="/ReportApp"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs transition ${primaryBtnClass}`}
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
                    className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 transition ${
                      isW115
                        ? isSelected
                          ? isDark
                            ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 border-[var(--ward-sky)]"
                            : "rounded-[2px] bg-[var(--ward-ivory)] border-[var(--ward-royal)]"
                          : isDark
                            ? "rounded-[2px] bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/30 hover:border-[var(--ward-sky)]/50"
                            : "rounded-[2px] bg-[var(--ward-ivory)]/75 border-[var(--ward-border)] hover:border-[var(--ward-royal)]/50"
                        : isSelected
                          ? isDark
                            ? "rounded-xl bg-emerald-500/15 border-emerald-400/50"
                            : "rounded-xl bg-mint/70 border-brand/50"
                          : isDark
                            ? "rounded-xl bg-[#0f1723] border-slate-800 hover:border-slate-600"
                            : "rounded-xl bg-cream/40 border-ink/10 hover:border-brand/30"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSuburb(isSelected ? null : sub.name)}
                      className="min-w-0 flex-1 text-left py-1 cursor-pointer"
                    >
                      <p
                        className={`truncate ${
                          isW115
                            ? "ward115-font-serif text-lg leading-snug"
                            : "font-display text-xs sm:text-sm font-bold"
                        }`}
                      >
                        {sub.name}
                      </p>
                      <p
                        className={`text-[11px] tabular-nums ${
                          isW115
                            ? isDark
                              ? "text-[var(--ward-mist)]"
                              : "text-[var(--ward-secondary)]"
                            : isDark
                              ? "text-slate-400"
                              : "text-ink/65"
                        }`}
                      >
                        {sub.reportCount > 0
                          ? `${sub.reportCount} report${sub.reportCount === 1 ? "" : "s"} (${sub.openCount} open)`
                          : "Covered in ward boundary"}
                      </p>
                    </button>

                    <Link
                      to="/ReportApp"
                      className={`px-3 py-2 min-h-[38px] sm:min-h-0 inline-flex items-center text-[11px] font-semibold border shrink-0 transition active:scale-95 ${
                        isW115
                          ? isDark
                            ? "rounded-[2px] bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/45 text-[var(--ward-sky)] hover:bg-[var(--ward-sapphire)]/35"
                            : "rounded-[2px] bg-white border-[var(--ward-border)] text-[var(--ward-royal)] hover:bg-[var(--ward-royal)] hover:text-white"
                          : isDark
                            ? "rounded-lg bg-slate-800 border-slate-700 text-emerald-300 hover:bg-slate-700 font-bold"
                            : "rounded-lg bg-white border-ink/10 text-brand-deep hover:border-brand/40 font-bold"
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
              <span
                className={
                  isW115
                    ? isDark
                      ? "text-[var(--ward-sky)]"
                      : "text-[var(--ward-royal)]"
                    : isDark
                      ? "text-emerald-300"
                      : "text-brand-deep"
                }
              >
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
      <section className={`overflow-hidden transition-colors ${cardSurface}`}>
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardHeaderClass}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`grid size-8 place-items-center shrink-0 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 text-[var(--ward-sky)] border border-[var(--ward-sky)]/30"
                    : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-royal)] border border-[var(--ward-border)]"
                  : isDark
                    ? "rounded-xl bg-emerald-500/15 text-emerald-400"
                    : "rounded-xl bg-mint text-brand-deep"
              }`}
            >
              <Clock className="size-4" />
            </div>
            <div>
              <h3 className={`${headingFontClass} leading-tight`}>Timeline of Reports</h3>
              <p
                className={`text-[11px] ${
                  isW115
                    ? isDark
                      ? "text-[var(--ward-mist)]"
                      : "text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/65"
                }`}
              >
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
                  className={`px-3 py-1.5 min-h-[38px] sm:min-h-0 text-[11px] font-semibold border transition cursor-pointer active:scale-[0.97] ${
                    isW115 ? "rounded-[2px]" : "rounded-lg font-bold"
                  } ${
                    active
                      ? isW115
                        ? isDark
                          ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] border-[var(--ward-sky)]"
                          : "bg-[var(--ward-royal)] text-white border-[var(--ward-royal)]"
                        : isDark
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-brand text-white border-brand"
                      : isW115
                        ? isDark
                          ? "bg-[var(--ward-navy)] text-[var(--ward-mist)] border-[var(--ward-sapphire)]/35 hover:text-white"
                          : "bg-white text-[var(--ward-secondary)] border-[var(--ward-border)] hover:text-[var(--ward-navy)]"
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
            <div
              className={`border border-dashed p-6 text-center space-y-2.5 ${
                isW115
                  ? isDark
                    ? "rounded-[2px] border-[var(--ward-sapphire)]/40 bg-[var(--ward-navy)]"
                    : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]/60"
                  : "rounded-xl"
              }`}
            >
              <p
                className={isW115 ? "ward115-font-serif text-xl" : "font-display text-sm font-bold"}
              >
                No {statusFilter === "all" ? "" : `${statusFilter} `}reports logged yet
                {selectedSuburb ? ` for ${selectedSuburb}` : ""}
              </p>
              <p
                className={`text-xs max-w-md mx-auto ${
                  isW115
                    ? isDark
                      ? "text-[var(--ward-mist)]"
                      : "text-[var(--ward-secondary)]"
                    : isDark
                      ? "text-slate-400"
                      : "text-ink/65"
                }`}
              >
                Submit a pothole, water leak, power outage, or waste issue via the Reporting App to
                track it live on this timeline.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Link
                  to="/ReportApp"
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs transition ${primaryBtnClass}`}
                >
                  <PlusCircle className="size-3.5" />
                  Log First Ward Report
                </Link>
                {!activity.hasLiveFeed && !showSamplePreview && (
                  <button
                    type="button"
                    onClick={onToggleSamplePreview}
                    className={`px-3.5 py-2 text-xs border transition cursor-pointer ${secondaryBtnClass}`}
                  >
                    Preview Sample Activity
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ol
              className={`relative space-y-3.5 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px ${
                isW115
                  ? isDark
                    ? "before:bg-[var(--ward-sapphire)]/45"
                    : "before:bg-[var(--ward-border)]"
                  : "before:bg-slate-200 dark:before:bg-slate-700/80"
              }`}
            >
              {filteredTimeline.slice(0, 25).map((item) => {
                const meta = BUCKET_META[item.bucket];
                const catColor = CATEGORY_COLORS[item.category] ?? palette.royal;
                const editorialBucketColor = getEditorialBucketColor(item.bucket, palette);
                const editorialBadgeStyle = isW115
                  ? getEditorialBucketBadgeStyle(item.bucket, palette, isDark)
                  : undefined;
                return (
                  <li key={item.id} className="relative pl-8">
                    <span
                      className="absolute left-0 top-1.5 grid size-6 place-items-center rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: isW115 ? editorialBucketColor : meta.dotColor }}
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
                      className={`border p-3.5 transition ${
                        isW115
                          ? isDark
                            ? "rounded-[2px] border-[var(--ward-sapphire)]/30 bg-[var(--ward-navy)]"
                            : "rounded-[2px] border-[var(--ward-border)] bg-[var(--ward-ivory)]/65"
                          : isDark
                            ? "rounded-xl border-slate-800 bg-[#0f1723]"
                            : "rounded-xl border-ink/10 bg-cream/35"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${
                              isW115 ? "rounded-[2px]" : "rounded-md"
                            }`}
                            style={{ backgroundColor: catColor }}
                          >
                            {formatCategoryLabel(item.category)}
                          </span>
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              isW115 ? "rounded-[2px]" : "rounded-md"
                            } ${isW115 ? "" : isDark ? meta.badgeDark : meta.badgeLight}`}
                            style={editorialBadgeStyle}
                          >
                            {item.statusLabel}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isW115
                                ? isDark
                                  ? "text-[var(--ward-ivory)]"
                                  : "text-[var(--ward-navy)]"
                                : isDark
                                  ? "text-slate-300"
                                  : "text-ink/80"
                            }`}
                          >
                            · {item.suburb}
                          </span>
                        </div>

                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isW115
                              ? isDark
                                ? "ward115-font-mono text-[var(--ward-mist)]"
                                : "ward115-font-mono text-[var(--ward-secondary)]"
                              : isDark
                                ? "text-slate-400"
                                : "text-ink/60"
                          }`}
                        >
                          {formatTimelineDate(item.createdAt)}
                        </span>
                      </div>

                      <p
                        className={`text-xs sm:text-[13px] mt-2 leading-relaxed ${
                          isW115
                            ? isDark
                              ? "text-[var(--ward-ivory)]/90"
                              : "text-[var(--ward-navy)]/90"
                            : isDark
                              ? "text-slate-200"
                              : "text-ink/90"
                        }`}
                      >
                        {item.summary}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px]">
                        {item.referenceNumber && (
                          <span
                            className={`px-1.5 py-0.5 font-mono font-bold tabular-nums ${
                              isW115
                                ? isDark
                                  ? "rounded-[2px] bg-[var(--ward-pager-bg)] text-[var(--ward-sky)] border border-[var(--ward-sapphire)]/40"
                                  : "rounded-[2px] bg-white text-[var(--ward-royal)] border border-[var(--ward-border)]"
                                : isDark
                                  ? "rounded bg-slate-800 text-slate-300"
                                  : "rounded bg-white text-ink/75 border border-ink/10"
                            }`}
                          >
                            Ref: {item.referenceNumber}
                          </span>
                        )}
                        {item.source === "local" && (
                          <span
                            className={`px-1.5 py-0.5 font-bold ${
                              isW115
                                ? "rounded-[2px] bg-[var(--ward-royal)]/10 text-[var(--ward-royal)]"
                                : "rounded bg-emerald-500/15 text-emerald-500"
                            }`}
                          >
                            Submitted by You
                          </span>
                        )}
                        {item.source === "sample" && (
                          <span
                            className={`px-1.5 py-0.5 font-bold ${
                              isW115
                                ? isDark
                                  ? "rounded-[2px] bg-[var(--ward-sapphire)]/25 text-[var(--ward-sky)]"
                                  : "rounded-[2px] bg-[var(--ward-ivory)] text-[var(--ward-secondary)]"
                                : "rounded bg-amber-500/15 text-amber-500"
                            }`}
                          >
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
