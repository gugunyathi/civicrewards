import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronRight,
  Compass,
  Landmark,
  LayoutGrid,
  MapPin,
  Moon,
  Rows3,
  Sun,
  Vote,
} from "lucide-react";
import {
  TOP_MUNICIPALITIES,
  WARDS_BY_MUNICIPALITY,
  type Municipality,
  type WardListing,
} from "@/lib/wardDirectory";
import { prefetchWardProfile, wardSummaryQueryOptions } from "@/lib/councillorPrefetch";
import {
  getCandidateMunicipalities,
  type CandidateMunicipality,
} from "@/lib/electionCandidateDirectory";
import type { PredictiveSuggestion } from "@/lib/predictiveSearch";
import { PredictiveSearchInput } from "@/components/PredictiveSearchInput";
import {
  getCouncillorInitials,
  getPartyTheme,
  type PartyTheme,
} from "@/components/councillor/partyTheme";
import { MunicipalBannerPortrait } from "@/components/councillor/MunicipalBannerPortrait";
import {
  useDirectoryTheme,
  usePersistedPreference,
} from "@/components/councillor/useDirectoryTheme";
import { useDragToScroll } from "@/lib/useTouchGestures";
import "@/components/councillor/ward115/ward115.css";

type ExplorerTab = "wards" | "councillors";
const MUNICIPALITY_IDS = new Set(TOP_MUNICIPALITIES.map((m) => m.id));
const isValidMunicipalityId = (v: string): v is string => MUNICIPALITY_IDS.has(v);
const isValidExplorerTab = (v: string): v is ExplorerTab => v === "wards" || v === "councillors";

const TOP_MUNICIPALITY_CANDIDATE_SLUGS: Record<string, string> = {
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
const TOP_MUNICIPALITY_SLUG_SET = new Set(Object.values(TOP_MUNICIPALITY_CANDIDATE_SLUGS));

const MUNICIPALITY_PROFILES: Record<
  string,
  { province: string; regionLabel: string; shortLabel: string; gradient: string }
> = {
  coj: {
    province: "Gauteng",
    regionLabel: "Economic Capital",
    shortLabel: "Johannesburg",
    gradient: "from-[#062820] via-[#0B3B32] to-[#08222C]",
  },
  coct: {
    province: "Western Cape",
    regionLabel: "Peninsula Metro",
    shortLabel: "Cape Town",
    gradient: "from-[#071D3B] via-[#0E315E] to-[#06253A]",
  },
  ethekwini: {
    province: "KwaZulu-Natal",
    regionLabel: "Coastal Metro",
    shortLabel: "eThekwini",
    gradient: "from-[#0A291F] via-[#124533] to-[#072622]",
  },
  tshwane: {
    province: "Gauteng",
    regionLabel: "Administrative Capital",
    shortLabel: "Tshwane",
    gradient: "from-[#112438] via-[#1A3958] to-[#0C2630]",
  },
  ekurhuleni: {
    province: "Gauteng",
    regionLabel: "East Rand Metro",
    shortLabel: "Ekurhuleni",
    gradient: "from-[#1A251B] via-[#283B29] to-[#0F241C]",
  },
  "nelson-mandela-bay": {
    province: "Eastern Cape",
    regionLabel: "Algoa Bay Metro",
    shortLabel: "Nelson Mandela Bay",
    gradient: "from-[#0C2438] via-[#153D5E] to-[#082032]",
  },
  "buffalo-city": {
    province: "Eastern Cape",
    regionLabel: "Border Corridor",
    shortLabel: "Buffalo City",
    gradient: "from-[#192820] via-[#263F31] to-[#0E241E]",
  },
  mangaung: {
    province: "Free State",
    regionLabel: "Judicial Capital",
    shortLabel: "Mangaung",
    gradient: "from-[#1E2416] via-[#2F3A22] to-[#112418]",
  },
  msunduzi: {
    province: "KwaZulu-Natal",
    regionLabel: "Midlands Capital",
    shortLabel: "Msunduzi",
    gradient: "from-[#122629] via-[#1C3B40] to-[#092224]",
  },
};

interface CachedWardSummary {
  openCount: number | null;
  photoUrl: string | null;
}

export const Route = createFileRoute("/councillor/")({
  head: () => ({
    meta: [
      { title: "Councillor Directory — CivicRewards" },
      {
        name: "description",
        content: "Find your ward councillor across South Africa's largest municipalities.",
      },
    ],
  }),
  component: CouncillorDirectoryPage,
});

function splitEditorialPersonName(fullName: string): {
  given: string;
  surname: string;
} {
  const cleaned = fullName.replace(/^Councillor\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { given: "", surname: cleaned };
  }
  const surname = parts[parts.length - 1] ?? "";
  const given = parts.slice(0, -1).join(" ");
  return { given, surname };
}

function splitNeighbourhoods(regionName: string): { names: string[]; more: number } {
  const match = regionName.match(/^(.*?)\s*\(\+(\d+)\s*more\)$/);
  const base = match?.[1] ?? regionName;
  const more = match?.[2] ? parseInt(match[2], 10) : 0;
  const names = base
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);
  return { names, more };
}

function CouncillorDirectoryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [selectedId, setSelectedId] = usePersistedPreference<string>(
    "civicrewards_councillor_municipality",
    TOP_MUNICIPALITIES[0]!.id,
    isValidMunicipalityId,
  );
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState<string>("all");
  const [wardSummaries, setWardSummaries] = useState<Record<string, CachedWardSummary>>({});
  const [tab, setTab] = usePersistedPreference<ExplorerTab>(
    "civicrewards_councillor_tab",
    "wards",
    isValidExplorerTab,
  );
  const [moreMunicipalities, setMoreMunicipalities] = useState<CandidateMunicipality[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [moreSearch, setMoreSearch] = useState("");

  // Scroll-reactive & hover-highlighted municipal rail state
  const [hoveredMuniKey, setHoveredMuniKey] = useState<string | null>(null);
  const [scrollFocusedMuniKey, setScrollFocusedMuniKey] = useState<string | null>(null);
  const desktopMuniScrollRef = useRef<HTMLDivElement>(null);
  const mobileMuniScrollRef = useRef<HTMLDivElement>(null);
  useDragToScroll(mobileMuniScrollRef);

  const wards = useMemo(() => WARDS_BY_MUNICIPALITY[selectedId] ?? [], [selectedId]);
  const selected = TOP_MUNICIPALITIES.find((m) => m.id === selectedId)!;
  const candidateSlugForSelected = TOP_MUNICIPALITY_CANDIDATE_SLUGS[selectedId];

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, []);

  useEffect(() => {
    setPartyFilter("all");
  }, [selectedId]);

  useEffect(() => {
    getCandidateMunicipalities()
      .then(setMoreMunicipalities)
      .catch(() => setMoreMunicipalities([]));
  }, []);

  const otherMunicipalities = useMemo(
    () => moreMunicipalities.filter((m) => !TOP_MUNICIPALITY_SLUG_SET.has(m.slug)),
    [moreMunicipalities],
  );

  const filteredMoreMunicipalities = useMemo(() => {
    const q = moreSearch.trim().toLowerCase();
    if (!q) return otherMunicipalities;
    return otherMunicipalities.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.province ?? "").toLowerCase().includes(q),
    );
  }, [otherMunicipalities, moreSearch]);

  useEffect(() => {
    let active = true;
    const approvedWards = wards.filter((w) => w.approved);
    approvedWards.forEach((w) => {
      const key = `${w.municipalityId}-${w.wardNumber}`;
      if (wardSummaries[key] !== undefined) return;
      queryClient
        .fetchQuery(wardSummaryQueryOptions(w.municipalityId, w.wardNumber))
        .then((summary) => {
          if (!active) return;
          setWardSummaries((prev) => ({
            ...prev,
            [key]: {
              openCount: summary?.openReportCount ?? null,
              photoUrl: summary?.photoUrl ?? null,
            },
          }));
        })
        .catch(() => {
          if (!active) return;
          setWardSummaries((prev) => ({
            ...prev,
            [key]: { openCount: null, photoUrl: null },
          }));
        });
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, queryClient]);

  // Compute whichever municipal panel sits in the focal zone while scrolling the sidebar rail
  const handleDesktopRailScroll = useCallback(() => {
    const container = desktopMuniScrollRef.current;
    if (!container) return;
    const items = container.querySelectorAll<HTMLElement>("[data-muni-panel]");
    if (items.length === 0) return;

    const containerRect = container.getBoundingClientRect();
    const focalY = containerRect.top + Math.min(120, containerRect.height * 0.28);

    let closestKey: string | null = null;
    let closestDistance = Infinity;
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + rect.height / 2;
      const dist = Math.abs(centerY - focalY);
      if (dist < closestDistance) {
        closestDistance = dist;
        closestKey = el.getAttribute("data-muni-panel");
      }
    });

    if (closestKey) {
      setScrollFocusedMuniKey(closestKey);
    }
  }, []);

  const handleMobileStripScroll = useCallback(() => {
    const container = mobileMuniScrollRef.current;
    if (!container) return;
    const items = container.querySelectorAll<HTMLElement>("[data-muni-panel]");
    if (items.length === 0) return;

    const containerRect = container.getBoundingClientRect();
    const focalX = containerRect.left + containerRect.width * 0.3;

    let closestKey: string | null = null;
    let closestDistance = Infinity;
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const dist = Math.abs(centerX - focalX);
      if (dist < closestDistance) {
        closestDistance = dist;
        closestKey = el.getAttribute("data-muni-panel");
      }
    });

    if (closestKey) {
      setScrollFocusedMuniKey(closestKey);
    }
  }, []);

  // Top party counts for the active municipality
  const topParties = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of wards) {
      if (!w.party) continue;
      const p = w.party.trim();
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({ name, abbrev: getPartyTheme(name).abbrev, count }));
  }, [wards]);

  const approvedCount = useMemo(() => wards.filter((w) => w.approved).length, [wards]);

  const filteredWards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wards.filter((w) => {
      if (partyFilter === "verified" && !w.approved) return false;
      if (
        partyFilter !== "all" &&
        partyFilter !== "verified" &&
        (w.party ?? "").toLowerCase() !== partyFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        w.wardNumber.toLowerCase().includes(q) ||
        `ward ${w.wardNumber}`.includes(q) ||
        w.regionName.toLowerCase().includes(q) ||
        (w.councillorName ?? "").toLowerCase().includes(q) ||
        (w.party ?? "").toLowerCase().includes(q)
      );
    });
  }, [wards, search, partyFilter]);

  const localWardSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const results: PredictiveSuggestion[] = [];

    for (const m of TOP_MUNICIPALITIES) {
      if (m.name.toLowerCase().includes(q) || m.abbreviation.toLowerCase().includes(q)) {
        const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
        results.push({
          id: `local-muni-${m.id}`,
          kind: "municipality",
          title: m.name,
          subtitle: `${m.abbreviation} · ${count} sitting wards`,
          badge: "Switch Metro",
          source: "site",
          municipalityId: m.id,
        });
      }
    }

    for (const w of wards) {
      if (results.length >= 6) break;
      const cllr =
        w.municipalityId === "coj" && w.wardNumber === "115"
          ? "Mark Van der Merwe"
          : (w.councillorName ?? `Ward ${w.wardNumber} Profile`);
      const region = w.regionName === "Area not yet listed" ? "" : w.regionName;
      if (
        w.wardNumber.toLowerCase().includes(q) ||
        `ward ${w.wardNumber}`.includes(q) ||
        cllr.toLowerCase().includes(q) ||
        region.toLowerCase().includes(q) ||
        (w.party ?? "").toLowerCase().includes(q)
      ) {
        results.push({
          id: `local-ward-${w.municipalityId}-${w.wardNumber}`,
          kind: "ward",
          title: `Ward ${w.wardNumber} · ${cllr}`,
          subtitle: `${selected.abbreviation}${w.party ? ` · ${w.party}` : ""}${region ? ` · ${region.slice(0, 50)}` : ""}`,
          badge: w.approved ? "Verified" : `Ward ${w.wardNumber}`,
          source: "site",
          municipalityId: w.municipalityId,
          wardNumber: w.wardNumber,
          claimed: w.approved,
        });
      }
    }

    return results.slice(0, 6);
  }, [search, wards, selected.abbreviation]);

  const localMoreMuniSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = moreSearch.trim().toLowerCase();
    if (!q) return [];
    return filteredMoreMunicipalities.slice(0, 8).map((m) => ({
      id: `more-muni-${m.slug}`,
      kind: "municipality",
      title: m.name,
      subtitle: `${m.province ?? "South Africa"} · ${m.wardCount} wards`,
      badge: "2026 Candidates",
      source: "database",
      municipalitySlug: m.slug,
    }));
  }, [moreSearch, filteredMoreMunicipalities]);

  const handleSelectMainSuggestion = (item: PredictiveSuggestion) => {
    if (item.kind === "municipality") {
      if (item.municipalityId && MUNICIPALITY_IDS.has(item.municipalityId)) {
        setSelectedId(item.municipalityId);
        setSearch("");
      } else if (item.municipalitySlug) {
        navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
      }
      return;
    }

    if (item.kind === "ward" && item.municipalityId && item.wardNumber) {
      navigate({
        to: "/councillor/$municipalityId/$wardNumber",
        params: { municipalityId: item.municipalityId, wardNumber: item.wardNumber },
      });
      return;
    }

    if (item.kind === "candidate" && item.municipalitySlug && item.wardNumber) {
      navigate({
        to: "/candidates/$municipalitySlug/$wardNumber",
        params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
      });
      return;
    }

    if (item.kind === "area") {
      if (item.municipalityId && MUNICIPALITY_IDS.has(item.municipalityId) && item.wardNumber) {
        navigate({
          to: "/councillor/$municipalityId/$wardNumber",
          params: { municipalityId: item.municipalityId, wardNumber: item.wardNumber },
        });
      } else if (item.municipalitySlug && item.wardNumber) {
        navigate({
          to: "/candidates/$municipalitySlug/$wardNumber",
          params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
        });
      } else if (item.filterText) {
        setSearch(item.filterText);
      }
      return;
    }

    if (item.kind === "party" && item.partyName) {
      setPartyFilter(item.partyName);
      setSearch("");
    }
  };

  const heroQuickMetros = useMemo(() => TOP_MUNICIPALITIES.slice(0, 5), []);

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 ${
        isDark
          ? "bg-[#090E16] text-white selection:bg-emerald-500 selection:text-slate-950"
          : "bg-[#F7F6F2] text-[#141920] selection:bg-[#062820] selection:text-white"
      }`}
    >
      {/* Clean Single-Row Top Bar (3-Zone Contract) */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors pt-[env(safe-area-inset-top)] ${
          isDark ? "border-white/10 bg-[#0B121D]/92" : "border-[#E5E2D9] bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 lg:px-8 py-3">
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              to="/"
              aria-label="Back to Home"
              title="Back to Home"
              className={`grid size-10 sm:size-8 place-items-center rounded-lg transition shrink-0 border active:scale-95 ${
                isDark
                  ? "bg-white/5 text-emerald-400 hover:bg-white/10 border-white/10"
                  : "bg-[#F5F2EB] text-[#062820] hover:bg-[#062820] hover:text-white border-[#DFD9CC]"
              }`}
            >
              <ArrowLeft className="size-4" />
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
              <span
                className={`inline-flex items-center justify-center rounded-md shrink-0 ${
                  isDark ? "bg-white p-0.5 shadow-xs" : ""
                }`}
              >
                <img
                  src="/assets/aistudio/Civic_Rewards_Official_Icon_48065d19.png"
                  alt="CivicRewards Official Icon"
                  className={`h-7 sm:h-8 w-auto object-contain shrink-0 ${
                    isDark ? "" : "mix-blend-multiply"
                  }`}
                />
              </span>
              <span
                className={`font-display text-lg sm:text-xl font-extrabold leading-none tracking-[-0.03em] ${
                  isDark ? "text-white" : "text-[#0B2545]"
                }`}
              >
                CivicRewards
              </span>
            </Link>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary directory navigation"
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            <Link
              to="/councillor"
              className={`whitespace-nowrap shrink-0 underline-offset-4 hover:underline ${
                isDark ? "text-emerald-300" : "text-[#062820]"
              }`}
            >
              Councillor Directory
            </Link>
            <Link
              to="/candidates"
              className={`whitespace-nowrap shrink-0 underline-offset-4 hover:underline transition-colors ${
                isDark ? "text-slate-300 hover:text-white" : "text-[#4B5563] hover:text-[#141920]"
              }`}
            >
              2026 Candidates
            </Link>
            <Link
              to="/councillor/dashboard"
              className={`whitespace-nowrap shrink-0 underline-offset-4 hover:underline transition-colors ${
                isDark ? "text-slate-300 hover:text-white" : "text-[#4B5563] hover:text-[#141920]"
              }`}
            >
              Councillor Portal
            </Link>
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 underline-offset-4 hover:underline transition-colors ${
                isDark ? "text-slate-300 hover:text-white" : "text-[#4B5563] hover:text-[#141920]"
              }`}
            >
              Home
            </Link>
          </nav>

          {/* Zone 3: Quick Mobile Link (Report Issue lives in floating bottom CTA) */}
          <div className="flex items-center gap-2 shrink-0 md:hidden">
            <Link
              to="/candidates"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold border transition whitespace-nowrap shrink-0 ${
                isDark
                  ? "bg-white/5 text-slate-200 border-white/10"
                  : "bg-[#F7F6F2] text-[#141920] border-[#DFD9CC]"
              }`}
            >
              <Vote className="size-3.5 shrink-0" />
              <span>2026</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Atmospheric Editorial Hero & Floating Search Dock */}
      <section className="relative overflow-hidden bg-[#061814] text-white border-b border-white/10">
        {/* Subtle Architectural Topographic Grid Backdrop */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
          preserveAspectRatio="none"
          viewBox="0 0 1440 460"
        >
          <defs>
            <pattern id="councillor-dir-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#34D399"
                strokeWidth="0.6"
                strokeOpacity="0.45"
              />
            </pattern>
            <radialGradient id="councillor-dir-glow" cx="50%" cy="20%" r="70%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#062820" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#061814" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1440" height="460" fill="url(#councillor-dir-grid)" />
          <rect width="1440" height="460" fill="url(#councillor-dir-glow)" />
        </svg>

        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-7 pb-8 sm:pt-11 sm:pb-12">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-emerald-300/90 uppercase">
              South Africa Municipal Directory · 9 Major Metros · LGE 2026
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance leading-[1.06]">
              Explore your local{" "}
              <span className="ward115-font-serif italic font-normal text-emerald-300">
                Ward Councillors.
              </span>
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-300/90 max-w-2xl mx-auto leading-relaxed">
              Browse sitting ward councillors, verified WhatsApp &amp; Telegram community groups,
              interactive ward boundaries, and 2026 candidate ballots across South Africa.
            </p>
          </div>

          {/* Floating Metro Category Tiles + Unified Search Dock (Inspired by Modern Directory Hero) */}
          <div className="mt-6 sm:mt-8 mx-auto max-w-4xl">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 mb-3 w-full">
              {heroQuickMetros.map((m) => {
                const profile = MUNICIPALITY_PROFILES[m.id];
                const isSelected = m.id === selectedId;
                const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-[40px] text-[11px] sm:text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                      isSelected
                        ? "bg-white text-[#062820] border-white shadow-[0_12px_30px_-10px_rgba(255,255,255,0.45)] -translate-y-0.5"
                        : "bg-white/[0.08] text-white/90 border-white/15 hover:bg-white/[0.15] hover:border-white/30"
                    }`}
                  >
                    <Building2
                      className={`size-3.5 shrink-0 ${
                        isSelected ? "text-[#065F46]" : "text-emerald-300"
                      }`}
                    />
                    <span className="truncate">{profile?.shortLabel ?? m.abbreviation}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums shrink-0 ${
                        isSelected ? "text-[#065F46]" : "text-emerald-200/80"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setShowMore(true);
                  desktopMuniScrollRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                  });
                }}
                className="w-full min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-[40px] text-[11px] sm:text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-[0.97]"
              >
                <Compass className="size-3.5 shrink-0" />
                <span className="truncate">
                  All {moreMunicipalities.length || 215} Municipalities
                </span>
              </button>
            </div>

            {/* Floating Search & Workspace Controls Dock */}
            <div
              className={`rounded-2xl p-2 sm:p-2.5 border shadow-[0_24px_50px_-18px_rgba(0,0,0,0.65)] transition-colors ${
                isDark ? "bg-[#0D1520] border-white/15" : "bg-white border-white/80 text-[#141920]"
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
                <div className="flex-1 min-w-0">
                  <PredictiveSearchInput
                    size="md"
                    value={search}
                    onChange={setSearch}
                    localSuggestions={localWardSuggestions}
                    onSelectSuggestion={handleSelectMainSuggestion}
                    scope="councillor"
                    municipalityId={selectedId}
                    municipalitySlug={candidateSlugForSelected}
                    isDark={isDark}
                    placeholder="Search ward #, councillor name, suburb, political party, or metro..."
                  />
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div
                    role="tablist"
                    aria-label="Directory layout"
                    className={`inline-flex items-center gap-1 rounded-xl p-1 border ${
                      isDark ? "border-white/10 bg-[#080D14]" : "border-[#E5E2D9] bg-[#F3F1EC]"
                    }`}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "wards"}
                      onClick={() => setTab("wards")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        tab === "wards"
                          ? isDark
                            ? "bg-[#10B981] text-[#041B15]"
                            : "bg-[#062820] text-white shadow-xs"
                          : isDark
                            ? "text-slate-300 hover:text-white"
                            : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      <LayoutGrid className="size-3.5 shrink-0" />
                      <span>Cards</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "councillors"}
                      onClick={() => setTab("councillors")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        tab === "councillors"
                          ? isDark
                            ? "bg-[#10B981] text-[#041B15]"
                            : "bg-[#062820] text-white shadow-xs"
                          : isDark
                            ? "text-slate-300 hover:text-white"
                            : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      <Rows3 className="size-3.5 shrink-0" />
                      <span>List</span>
                    </button>
                  </div>

                  {/* Light / Dark Mode Switch cleanly integrated in workspace toolbar */}
                  <div
                    role="group"
                    aria-label="Color theme"
                    className={`inline-flex items-center rounded-xl p-1 border shrink-0 ${
                      isDark ? "border-white/10 bg-[#080D14]" : "border-[#E5E2D9] bg-[#F3F1EC]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setTheme("light")}
                      aria-pressed={theme === "light"}
                      title="Light mode"
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        !isDark
                          ? "bg-white text-[#062820] shadow-xs"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Sun className="size-3.5 text-[#D97706]" />
                      <span className="hidden sm:inline">Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme("dark")}
                      aria-pressed={theme === "dark"}
                      title="Dark mode"
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        isDark
                          ? "bg-[#131C2E] text-emerald-400 shadow-xs"
                          : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      <Moon className="size-3.5" />
                      <span className="hidden sm:inline">Dark</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Full-Width Quantitative Summary Strip (Unboxed Tabular Metrics) */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-300 tabular-nums">
              <span>
                <strong className="text-white font-semibold">{wards.length}</strong> sitting wards
                in {selected.abbreviation}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                <strong className="text-emerald-300 font-semibold">{approvedCount}</strong> verified
                active ward desks
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                <strong className="text-white font-semibold">
                  {moreMunicipalities.length || 215}
                </strong>{" "}
                municipalities in 2026 database
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
        <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
          {/* Mobile Scroll-Highlighted Municipal Panel Strip (< md) */}
          <div className="w-full md:hidden space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <p
                className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                  isDark ? "text-slate-300" : "text-[#062820]"
                }`}
              >
                Municipalities ({TOP_MUNICIPALITIES.length})
              </p>
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className={`text-xs font-bold inline-flex items-center gap-1 min-h-[36px] px-2 -mr-2 cursor-pointer active:scale-95 ${
                  isDark ? "text-emerald-400" : "text-[#065F46]"
                }`}
              >
                {showMore ? "Hide 2026 DB" : `+${otherMunicipalities.length || 206} more`}
                <ChevronDown
                  className={`size-3.5 transition-transform ${showMore ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <div
              ref={mobileMuniScrollRef}
              onScroll={handleMobileStripScroll}
              className="flex gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory touch-scroll-x"
            >
              {TOP_MUNICIPALITIES.map((m) => {
                const panelKey = `metro-${m.id}`;
                const active = m.id === selectedId;
                const scrollHighlighted = scrollFocusedMuniKey === panelKey && !active;
                const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
                const meta = MUNICIPALITY_PROFILES[m.id];

                return (
                  <button
                    key={m.id}
                    type="button"
                    data-muni-panel={panelKey}
                    onClick={() => setSelectedId(m.id)}
                    className={`snap-start shrink-0 w-[210px] text-left rounded-xl p-3 border transition-all duration-200 cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-[#0F2A22] border-emerald-400 text-white shadow-[0_8px_24px_-10px_rgba(16,185,129,0.5)]"
                          : "bg-[#062820] border-[#062820] text-white shadow-[0_10px_24px_-10px_rgba(6,40,32,0.5)]"
                        : scrollHighlighted
                          ? isDark
                            ? "bg-[#131E30] border-emerald-400/55 text-white -translate-y-0.5"
                            : "bg-white border-[#065F46]/60 text-[#141920] shadow-md -translate-y-0.5"
                          : isDark
                            ? "bg-[#0D1422] border-white/10 text-slate-200"
                            : "bg-white border-[#DFD9CC] text-[#141920]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                          active
                            ? "text-emerald-300"
                            : isDark
                              ? "text-emerald-400/80"
                              : "text-[#065F46]"
                        }`}
                      >
                        {meta?.province ?? "Metro"}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums ${
                          active ? "text-emerald-200" : isDark ? "text-slate-400" : "text-[#6B7280]"
                        }`}
                      >
                        {count}w
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold mt-1 truncate">
                      {meta?.shortLabel ?? m.name}
                    </p>
                  </button>
                );
              })}
            </div>

            {showMore && (
              <div
                className={`rounded-xl p-3.5 border ${
                  isDark ? "bg-[#0D1422] border-white/10" : "bg-white border-[#DFD9CC]"
                }`}
              >
                <p className={`text-xs mb-2 ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
                  Browse all {otherMunicipalities.length || 206} South African municipalities:
                </p>
                <div className="mb-2.5">
                  <PredictiveSearchInput
                    size="sm"
                    value={moreSearch}
                    onChange={setMoreSearch}
                    localSuggestions={localMoreMuniSuggestions}
                    enableRemoteSearch={false}
                    scope="candidates"
                    isDark={isDark}
                    placeholder="Type municipality or province..."
                    onSelectSuggestion={(item) => {
                      if (item.municipalitySlug) {
                        navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
                      }
                    }}
                  />
                </div>
                <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                  {filteredMoreMunicipalities.map((m) => (
                    <Link
                      key={m.slug}
                      to="/candidates"
                      search={{ m: m.slug }}
                      className={`rounded-xl px-3 py-2.5 text-xs font-bold border transition ${
                        isDark
                          ? "border-white/10 bg-[#111927] text-white hover:border-emerald-400/50"
                          : "border-[#E5E2D9] bg-[#FAF9F5] text-[#141920] hover:border-[#065F46]"
                      }`}
                    >
                      <span className="block truncate font-bold">{m.name}</span>
                      <span
                        className={`block text-[10px] font-medium mt-0.5 tabular-nums ${
                          isDark ? "text-slate-400" : "text-[#6B7280]"
                        }`}
                      >
                        {m.province} · {m.wardCount} wards
                      </span>
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>

          {/* Desktop Left Municipal Panel Rail (Scroll-Reactive & Hover-Highlighted Panels) */}
          <aside className="hidden md:block md:w-[300px] lg:w-[330px] shrink-0 sticky top-[74px]">
            <div
              className={`rounded-2xl border overflow-hidden transition-colors ${
                isDark
                  ? "border-white/10 bg-[#0D1422]"
                  : "border-[#DFD9CC] bg-white shadow-[0_14px_34px_-24px_rgba(20,25,32,0.28)]"
              }`}
            >
              <div
                className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
                  isDark ? "border-white/10 bg-[#0F1828]" : "border-[#ECE9E0] bg-[#FAF9F5]"
                }`}
              >
                <div>
                  <p
                    className={`font-display text-sm font-bold tracking-tight ${
                      isDark ? "text-white" : "text-[#141920]"
                    }`}
                  >
                    Municipalities
                  </p>
                  <p
                    className={`text-[11px] tabular-nums ${
                      isDark ? "text-slate-400" : "text-[#6B7280]"
                    }`}
                  >
                    Scroll or hover to highlight panels
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    isDark ? "text-emerald-300" : "text-[#065F46]"
                  }`}
                >
                  {TOP_MUNICIPALITIES.length} Metros
                </span>
              </div>

              <div
                ref={desktopMuniScrollRef}
                onScroll={handleDesktopRailScroll}
                className="p-3 space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto"
              >
                {TOP_MUNICIPALITIES.map((m) => (
                  <MunicipalitySidebarPanel
                    key={m.id}
                    municipality={m}
                    wardCount={(WARDS_BY_MUNICIPALITY[m.id] ?? []).length}
                    verifiedCount={
                      (WARDS_BY_MUNICIPALITY[m.id] ?? []).filter((w) => w.approved).length
                    }
                    isSelected={m.id === selectedId}
                    isHovered={hoveredMuniKey === `metro-${m.id}`}
                    isScrollFocused={scrollFocusedMuniKey === `metro-${m.id}`}
                    isDark={isDark}
                    onSelect={() => setSelectedId(m.id)}
                    onHoverStart={() => setHoveredMuniKey(`metro-${m.id}`)}
                    onHoverEnd={() =>
                      setHoveredMuniKey((prev) => (prev === `metro-${m.id}` ? null : prev))
                    }
                  />
                ))}

                {/* Expandable Panel Group for All 206+ Other SA Municipalities */}
                <div
                  className={`pt-2 mt-2 border-t ${
                    isDark ? "border-white/10" : "border-[#ECE9E0]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowMore((v) => !v)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold border transition-all duration-200 cursor-pointer ${
                      isDark
                        ? "border-white/10 bg-[#121B2D] text-slate-200 hover:border-emerald-400/50 hover:bg-[#162238]"
                        : "border-[#DFD9CC] bg-[#F7F6F2] text-[#141920] hover:border-[#065F46] hover:bg-white"
                    }`}
                  >
                    <span className="truncate">
                      {showMore
                        ? "Collapse 2026 Municipalities"
                        : `Explore all municipalities${otherMunicipalities.length ? ` (+${otherMunicipalities.length})` : ""}`}
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 transition-transform ${showMore ? "rotate-180" : ""}`}
                    />
                  </button>

                  {showMore && (
                    <div className="mt-2.5 space-y-2">
                      <p
                        className={`text-[11px] px-1 leading-snug ${
                          isDark ? "text-slate-400" : "text-[#4B5563]"
                        }`}
                      >
                        Select any South African municipality to open its 2026 candidate wards:
                      </p>
                      <PredictiveSearchInput
                        size="sm"
                        value={moreSearch}
                        onChange={setMoreSearch}
                        localSuggestions={localMoreMuniSuggestions}
                        enableRemoteSearch={false}
                        scope="candidates"
                        isDark={isDark}
                        placeholder="Filter municipality or province..."
                        onSelectSuggestion={(item) => {
                          if (item.municipalitySlug) {
                            navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
                          }
                        }}
                      />

                      <div className="space-y-1.5 pt-1">
                        {filteredMoreMunicipalities.map((m) => {
                          const panelKey = `other-${m.slug}`;
                          const highlighted =
                            hoveredMuniKey === panelKey || scrollFocusedMuniKey === panelKey;
                          return (
                            <Link
                              key={m.slug}
                              to="/candidates"
                              search={{ m: m.slug }}
                              data-muni-panel={panelKey}
                              onMouseEnter={() => setHoveredMuniKey(panelKey)}
                              onMouseLeave={() =>
                                setHoveredMuniKey((prev) => (prev === panelKey ? null : prev))
                              }
                              className={`block rounded-xl p-3 border transition-all duration-200 ${
                                highlighted
                                  ? isDark
                                    ? "bg-[#142238] border-emerald-400/60 text-white -translate-y-0.5 shadow-[0_10px_24px_-12px_rgba(16,185,129,0.35)]"
                                    : "bg-white border-[#065F46]/65 text-[#141920] -translate-y-0.5 shadow-[0_10px_24px_-14px_rgba(6,40,32,0.28)]"
                                  : isDark
                                    ? "bg-[#0B111C] border-white/10 text-slate-200 hover:border-emerald-400/45"
                                    : "bg-[#FAF9F5] border-[#E5E2D9] text-[#141920] hover:bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold truncate">{m.name}</span>
                                <ChevronRight
                                  className={`size-3.5 shrink-0 transition-transform ${
                                    highlighted ? "translate-x-0.5 text-emerald-500" : "opacity-50"
                                  }`}
                                />
                              </div>
                              <p
                                className={`text-[11px] mt-0.5 tabular-nums ${
                                  isDark ? "text-slate-400" : "text-[#6B7280]"
                                }`}
                              >
                                {m.province ?? "South Africa"} · {m.wardCount} wards
                              </p>
                            </Link>
                          );
                        })}
                        {filteredMoreMunicipalities.length === 0 &&
                          otherMunicipalities.length > 0 && (
                            <p
                              className={`text-xs px-1 py-2 ${
                                isDark ? "text-slate-400" : "text-[#6B7280]"
                              }`}
                            >
                              No municipality matches &ldquo;{moreSearch}&rdquo;.
                            </p>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Explorer Canvas — Ward & Councillor Directory Cards */}
          <section className="flex-1 min-w-0 w-full">
            {/* Active Metro Editorial Heading + Party Filter Toolbar */}
            <div
              className={`rounded-2xl p-4 sm:p-5 border transition-colors ${
                isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="min-w-0">
                  <div
                    className={`flex flex-wrap items-center gap-2 text-xs font-mono ${
                      isDark ? "text-emerald-300" : "text-[#065F46]"
                    }`}
                  >
                    <Landmark className="size-3.5 shrink-0" />
                    <span>{MUNICIPALITY_PROFILES[selected.id]?.province ?? "South Africa"}</span>
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <span>
                      {MUNICIPALITY_PROFILES[selected.id]?.regionLabel ?? selected.abbreviation}
                    </span>
                  </div>
                  <h2
                    className={`mt-1 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-balance ${
                      isDark ? "text-white" : "text-[#141920]"
                    }`}
                  >
                    {selected.name}
                  </h2>
                  <p
                    className={`text-xs sm:text-[13px] mt-1 tabular-nums ${
                      isDark ? "text-slate-400" : "text-[#4B5563]"
                    }`}
                  >
                    {wards.length === 0
                      ? "This municipality isn't connected yet — check back soon."
                      : `Showing ${filteredWards.length} of ${wards.length} sitting ward${
                          wards.length === 1 ? "" : "s"
                        }${partyFilter !== "all" ? ` · ${partyFilter}` : ""}`}
                  </p>
                </div>

                {candidateSlugForSelected && (
                  <Link
                    to="/candidates"
                    search={{ m: candidateSlugForSelected }}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition whitespace-nowrap shrink-0 self-start lg:self-center ${
                      isDark
                        ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        : "border-[#062820]/20 bg-[#F7F6F2] text-[#062820] hover:bg-[#062820] hover:text-white"
                    }`}
                  >
                    <Vote className="size-3.5 shrink-0" />
                    <span>View 2026 {selected.abbreviation} Candidates</span>
                    <ArrowRight className="size-3.5 shrink-0" />
                  </Link>
                )}
              </div>

              {/* Interactive Party & Verified Filter Buttons */}
              {wards.length > 0 && (
                <div
                  className={`mt-4 pt-3.5 border-t flex flex-wrap items-center gap-2 ${
                    isDark ? "border-white/10" : "border-[#ECE9E0]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPartyFilter("all")}
                    className={`rounded-lg px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums active:scale-[0.97] ${
                      partyFilter === "all"
                        ? isDark
                          ? "bg-white text-[#062820] border-white"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "bg-[#0B111C] border-white/10 text-slate-300 hover:text-white"
                          : "bg-[#FAF9F5] border-[#DFD9CC] text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    All Wards ({wards.length})
                  </button>
                  {approvedCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPartyFilter((prev) => (prev === "verified" ? "all" : "verified"))
                      }
                      className={`rounded-lg px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums active:scale-[0.97] ${
                        partyFilter === "verified"
                          ? isDark
                            ? "bg-emerald-500 border-emerald-400 text-[#041B15]"
                            : "bg-[#065F46] border-[#065F46] text-white"
                          : isDark
                            ? "bg-[#0B111C] border-white/10 text-emerald-300 hover:border-emerald-400/45"
                            : "bg-[#FAF9F5] border-[#DFD9CC] text-[#065F46] hover:border-[#065F46]"
                      }`}
                    >
                      Verified Active ({approvedCount})
                    </button>
                  )}
                  {topParties.map((p) => {
                    const active = partyFilter.toLowerCase() === p.name.toLowerCase();
                    const pTheme = getPartyTheme(p.name);
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setPartyFilter((prev) => (prev === p.name ? "all" : p.name))}
                        style={
                          active
                            ? {
                                backgroundColor: pTheme.editorial.royal,
                                borderColor: pTheme.editorial.royal,
                              }
                            : undefined
                        }
                        className={`rounded-lg px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums active:scale-[0.97] ${
                          active
                            ? "text-white"
                            : isDark
                              ? "bg-[#0B111C] border-white/10 text-slate-300 hover:text-white"
                              : "bg-[#FAF9F5] border-[#DFD9CC] text-[#4B5563] hover:text-[#141920]"
                        }`}
                      >
                        {p.abbrev} ({p.count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Results Grid / List */}
            {wards.length === 0 ? (
              <div
                className={`mt-5 rounded-2xl p-10 text-center border ${
                  isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  Not yet connected
                </p>
                <p
                  className={`text-xs mt-1.5 max-w-md mx-auto ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  We don&apos;t have ward data for {selected.name} yet. More municipalities are
                  being added continuously.
                </p>
              </div>
            ) : filteredWards.length === 0 ? (
              <div
                className={`mt-5 rounded-2xl p-10 text-center border ${
                  isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  No wards match your filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPartyFilter("all");
                  }}
                  className={`mt-3 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    isDark
                      ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                      : "bg-[#062820] text-white hover:bg-[#065F46]"
                  }`}
                >
                  Reset Filters
                </button>
              </div>
            ) : tab === "wards" ? (
              <div className="mt-5 grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
                {filteredWards.map((w) => {
                  const key = `${w.municipalityId}-${w.wardNumber}`;
                  return (
                    <WardCard
                      key={key}
                      ward={w}
                      cachedSummary={wardSummaries[key]}
                      isDark={isDark}
                      onPrefetch={() =>
                        prefetchWardProfile(
                          queryClient,
                          w.municipalityId,
                          w.wardNumber,
                          w.regionName,
                        )
                      }
                    />
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-3">
                {filteredWards.map((w) => {
                  const key = `${w.municipalityId}-${w.wardNumber}`;
                  return (
                    <CouncillorRow
                      key={key}
                      ward={w}
                      cachedSummary={wardSummaries[key]}
                      isDark={isDark}
                      onPrefetch={() =>
                        prefetchWardProfile(
                          queryClient,
                          w.municipalityId,
                          w.wardNumber,
                          w.regionName,
                        )
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function MunicipalitySidebarPanel({
  municipality: m,
  wardCount,
  verifiedCount,
  isSelected,
  isHovered,
  isScrollFocused,
  isDark,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  municipality: Municipality;
  wardCount: number;
  verifiedCount: number;
  isSelected: boolean;
  isHovered: boolean;
  isScrollFocused: boolean;
  isDark: boolean;
  onSelect: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
}) {
  const profile = MUNICIPALITY_PROFILES[m.id];
  const highlighted = !isSelected && (isHovered || isScrollFocused);

  return (
    <button
      type="button"
      data-muni-panel={`metro-${m.id}`}
      onClick={onSelect}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      onFocus={onHoverStart}
      onBlur={onHoverEnd}
      className={`group w-full text-left rounded-xl p-3.5 border transition-all duration-200 cursor-pointer relative overflow-hidden ${
        isSelected
          ? isDark
            ? "bg-gradient-to-br from-[#0F2C23] to-[#0A1D24] border-emerald-400 text-white shadow-[0_14px_30px_-14px_rgba(16,185,129,0.5)]"
            : "bg-gradient-to-br from-[#062820] to-[#0A3A31] border-[#062820] text-white shadow-[0_14px_30px_-14px_rgba(6,40,32,0.55)]"
          : highlighted
            ? isDark
              ? "bg-gradient-to-br from-[#142136] to-[#101B2C] border-emerald-400/60 text-white -translate-y-0.5 shadow-[0_12px_26px_-14px_rgba(16,185,129,0.38)]"
              : "bg-white border-[#065F46]/65 text-[#141920] -translate-y-0.5 shadow-[0_12px_26px_-14px_rgba(6,40,32,0.28)]"
            : isDark
              ? "bg-[#0B111C] border-white/10 text-slate-200"
              : "bg-[#FAF9F5] border-[#E6E2D8] text-[#141920]"
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`size-9 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold tracking-tight shrink-0 transition-colors ${
              isSelected
                ? "bg-white/15 text-emerald-200 border border-white/20"
                : highlighted
                  ? isDark
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                    : "bg-[#062820] text-white"
                  : isDark
                    ? "bg-white/5 text-slate-300 border border-white/10"
                    : "bg-white text-[#062820] border border-[#DFD9CC]"
            }`}
          >
            {m.abbreviation.slice(0, 4)}
          </div>

          <div className="min-w-0">
            <p
              className={`font-mono text-[10px] font-semibold uppercase tracking-wider truncate ${
                isSelected
                  ? "text-emerald-300"
                  : highlighted
                    ? isDark
                      ? "text-emerald-300"
                      : "text-[#065F46]"
                    : isDark
                      ? "text-slate-400"
                      : "text-[#6B7280]"
              }`}
            >
              {profile?.province ?? "South Africa"}
            </p>
            <p className="font-display text-[13.5px] font-bold leading-snug truncate mt-0.5">
              {profile?.shortLabel ?? m.name}
            </p>
          </div>
        </div>

        <ChevronRight
          className={`size-4 shrink-0 mt-1 transition-transform duration-200 ${
            isSelected
              ? "text-emerald-300 translate-x-0.5"
              : highlighted
                ? "text-emerald-500 translate-x-0.5"
                : isDark
                  ? "text-slate-500"
                  : "text-[#9CA3AF]"
          }`}
        />
      </div>

      <div
        className={`mt-2.5 pt-2 border-t flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
          isSelected
            ? "border-white/15 text-emerald-100/90"
            : highlighted
              ? isDark
                ? "border-emerald-400/25 text-slate-200"
                : "border-[#E6E2D8] text-[#374151]"
              : isDark
                ? "border-white/5 text-slate-400"
                : "border-[#EBE8DF] text-[#6B7280]"
        }`}
      >
        <span>{wardCount} wards</span>
        <span>{verifiedCount > 0 ? `${verifiedCount} active desk` : profile?.regionLabel}</span>
      </div>
    </button>
  );
}

function CouncillorPortraitPanel({
  photoSrc,
  displayName,
  municipalityId,
  wardNumber,
  initials,
  theme,
  sizeClass,
  compact = false,
}: {
  photoSrc: string | null;
  displayName: string;
  municipalityId: string;
  wardNumber: string;
  initials: string;
  theme: PartyTheme;
  sizeClass: string;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  const showImage = Boolean(photoSrc && !imgFailed);

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${sizeClass}`}
      style={{
        background: `linear-gradient(155deg, ${theme.editorial.navy} 0%, ${theme.editorial.heroMid} 58%, ${theme.editorial.charcoal} 100%)`,
      }}
    >
      {showImage ? (
        <>
          <img
            src={photoSrc!}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 flex items-center justify-between gap-1 text-white">
            <span className="font-mono text-[10px] font-bold tracking-wider uppercase tabular-nums">
              Ward {wardNumber}
            </span>
            <span className="font-mono text-[10px] font-bold tracking-wider uppercase opacity-90">
              {theme.abbrev}
            </span>
          </div>
        </>
      ) : (
        <MunicipalBannerPortrait
          municipalityId={municipalityId}
          wardNumber={wardNumber}
          initials={initials}
          theme={theme}
          variant={compact ? "compact" : "card"}
        />
      )}
    </div>
  );
}

function WardCard({
  ward: w,
  cachedSummary,
  isDark,
  onPrefetch,
}: {
  ward: WardListing;
  cachedSummary: CachedWardSummary | undefined;
  isDark: boolean;
  onPrefetch: () => void;
}) {
  const { names, more } = splitNeighbourhoods(w.regionName);
  const theme = getPartyTheme(w.party);
  const isWard115Coj = w.municipalityId === "coj" && w.wardNumber === "115";
  const unclaimed = !isWard115Coj && !w.councillorName;
  const displayName = isWard115Coj
    ? "Mark Van der Merwe"
    : w.councillorName
      ? w.councillorName
      : `Unclaimed Ward ${w.wardNumber}`;

  const { given, surname } = splitEditorialPersonName(displayName);
  const photoSrc =
    cachedSummary?.photoUrl ??
    (isWard115Coj ? "/assets/aistudio/image_739836aa_82c30e0e.jpg" : null);

  const areaText =
    names.length > 0 && w.regionName !== "Area not yet listed"
      ? `${names.slice(0, 3).join(" · ")}${
          more > 0 || names.length > 3 ? ` (+${more || names.length - 3} more)` : ""
        }`
      : "Ward neighbourhoods mapped inside";

  const openCount = cachedSummary?.openCount;

  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      preload="intent"
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      onTouchStart={onPrefetch}
      className={`group flex flex-col sm:flex-row items-stretch h-full rounded-xl overflow-hidden border transition-all duration-200 hover:-translate-y-0.5 ${
        isDark
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/55 shadow-[0_12px_30px_-20px_rgba(0,0,0,0.85)]"
          : "bg-white border-[#E4E0D6] text-[#141920] hover:border-[#062820]/45 hover:shadow-[0_16px_36px_-22px_rgba(20,25,32,0.3)]"
      }`}
    >
      {/* Large Left Portrait Frame (Mark-Style Editorial Portrait Split) */}
      <CouncillorPortraitPanel
        photoSrc={photoSrc}
        displayName={isWard115Coj ? "Councillor Mark Van der Merwe" : displayName}
        municipalityId={w.municipalityId}
        wardNumber={w.wardNumber}
        initials={getCouncillorInitials(w.councillorName, w.wardNumber)}
        theme={theme}
        sizeClass="w-full sm:w-[158px] md:w-[168px] aspect-[4/3] sm:aspect-auto sm:min-h-[214px]"
      />

      {/* Right Content Column */}
      <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div>
          {/* Clean Unboxed Typographic Metadata Kicker */}
          <div
            className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-semibold tracking-wide tabular-nums ${
              isDark ? "text-slate-400" : "text-[#4B5563]"
            }`}
          >
            <span style={{ color: isDark ? theme.darkAccent : theme.accent }}>
              Ward {w.wardNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{w.party ?? theme.abbrev}</span>
            {w.approved && (
              <>
                <span aria-hidden="true">·</span>
                <span className={isDark ? "text-emerald-300" : "text-[#065F46]"}>Verified</span>
              </>
            )}
          </div>

          {/* Editorial Serif Name Matching Mark's Spread */}
          <h3
            className={`mt-2 ward115-font-serif text-[25px] sm:text-[27px] leading-[1.06] tracking-tight line-clamp-2 ${
              unclaimed
                ? isDark
                  ? "text-slate-400 italic"
                  : "text-[#6B7280] italic"
                : isDark
                  ? "text-white"
                  : "text-[#141920]"
            }`}
          >
            {unclaimed ? (
              displayName
            ) : (
              <>
                {given ? `${given} ` : ""}
                <em style={{ color: isDark ? theme.darkAccent : theme.accent }}>{surname}.</em>
              </>
            )}
          </h3>

          <p
            className={`mt-2 text-xs leading-relaxed line-clamp-2 ${
              isDark ? "text-slate-300" : "text-[#4B5563]"
            }`}
          >
            <MapPin className="inline size-3 mr-1 -mt-0.5 opacity-70" />
            {areaText}
          </p>
        </div>

        {/* Hairline Footer */}
        <div
          className={`pt-3 border-t flex items-center justify-between gap-2 text-xs tabular-nums ${
            isDark ? "border-white/10" : "border-[#ECE9E0]"
          }`}
        >
          <span className={isDark ? "text-slate-400" : "text-[#6B7280]"}>
            {w.residentEstimate ? (
              w.residentEstimate
            ) : openCount != null ? (
              <>{openCount} active reports</>
            ) : (
              <>Ward {w.wardNumber} desk</>
            )}
          </span>
          <span
            className="inline-flex items-center gap-1 font-display font-bold whitespace-nowrap group-hover:translate-x-0.5 transition-transform shrink-0"
            style={{ color: isDark ? theme.darkAccent : theme.accent }}
          >
            Open ward
            <ArrowRight className="size-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function CouncillorRow({
  ward: w,
  cachedSummary,
  isDark,
  onPrefetch,
}: {
  ward: WardListing;
  cachedSummary: CachedWardSummary | undefined;
  isDark: boolean;
  onPrefetch: () => void;
}) {
  const theme = getPartyTheme(w.party);
  const isWard115Coj = w.municipalityId === "coj" && w.wardNumber === "115";
  const unclaimed = !isWard115Coj && !w.councillorName;
  const displayName = isWard115Coj
    ? "Mark Van der Merwe"
    : unclaimed
      ? `Unclaimed Ward ${w.wardNumber}`
      : w.councillorName!;
  const { given, surname } = splitEditorialPersonName(displayName);
  const photoSrc =
    cachedSummary?.photoUrl ??
    (isWard115Coj ? "/assets/aistudio/image_739836aa_82c30e0e.jpg" : null);
  const openCount = cachedSummary?.openCount;

  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      preload="intent"
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      onTouchStart={onPrefetch}
      className={`group flex items-stretch justify-between gap-3 sm:gap-5 rounded-xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
        isDark
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/55"
          : "bg-white border-[#E4E0D6] text-[#141920] hover:border-[#062820]/45 hover:shadow-md"
      }`}
    >
      <div className="min-w-0 flex items-stretch gap-3.5 sm:gap-5 flex-1">
        {/* Bigger Rectangular Left Portrait Frame */}
        <CouncillorPortraitPanel
          photoSrc={photoSrc}
          displayName={displayName}
          municipalityId={w.municipalityId}
          wardNumber={w.wardNumber}
          initials={getCouncillorInitials(w.councillorName, w.wardNumber)}
          theme={theme}
          compact
          sizeClass="w-24 sm:w-32 min-h-[112px]"
        />

        <div className="min-w-0 flex-1 py-3.5 pr-2 flex flex-col justify-center">
          <div
            className={`flex items-center gap-2 flex-wrap font-mono text-[11px] font-semibold tabular-nums ${
              isDark ? "text-slate-400" : "text-[#4B5563]"
            }`}
          >
            <span style={{ color: isDark ? theme.darkAccent : theme.accent }}>
              Ward {w.wardNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{w.party ?? theme.abbrev}</span>
            {w.approved && (
              <>
                <span aria-hidden="true">·</span>
                <span className={isDark ? "text-emerald-300" : "text-[#065F46]"}>Verified</span>
              </>
            )}
          </div>

          <p
            className={`mt-1 ward115-font-serif text-xl sm:text-2xl leading-tight truncate ${
              unclaimed
                ? isDark
                  ? "italic text-slate-400"
                  : "italic text-[#6B7280]"
                : isDark
                  ? "text-white"
                  : "text-[#141920]"
            }`}
          >
            {unclaimed ? (
              displayName
            ) : (
              <>
                {given ? `${given} ` : ""}
                <em style={{ color: isDark ? theme.darkAccent : theme.accent }}>{surname}.</em>
              </>
            )}
          </p>

          <p
            className={`font-body text-xs mt-1 truncate ${
              isDark ? "text-[#94A3B8]" : "text-[#4B5563]"
            }`}
          >
            {w.regionName}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end justify-center gap-1 pr-4 sm:pr-5 shrink-0 tabular-nums">
        {w.residentEstimate ? (
          <span
            className={`hidden sm:inline font-mono text-[11px] font-semibold whitespace-nowrap ${
              isDark ? "text-[#34D399]" : "text-[#065F46]"
            }`}
          >
            {w.residentEstimate}
          </span>
        ) : openCount != null ? (
          <span
            className={`hidden sm:inline font-mono text-[11px] font-semibold whitespace-nowrap ${
              isDark ? "text-[#38BDF8]" : "text-[#065F46]"
            }`}
          >
            {openCount} active reports
          </span>
        ) : null}
        <span
          className="inline-flex items-center gap-1 font-display text-xs font-bold whitespace-nowrap group-hover:translate-x-0.5 transition-transform"
          style={{ color: isDark ? theme.darkAccent : theme.accent }}
        >
          Open ward
          <ArrowRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}
