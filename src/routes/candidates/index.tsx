import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  Home,
  LayoutGrid,
  MapPin,
  Moon,
  Smartphone,
  Sun,
  Users,
} from "lucide-react";
import {
  getCandidateMunicipalities,
  getCandidatesForMunicipality,
  type CandidateMunicipality,
  type CandidateWardSummary,
  type MunicipalityCandidateItem,
} from "@/lib/electionCandidateDirectory";
import {
  getShadowClaimsForCandidates,
  type ShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";
import type { PredictiveSuggestion } from "@/lib/predictiveSearch";
import { PredictiveSearchInput } from "@/components/PredictiveSearchInput";
import { getPartyTheme } from "@/components/councillor/partyTheme";
import {
  useDirectoryTheme,
  usePersistedPreference,
} from "@/components/councillor/useDirectoryTheme";
import { useDragToScroll } from "@/lib/useTouchGestures";
import {
  CandidateListRow,
  CandidateLongCardModal,
  CandidateShortCard,
  ClaimModal,
  ReportModal,
  type CandidateCardSubject,
} from "@/components/candidates/CandidateCards";

type CandidateExplorerTab = "cards" | "list" | "wards";

const isValidCandidateTab = (v: string): v is CandidateExplorerTab =>
  v === "cards" || v === "list" || v === "wards";

const FEATURED_SLUGS = [
  "city-of-johannesburg-jhb",
  "city-of-cape-town-cpt",
  "ethekwini-eth",
  "city-of-tshwane-tsh",
  "ekurhuleni-eku",
  "nelson-mandela-bay-nma",
  "buffalo-city-buf",
  "mangaung-man",
  "the-msunduzi-kzn225",
];

const DEFAULT_CANDIDATE_MUNICIPALITY = "city-of-johannesburg-jhb";
const CANDIDATES_PAGE_SIZE = 36;

function validateSearch(search: Record<string, unknown>): { m?: string } {
  const m = search["m"];
  return typeof m === "string" && m.trim() ? { m: m.trim() } : {};
}

export const Route = createFileRoute("/candidates/")({
  validateSearch,
  head: () => ({
    meta: [
      { title: "2026 Election Candidates — CivicRewards" },
      {
        name: "description",
        content:
          "Every ward councillor candidate standing in South Africa's 2026 local government elections across all municipalities.",
      },
    ],
  }),
  component: CandidateDirectoryPage,
});

function CandidateDirectoryPage() {
  const navigate = useNavigate();
  const { m: preselectedSlug } = Route.useSearch();
  const { theme, setTheme, isDark } = useDirectoryTheme();

  const [savedSlug, setSavedSlug] = usePersistedPreference<string>(
    "civicrewards_candidates_municipality",
    DEFAULT_CANDIDATE_MUNICIPALITY,
  );
  const [tab, setTab] = usePersistedPreference<CandidateExplorerTab>(
    "civicrewards_candidates_tab",
    "cards",
    isValidCandidateTab,
  );

  const [municipalities, setMunicipalities] = useState<CandidateMunicipality[]>([]);
  const [muniSearch, setMuniSearch] = useState("");
  const [mobileShowAllMunis, setMobileShowAllMunis] = useState(false);
  const mobileMuniNavRef = useRef<HTMLElement | null>(null);
  useDragToScroll(mobileMuniNavRef);

  const [candidates, setCandidates] = useState<MunicipalityCandidateItem[] | "loading">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [claims, setClaims] = useState<Record<number, ShadowCouncillorClaim>>({});

  const [search, setSearch] = useState("");
  const [wardFilter, setWardFilter] = useState<string>("all");
  const [partyFilter, setPartyFilter] = useState<string>("all");
  const [visibleLimit, setVisibleLimit] = useState<number>(CANDIDATES_PAGE_SIZE);

  const [activeLongCard, setActiveLongCard] = useState<CandidateCardSubject | null>(null);
  const [claimingCandidate, setClaimingCandidate] = useState<CandidateCardSubject | null>(null);
  const [reportingCandidate, setReportingCandidate] = useState<CandidateCardSubject | null>(null);

  useEffect(() => {
    if (preselectedSlug) {
      setSavedSlug(preselectedSlug);
    }
  }, [preselectedSlug, setSavedSlug]);

  const loadMunicipalities = useCallback(() => {
    getCandidateMunicipalities()
      .then(setMunicipalities)
      .catch(() => setMunicipalities([]));
  }, []);

  useEffect(() => {
    loadMunicipalities();
  }, [loadMunicipalities]);

  const activeSlug = useMemo(() => {
    if (preselectedSlug) return preselectedSlug;
    if (municipalities.length === 0) return savedSlug;
    if (municipalities.some((m) => m.slug === savedSlug)) return savedSlug;
    const jhb = municipalities.find((m) => m.slug === DEFAULT_CANDIDATE_MUNICIPALITY);
    return jhb?.slug ?? municipalities[0]!.slug;
  }, [preselectedSlug, municipalities, savedSlug]);

  const selected = useMemo(
    () => municipalities.find((m) => m.slug === activeSlug) ?? null,
    [municipalities, activeSlug],
  );

  const loadMunicipalityCandidates = useCallback((slug: string) => {
    if (!slug) return;
    setCandidates("loading");
    setLoadError(null);
    setSearch("");
    setWardFilter("all");
    setPartyFilter("all");
    setVisibleLimit(CANDIDATES_PAGE_SIZE);

    getCandidatesForMunicipality({ data: { municipalitySlug: slug } })
      .then((rows) => {
        setCandidates(rows);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        setCandidates([]);
        setLoadError(
          err instanceof Error ? err.message : "Could not load candidates for this municipality.",
        );
      });
  }, []);

  useEffect(() => {
    if (!activeSlug) return;
    loadMunicipalityCandidates(activeSlug);
  }, [activeSlug, loadMunicipalityCandidates]);

  const wards = useMemo<CandidateWardSummary[] | "loading">(() => {
    if (candidates === "loading") return "loading";
    const byWard = new Map<string, { areas: string | null; count: number }>();
    for (const c of candidates) {
      const existing = byWard.get(c.wardNumber);
      if (existing) {
        existing.count += 1;
      } else {
        byWard.set(c.wardNumber, { areas: c.areas, count: 1 });
      }
    }
    return Array.from(byWard.entries())
      .map(([wardNumber, v]) => ({
        wardNumber,
        areas: v.areas,
        candidateCount: v.count,
      }))
      .sort((a, b) => parseInt(a.wardNumber, 10) - parseInt(b.wardNumber, 10));
  }, [candidates]);

  const candidateIds = useMemo(
    () => (candidates !== "loading" ? candidates.map((c) => c.id) : []),
    [candidates],
  );

  const refreshClaims = useCallback(() => {
    if (candidateIds.length === 0) {
      setClaims({});
      return;
    }
    getShadowClaimsForCandidates({ data: { candidateIds } })
      .then((rows) => {
        const map: Record<number, ShadowCouncillorClaim> = {};
        for (const row of rows) map[row.candidateId] = row;
        setClaims(map);
      })
      .catch(() => setClaims({}));
  }, [candidateIds]);

  useEffect(() => {
    refreshClaims();
  }, [refreshClaims]);

  const orderedMunicipalities = useMemo(() => {
    const featuredRank = new Map(FEATURED_SLUGS.map((slug, idx) => [slug, idx]));
    return [...municipalities].sort((a, b) => {
      const aRank = featuredRank.get(a.slug);
      const bRank = featuredRank.get(b.slug);
      if (aRank !== undefined && bRank !== undefined) return aRank - bRank;
      if (aRank !== undefined) return -1;
      if (bRank !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [municipalities]);

  const featuredMunicipalities = useMemo(() => {
    const set = new Set(FEATURED_SLUGS);
    return orderedMunicipalities.filter((m) => set.has(m.slug));
  }, [orderedMunicipalities]);

  const filteredMunicipalities = useMemo(() => {
    const q = muniSearch.trim().toLowerCase();
    if (!q) return orderedMunicipalities;
    return orderedMunicipalities.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.province ?? "").toLowerCase().includes(q),
    );
  }, [orderedMunicipalities, muniSearch]);

  const wardOptions = useMemo(() => {
    if (wards === "loading") return [];
    return wards.map((w) => w.wardNumber);
  }, [wards]);

  // Top parties in this municipality for quick filtering
  const topParties = useMemo(() => {
    if (candidates === "loading") return [];
    const counts = new Map<string, number>();
    for (const c of candidates) {
      counts.set(c.party, (counts.get(c.party) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({ name, abbrev: getPartyTheme(name).abbrev, count }));
  }, [candidates]);

  const claimedCount = useMemo(() => Object.keys(claims).length, [claims]);

  const filteredCandidates = useMemo(() => {
    if (candidates === "loading") return [];
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (wardFilter !== "all" && c.wardNumber !== wardFilter) return false;
      if (partyFilter === "claimed" && !claims[c.id]) return false;
      if (
        partyFilter !== "all" &&
        partyFilter !== "claimed" &&
        c.party.toLowerCase() !== partyFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.party.toLowerCase().includes(q) ||
        c.wardNumber.toLowerCase().includes(q) ||
        `ward ${c.wardNumber}`.includes(q) ||
        (c.areas ?? "").toLowerCase().includes(q)
      );
    });
  }, [candidates, search, wardFilter, partyFilter, claims]);

  const visibleCandidates = useMemo(
    () => filteredCandidates.slice(0, visibleLimit),
    [filteredCandidates, visibleLimit],
  );

  const filteredWards = useMemo(() => {
    if (wards === "loading") return [];
    const q = search.trim().toLowerCase();
    return wards.filter((w) => {
      if (wardFilter !== "all" && w.wardNumber !== wardFilter) return false;
      if (!q) return true;
      return (
        w.wardNumber.toLowerCase().includes(q) ||
        `ward ${w.wardNumber}`.includes(q) ||
        (w.areas ?? "").toLowerCase().includes(q)
      );
    });
  }, [wards, search, wardFilter]);

  const handleSelectMunicipality = (slug: string) => {
    setSavedSlug(slug);
    setMobileShowAllMunis(false);
    if (preselectedSlug && preselectedSlug !== slug) {
      navigate({ to: "/candidates", search: { m: slug } });
    }
  };

  const totalNationwideWards = useMemo(
    () => municipalities.reduce((sum, m) => sum + m.wardCount, 0) || 4485,
    [municipalities],
  );

  // Instant predictive suggestions for Municipality sidebar input
  const localMuniSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = muniSearch.trim().toLowerCase();
    if (!q) return [];
    return filteredMunicipalities.slice(0, 8).map((m) => ({
      id: `local-db-muni-${m.slug}`,
      kind: "municipality",
      title: m.name,
      subtitle: `${m.province ?? "South Africa"} · ${m.wardCount} wards`,
      badge: `${m.wardCount} Wards`,
      source: "database",
      municipalitySlug: m.slug,
    }));
  }, [muniSearch, filteredMunicipalities]);

  // Instant predictive suggestions for main Candidate/Ward/Suburb/Municipality input
  const localCandidateSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const out: PredictiveSuggestion[] = [];

    // 1. Matching municipalities from loaded list
    for (const m of orderedMunicipalities) {
      if (out.length >= 3) break;
      if (m.name.toLowerCase().includes(q) || (m.province ?? "").toLowerCase().includes(q)) {
        out.push({
          id: `local-cand-muni-${m.slug}`,
          kind: "municipality",
          title: m.name,
          subtitle: `${m.province ?? "South Africa"} · ${m.wardCount} wards`,
          badge: "Switch City",
          source: "database",
          municipalitySlug: m.slug,
        });
      }
    }

    // 2. Matching suburbs & candidates in the currently loaded municipality
    if (candidates !== "loading") {
      const seenAreas = new Set<string>();
      for (const c of candidates) {
        if (out.length >= 8) break;
        if (c.areas && c.areas.toLowerCase().includes(q) && seenAreas.size < 2) {
          const parts = c.areas
            .replace(/\(\+\d+\s*more\)/g, "")
            .split(/[/,;•]/)
            .map((s) => s.trim())
            .filter(Boolean);
          for (const part of parts) {
            if (part.toLowerCase().includes(q) && !seenAreas.has(part.toLowerCase())) {
              seenAreas.add(part.toLowerCase());
              out.push({
                id: `local-area-${c.wardNumber}-${part}`,
                kind: "area",
                title: part,
                subtitle: `Ward ${c.wardNumber} · ${selected?.name ?? activeSlug}`,
                badge: `Ward ${c.wardNumber}`,
                source: "database",
                municipalitySlug: activeSlug,
                wardNumber: c.wardNumber,
                filterText: part,
              });
              break;
            }
          }
        }
        if (
          c.name.toLowerCase().includes(q) ||
          c.party.toLowerCase().includes(q) ||
          c.wardNumber.toLowerCase().includes(q) ||
          `ward ${c.wardNumber}`.includes(q)
        ) {
          out.push({
            id: `local-cand-${c.id}`,
            kind: "candidate",
            title: c.name,
            subtitle: `Ward ${c.wardNumber} · ${c.party}`,
            badge: claims[c.id] ? "Claimed" : `Ward ${c.wardNumber}`,
            source: "database",
            municipalitySlug: activeSlug,
            wardNumber: c.wardNumber,
            candidateId: c.id,
            claimed: Boolean(claims[c.id]),
          });
        }
      }
    }

    return out.slice(0, 8);
  }, [search, orderedMunicipalities, candidates, selected?.name, activeSlug, claims]);

  const handleSelectCandidateSuggestion = (item: PredictiveSuggestion) => {
    if (item.kind === "municipality" && item.municipalitySlug) {
      handleSelectMunicipality(item.municipalitySlug);
      setSearch("");
      return;
    }

    if (item.kind === "candidate") {
      if (item.municipalitySlug === activeSlug && item.candidateId && candidates !== "loading") {
        const match = candidates.find((c) => c.id === item.candidateId);
        if (match) {
          setActiveLongCard(match);
          return;
        }
      }
      if (item.municipalitySlug && item.wardNumber) {
        navigate({
          to: "/candidates/$municipalitySlug/$wardNumber",
          params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
        });
      }
      return;
    }

    if (item.kind === "area") {
      if (item.municipalitySlug === activeSlug && item.wardNumber) {
        setWardFilter(item.wardNumber);
        setSearch("");
        setVisibleLimit(CANDIDATES_PAGE_SIZE);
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

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 ${
        isDark
          ? "bg-[#0B0F17] text-white selection:bg-emerald-500 selection:text-slate-950"
          : "bg-[#F5F2EB] text-[#141920] selection:bg-[#062820] selection:text-white"
      }`}
    >
      {/* Sticky CivicRewards Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors pt-[env(safe-area-inset-top)] ${
          isDark ? "border-white/10 bg-[#0D1422]/90" : "border-[#DFD9CC] bg-white/92"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 sm:gap-4 px-2.5 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <Link
              to="/"
              aria-label="Back to Home"
              title="Back to Home"
              className={`grid size-10 sm:size-9 place-items-center rounded-xl transition shrink-0 border active:scale-95 ${
                isDark
                  ? "bg-white/5 text-emerald-400 hover:bg-white/10 border-white/10"
                  : "bg-[#F5F2EB] text-[#062820] hover:bg-[#062820] hover:text-white border-[#DFD9CC]"
              }`}
            >
              <ArrowLeft className="size-4" />
            </Link>

            <Link to="/" className="flex items-center gap-2 min-w-0 group">
              <div
                className={`grid size-9 place-items-center rounded-xl font-display text-base sm:text-lg font-extrabold shrink-0 transition group-hover:scale-105 ${
                  isDark ? "bg-emerald-500 text-[#041B15]" : "bg-[#062820] text-white"
                }`}
              >
                C
              </div>
              <p
                className={`hidden sm:block font-display text-sm sm:text-base font-extrabold truncate ${
                  isDark ? "text-white" : "text-[#141920]"
                }`}
              >
                CivicRewards
              </p>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Light / Dark Mode Selector */}
            <div
              role="group"
              aria-label="Color theme"
              className={`inline-flex items-center rounded-xl p-0.5 border ${
                isDark ? "border-white/10 bg-[#0B0F17]" : "border-[#DFD9CC] bg-[#EBE6DA]"
              }`}
            >
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-pressed={theme === "light"}
                title="Light mode"
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition cursor-pointer active:scale-95 ${
                  !isDark ? "bg-white text-[#062820] shadow-xs" : "text-slate-400 hover:text-white"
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
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition cursor-pointer active:scale-95 ${
                  isDark
                    ? "bg-[#131C2E] text-emerald-400 shadow-xs"
                    : "text-[#4B5563] hover:text-[#141920]"
                }`}
              >
                <Moon className="size-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            <Link
              to="/councillor"
              className={`inline-flex items-center gap-1.5 text-xs font-bold min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-xl border transition active:scale-[0.98] ${
                isDark
                  ? "bg-white/5 text-slate-200 hover:text-white border-white/10"
                  : "bg-white text-[#141920] hover:border-[#065F46] hover:text-[#065F46] border-[#DFD9CC]"
              }`}
            >
              <Building2 className="size-3.5 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Sitting Councillors</span>
              <span className="sm:hidden">Councillors</span>
            </Link>

            <Link
              to="/"
              className={`hidden md:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition active:scale-[0.98] ${
                isDark
                  ? "bg-white/5 text-slate-300 hover:text-white border-white/10"
                  : "bg-white text-[#4B5563] hover:text-[#141920] border-[#DFD9CC]"
              }`}
            >
              <Home className="size-3.5 shrink-0" />
              <span>Home</span>
            </Link>

            <Link
              to="/ReportApp"
              className={`inline-flex items-center gap-1.5 rounded-xl min-h-[40px] sm:min-h-0 px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-bold transition shrink-0 active:scale-[0.98] ${
                isDark
                  ? "bg-[#10B981] hover:bg-[#34D399] text-[#041B15]"
                  : "bg-[#062820] hover:bg-[#065F46] text-white"
              }`}
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span className="hidden min-[440px]:inline whitespace-nowrap">Reporting App</span>
              <span className="min-[440px]:hidden">Report</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-6">
        {/* Architectural Hero Directory Intro */}
        <section
          className={`rounded-2xl sm:rounded-3xl p-5 sm:p-7 border transition-colors ${
            isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="min-w-0 max-w-2xl">
              <div
                className={`flex flex-wrap items-center gap-2 font-mono text-xs font-bold ${
                  isDark ? "text-[#34D399]" : "text-[#065F46]"
                }`}
              >
                <span>2026 Local Government Elections</span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className={`tabular-nums ${isDark ? "text-[#38BDF8]" : "text-[#92400E]"}`}>
                  {totalNationwideWards.toLocaleString("en-ZA").replace(/,/g, " ")} Wards Nationwide
                </span>
              </div>
              <h1
                className={`mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance ${
                  isDark ? "text-white" : "text-[#141920]"
                }`}
              >
                Find Your 2026 Ward Candidates
              </h1>
              <p
                className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                  isDark ? "text-[#94A3B8]" : "text-[#4B5563]"
                }`}
              >
                Search certified 2026 IEC candidates, parties, wards, or suburbs across all{" "}
                {municipalities.length || 215} South African municipalities. Tap any candidate to
                inspect their full card, ward ballot, and verified contact channels.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div
                className={`rounded-xl px-4 py-2.5 border ${
                  isDark ? "border-white/10 bg-[#131C2E]" : "border-[#DFD9CC] bg-[#F5F2EB]"
                }`}
              >
                <p
                  className={`font-mono text-xl font-bold tabular-nums leading-none ${
                    isDark ? "text-[#34D399]" : "text-[#062820]"
                  }`}
                >
                  {candidates === "loading" ? "…" : candidates.length}
                </p>
                <p
                  className={`font-mono text-[10px] font-semibold mt-1 ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  Candidates
                </p>
              </div>
              <div
                className={`rounded-xl px-4 py-2.5 border ${
                  isDark ? "border-white/10 bg-[#131C2E]" : "border-[#DFD9CC] bg-[#F5F2EB]"
                }`}
              >
                <p
                  className={`font-mono text-xl font-bold tabular-nums leading-none ${
                    isDark ? "text-[#38BDF8]" : "text-[#92400E]"
                  }`}
                >
                  {wards === "loading" ? (selected?.wardCount ?? "…") : wards.length}
                </p>
                <p
                  className={`font-mono text-[10px] font-semibold mt-1 ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  Wards
                </p>
              </div>
              <Link
                to="/ReportApp"
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl min-h-[44px] px-4 py-3 font-display text-xs sm:text-sm font-bold transition active:scale-[0.98] ${
                  isDark
                    ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                    : "bg-[#062820] text-white hover:bg-[#065F46]"
                }`}
              >
                <Smartphone className="size-4 shrink-0" />
                <span>Report a Problem</span>
              </Link>
            </div>
          </div>
        </section>

        <div className="flex flex-col md:flex-row gap-5 sm:gap-6 items-start">
          {/* Mobile Municipality Picker (< md) */}
          <div className="w-full md:hidden space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <p
                className={`font-mono text-[11px] font-bold ${
                  isDark ? "text-slate-300" : "text-[#141920]"
                }`}
              >
                Municipalities ({municipalities.length || 215})
              </p>
              <button
                type="button"
                onClick={() => setMobileShowAllMunis((v) => !v)}
                className={`text-xs font-bold inline-flex items-center gap-1 min-h-[36px] px-2 -mr-2 rounded-lg cursor-pointer active:scale-95 transition ${
                  isDark ? "text-emerald-400" : "text-[#065F46]"
                }`}
              >
                {mobileShowAllMunis
                  ? "Hide municipality search"
                  : `Browse all ${municipalities.length || 215}`}
                <ChevronDown
                  className={`size-3.5 transition-transform ${mobileShowAllMunis ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <nav
              ref={mobileMuniNavRef}
              className="flex gap-2 overflow-x-auto pb-1.5 touch-scroll-x touch-snap-x drag-scroll"
            >
              {featuredMunicipalities.map((m) => {
                const active = m.slug === activeSlug;
                return (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => handleSelectMunicipality(m.slug)}
                    className={`touch-snap-item shrink-0 rounded-xl min-h-[42px] px-3.5 py-2 text-xs font-bold transition active:scale-[0.97] border flex items-center gap-2 cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-[#10B981] border-[#10B981] text-[#041B15]"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "bg-[#0D1422] border-white/10 text-slate-200"
                          : "bg-white border-[#DFD9CC] text-[#141920]"
                    }`}
                  >
                    <span className="truncate max-w-[160px]">{m.name}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active
                          ? isDark
                            ? "text-[#041B15]/80"
                            : "text-[#A7F3D0]"
                          : isDark
                            ? "text-slate-400"
                            : "text-[#6B7280]"
                      }`}
                    >
                      {m.wardCount}
                    </span>
                  </button>
                );
              })}
            </nav>

            {mobileShowAllMunis && (
              <div
                className={`rounded-2xl p-3 border ${
                  isDark ? "bg-[#0D1422] border-white/10" : "bg-white border-[#DFD9CC]"
                }`}
              >
                <div className="mb-2">
                  <PredictiveSearchInput
                    size="sm"
                    value={muniSearch}
                    onChange={setMuniSearch}
                    localSuggestions={localMuniSuggestions}
                    enableRemoteSearch={false}
                    scope="candidates"
                    isDark={isDark}
                    placeholder="Type municipality or province..."
                    onSelectSuggestion={(item) => {
                      if (item.municipalitySlug) {
                        handleSelectMunicipality(item.municipalitySlug);
                        setMuniSearch("");
                      }
                    }}
                  />
                </div>
                <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto overscroll-contain pr-1">
                  {filteredMunicipalities.map((m) => {
                    const active = m.slug === activeSlug;
                    return (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => handleSelectMunicipality(m.slug)}
                        className={`text-left rounded-xl min-h-[44px] px-3 py-2 text-xs font-bold border transition active:scale-[0.98] cursor-pointer ${
                          active
                            ? isDark
                              ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                              : "bg-[#062820] border-[#062820] text-white"
                            : isDark
                              ? "border-white/10 text-white hover:border-emerald-400/40"
                              : "border-[#EBE6DA] text-[#141920] hover:bg-[#F5F2EB]"
                        }`}
                      >
                        <span className="block truncate font-bold">{m.name}</span>
                        <span
                          className={`block text-[10px] font-medium ${
                            active
                              ? isDark
                                ? "text-emerald-200/80"
                                : "text-[#A7F3D0]"
                              : isDark
                                ? "text-slate-400"
                                : "text-[#6B7280]"
                          }`}
                        >
                          {m.province} · {m.wardCount} wards
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            )}
          </div>

          {/* Desktop Municipality Sidebar (md+) */}
          <aside
            className={`hidden md:block md:w-[260px] lg:w-[285px] shrink-0 rounded-2xl p-3.5 border sticky top-[76px] ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <div className="flex items-center justify-between px-1.5 mb-2.5">
              <p
                className={`font-mono text-xs font-bold ${
                  isDark ? "text-slate-300" : "text-[#065F46]"
                }`}
              >
                Municipalities
              </p>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isDark ? "text-slate-400" : "text-[#6B7280]"
                }`}
              >
                {municipalities.length || 215}
              </span>
            </div>

            <div className="mb-2.5">
              <PredictiveSearchInput
                size="sm"
                value={muniSearch}
                onChange={setMuniSearch}
                localSuggestions={localMuniSuggestions}
                enableRemoteSearch={false}
                scope="candidates"
                isDark={isDark}
                placeholder="Search municipality or province..."
                onSelectSuggestion={(item) => {
                  if (item.municipalitySlug) {
                    handleSelectMunicipality(item.municipalitySlug);
                    setMuniSearch("");
                  }
                }}
              />
            </div>

            <nav className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto pr-1">
              {filteredMunicipalities.map((m) => {
                const active = m.slug === activeSlug;
                return (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => handleSelectMunicipality(m.slug)}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs transition flex items-center justify-between gap-2 border cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "border-transparent text-white hover:bg-white/[0.04]"
                          : "border-transparent text-[#141920] hover:bg-[#F5F2EB]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block truncate font-bold">{m.name}</span>
                      <span
                        className={`block truncate text-[10px] ${
                          active
                            ? isDark
                              ? "text-emerald-200/80"
                              : "text-[#A7F3D0]"
                            : isDark
                              ? "text-slate-400"
                              : "text-[#6B7280]"
                        }`}
                      >
                        {m.province}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        active
                          ? isDark
                            ? "text-emerald-200"
                            : "text-[#A7F3D0]"
                          : isDark
                            ? "text-slate-400"
                            : "text-[#6B7280]"
                      }`}
                    >
                      {m.wardCount}
                    </span>
                  </button>
                );
              })}
              {filteredMunicipalities.length === 0 && municipalities.length > 0 && (
                <p className={`text-xs px-2 py-3 ${isDark ? "text-slate-400" : "text-[#6B7280]"}`}>
                  No municipality matches &ldquo;{muniSearch}&rdquo;.
                </p>
              )}
            </nav>
          </aside>

          {/* Right Panel — Candidate Cards & Wards Explorer */}
          <section className="flex-1 min-w-0 w-full">
            {/* Predictive Search + Ward Selector + View Tabs (sticky on desktop md+) */}
            <div
              className={`md:sticky md:top-[61px] z-30 -mx-1 px-1 py-2.5 backdrop-blur-md flex flex-col gap-2 ${
                isDark ? "bg-[#0B0F17]/95" : "bg-[#F5F2EB]/95"
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-2.5 lg:items-center">
                <PredictiveSearchInput
                  value={search}
                  onChange={(val) => {
                    setSearch(val);
                    setVisibleLimit(CANDIDATES_PAGE_SIZE);
                  }}
                  localSuggestions={localCandidateSuggestions}
                  onSelectSuggestion={handleSelectCandidateSuggestion}
                  scope="candidates"
                  municipalitySlug={activeSlug}
                  isDark={isDark}
                  placeholder="Predictive search: Candidate, Party, Ward #, Suburb, or City..."
                />

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  {wardOptions.length > 0 && (
                    <select
                      aria-label="Filter by ward"
                      value={wardFilter}
                      onChange={(e) => {
                        setWardFilter(e.target.value);
                        setVisibleLimit(CANDIDATES_PAGE_SIZE);
                      }}
                      className={`min-w-0 max-w-full min-h-[42px] sm:min-h-0 rounded-xl border px-3 py-2 text-base sm:text-xs font-bold focus:outline-none focus:ring-2 cursor-pointer ${
                        isDark
                          ? "border-white/15 bg-[#0D1422] text-white focus:ring-emerald-400"
                          : "border-[#D6CFC0] bg-white text-[#141920] focus:ring-[#065F46]"
                      }`}
                    >
                      <option value="all">All Wards ({wardOptions.length})</option>
                      {wardOptions.map((wn) => (
                        <option key={wn} value={wn}>
                          Ward {wn}
                        </option>
                      ))}
                    </select>
                  )}

                  <div
                    className={`grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl p-1 border flex-1 sm:flex-initial ${
                      isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-[#EBE6DA]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setTab("cards")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg min-h-[40px] sm:min-h-0 px-2 sm:px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] cursor-pointer ${
                        tab === "cards"
                          ? isDark
                            ? "bg-[#10B981] text-[#041B15]"
                            : "bg-[#062820] text-white"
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
                      onClick={() => setTab("list")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg min-h-[40px] sm:min-h-0 px-2 sm:px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] cursor-pointer ${
                        tab === "list"
                          ? isDark
                            ? "bg-[#10B981] text-[#041B15]"
                            : "bg-[#062820] text-white"
                          : isDark
                            ? "text-slate-300 hover:text-white"
                            : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      <Users className="size-3.5 shrink-0" />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("wards")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg min-h-[40px] sm:min-h-0 px-2 sm:px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] cursor-pointer ${
                        tab === "wards"
                          ? isDark
                            ? "bg-[#10B981] text-[#041B15]"
                            : "bg-[#062820] text-white"
                          : isDark
                            ? "text-slate-300 hover:text-white"
                            : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      <MapPin className="size-3.5 shrink-0" />
                      <span>Wards</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Interactive Party & Claimed Quick-Filter Bar */}
              {tab !== "wards" && candidates !== "loading" && candidates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPartyFilter("all");
                      setVisibleLimit(CANDIDATES_PAGE_SIZE);
                    }}
                    className={`rounded-lg min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold border transition active:scale-[0.97] cursor-pointer ${
                      partyFilter === "all"
                        ? isDark
                          ? "bg-white/15 border-white/30 text-white"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "bg-[#0D1422] border-white/10 text-slate-300 hover:text-white"
                          : "bg-white border-[#DFD9CC] text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    All ({candidates.length})
                  </button>
                  {claimedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPartyFilter((prev) => (prev === "claimed" ? "all" : "claimed"));
                        setVisibleLimit(CANDIDATES_PAGE_SIZE);
                      }}
                      className={`rounded-lg min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold border transition active:scale-[0.97] cursor-pointer ${
                        partyFilter === "claimed"
                          ? isDark
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                            : "bg-[#065F46] border-[#065F46] text-white"
                          : isDark
                            ? "bg-[#0D1422] border-white/10 text-emerald-300 hover:border-emerald-400/40"
                            : "bg-white border-[#DFD9CC] text-[#065F46] hover:border-[#065F46]"
                      }`}
                    >
                      Claimed ({claimedCount})
                    </button>
                  )}
                  {topParties.map((p) => {
                    const active = partyFilter.toLowerCase() === p.name.toLowerCase();
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setPartyFilter((prev) => (prev === p.name ? "all" : p.name));
                          setVisibleLimit(CANDIDATES_PAGE_SIZE);
                        }}
                        className={`rounded-lg min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold border transition active:scale-[0.97] cursor-pointer ${
                          active
                            ? isDark
                              ? "bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]"
                              : "bg-[#92400E] border-[#92400E] text-white"
                            : isDark
                              ? "bg-[#0D1422] border-white/10 text-slate-300 hover:text-white"
                              : "bg-white border-[#DFD9CC] text-[#4B5563] hover:text-[#141920]"
                        }`}
                      >
                        {p.abbrev} ({p.count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active City Heading */}
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div
                  className={`flex items-center gap-1.5 font-mono text-[11px] font-bold ${
                    isDark ? "text-[#34D399]" : "text-[#065F46]"
                  }`}
                >
                  <MapPin className="size-3.5" />
                  <span>{selected?.province ?? "South Africa"}</span>
                </div>
                <h2
                  className={`font-display text-xl sm:text-2xl font-bold tracking-tight mt-0.5 ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  {selected?.name ?? "Loading municipality…"}
                </h2>
                <p
                  className={`font-mono text-xs mt-0.5 tabular-nums ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  {tab === "wards"
                    ? wards === "loading"
                      ? "Loading wards…"
                      : `Showing ${filteredWards.length} of ${wards.length} ward${wards.length === 1 ? "" : "s"}`
                    : candidates === "loading"
                      ? "Loading candidate cards…"
                      : `Showing ${visibleCandidates.length} of ${filteredCandidates.length} candidate${
                          filteredCandidates.length === 1 ? "" : "s"
                        }${wardFilter !== "all" ? ` · Ward ${wardFilter}` : ""}${
                          partyFilter !== "all" ? ` · ${partyFilter}` : ""
                        }`}
                </p>
              </div>
            </div>

            {/* Results Area */}
            {tab === "wards" ? (
              wards === "loading" ? (
                <div
                  className={`mt-5 rounded-2xl p-8 text-center border ${
                    isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                  }`}
                >
                  <p
                    className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}
                  >
                    Loading wards…
                  </p>
                </div>
              ) : filteredWards.length === 0 ? (
                <div
                  className={`mt-5 rounded-2xl p-8 text-center border ${
                    isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                  }`}
                >
                  <p
                    className={`font-display text-base font-bold ${
                      isDark ? "text-white" : "text-[#141920]"
                    }`}
                  >
                    No matching wards found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setWardFilter("all");
                      setPartyFilter("all");
                    }}
                    className={`mt-3 min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition active:scale-[0.98] cursor-pointer ${
                      isDark
                        ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                        : "bg-[#062820] text-white hover:bg-[#065F46]"
                    }`}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                  {filteredWards.map((w) => (
                    <Link
                      key={w.wardNumber}
                      to="/candidates/$municipalitySlug/$wardNumber"
                      params={{ municipalitySlug: activeSlug, wardNumber: w.wardNumber }}
                      className={`group flex flex-col justify-between rounded-2xl p-4 border transition duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
                        isDark
                          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/50"
                          : "bg-white border-[#DFD9CC] text-[#141920] hover:border-[#065F46]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                              isDark
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-[#062820] text-white"
                            }`}
                          >
                            WARD {w.wardNumber}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-semibold ${
                              isDark ? "text-[#38BDF8]" : "text-[#92400E]"
                            }`}
                          >
                            LGE 2026
                          </span>
                        </div>
                        <p
                          className={`font-display text-sm font-bold mt-3 line-clamp-2 ${
                            isDark ? "text-white" : "text-[#141920]"
                          }`}
                        >
                          {w.areas ?? `Ward ${w.wardNumber}`}
                        </p>
                      </div>
                      <div
                        className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-xs ${
                          isDark ? "border-white/10" : "border-[#EBE6DA]"
                        }`}
                      >
                        <span
                          className={`font-mono tabular-nums ${
                            isDark ? "text-slate-400" : "text-[#4B5563]"
                          }`}
                        >
                          {w.candidateCount} candidate{w.candidateCount === 1 ? "" : "s"}
                        </span>
                        <span
                          className={`font-display font-bold group-hover:translate-x-0.5 transition-transform ${
                            isDark ? "text-[#34D399]" : "text-[#065F46]"
                          }`}
                        >
                          Open Ballot →
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : candidates === "loading" ? (
              <div
                className={`mt-5 rounded-2xl p-8 text-center border ${
                  isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                }`}
              >
                <p
                  className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}
                >
                  Loading 2026 candidate cards…
                </p>
              </div>
            ) : loadError ? (
              <div
                className={`mt-5 rounded-2xl p-8 text-center border ${
                  isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  Unable to load candidates right now
                </p>
                <p className={`text-xs mt-1 ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    loadMunicipalities();
                    loadMunicipalityCandidates(activeSlug);
                  }}
                  className={`mt-3 min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition active:scale-[0.98] cursor-pointer ${
                    isDark
                      ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                      : "bg-[#062820] text-white hover:bg-[#065F46]"
                  }`}
                >
                  Try Again
                </button>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div
                className={`mt-5 rounded-2xl p-8 text-center border ${
                  isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  No candidates match your filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setWardFilter("all");
                    setPartyFilter("all");
                  }}
                  className={`mt-3 min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition active:scale-[0.98] cursor-pointer ${
                    isDark
                      ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                      : "bg-[#062820] text-white hover:bg-[#065F46]"
                  }`}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                {tab === "cards" ? (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                    {visibleCandidates.map((c) => (
                      <CandidateShortCard
                        key={c.id}
                        candidate={c}
                        municipalityName={selected?.name}
                        claim={claims[c.id] ?? null}
                        isDark={isDark}
                        onOpenLongCard={() => setActiveLongCard(c)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-2.5">
                    {visibleCandidates.map((c) => (
                      <CandidateListRow
                        key={c.id}
                        candidate={c}
                        municipalityName={selected?.name}
                        claim={claims[c.id] ?? null}
                        isDark={isDark}
                        onOpenLongCard={() => setActiveLongCard(c)}
                      />
                    ))}
                  </div>
                )}

                {visibleLimit < filteredCandidates.length && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + CANDIDATES_PAGE_SIZE)}
                      className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl px-5 py-2.5 font-display text-xs sm:text-sm font-bold border transition active:scale-[0.98] cursor-pointer ${
                        isDark
                          ? "bg-[#0D1422] text-emerald-300 border-white/15 hover:border-emerald-400/50"
                          : "bg-white text-[#062820] border-[#DFD9CC] hover:border-[#062820]"
                      }`}
                    >
                      Show more candidates ({filteredCandidates.length - visibleCandidates.length}{" "}
                      remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      {activeLongCard && (
        <CandidateLongCardModal
          candidate={activeLongCard}
          municipalitySlug={activeSlug}
          municipalityName={selected?.name}
          claim={claims[activeLongCard.id] ?? null}
          isDark={isDark}
          onClose={() => setActiveLongCard(null)}
          onClaim={() => setClaimingCandidate(activeLongCard)}
          onReport={() => setReportingCandidate(activeLongCard)}
        />
      )}

      {claimingCandidate && (
        <ClaimModal
          candidate={claimingCandidate}
          isDark={isDark}
          onClose={() => setClaimingCandidate(null)}
          onClaimed={refreshClaims}
        />
      )}

      {reportingCandidate && (
        <ReportModal
          candidate={reportingCandidate}
          isDark={isDark}
          onClose={() => setReportingCandidate(null)}
        />
      )}
    </div>
  );
}
