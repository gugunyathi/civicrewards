import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  LayoutGrid,
  MapPin,
  Moon,
  Search,
  Smartphone,
  Sun,
  Users,
  Vote,
  X,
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
import {
  useDirectoryTheme,
  usePersistedPreference,
} from "@/components/councillor/useDirectoryTheme";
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

  const [candidates, setCandidates] = useState<MunicipalityCandidateItem[] | "loading">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [claims, setClaims] = useState<Record<number, ShadowCouncillorClaim>>({});

  const [search, setSearch] = useState("");
  const [wardFilter, setWardFilter] = useState<string>("all");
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

  const filteredCandidates = useMemo(() => {
    if (candidates === "loading") return [];
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (wardFilter !== "all" && c.wardNumber !== wardFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.party.toLowerCase().includes(q) ||
        c.wardNumber.toLowerCase().includes(q) ||
        `ward ${c.wardNumber}`.includes(q) ||
        (c.areas ?? "").toLowerCase().includes(q)
      );
    });
  }, [candidates, search, wardFilter]);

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
  };

  const totalNationwideWards = useMemo(
    () => municipalities.reduce((sum, m) => sum + m.wardCount, 0) || 4485,
    [municipalities],
  );

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 overflow-x-clip ${
        isDark
          ? "bg-[#0d1117] text-slate-100 selection:bg-emerald-500 selection:text-slate-950"
          : "bg-cream text-ink selection:bg-brand selection:text-white"
      }`}
    >
      {/* Sticky CivicRewards Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark
            ? "border-slate-800 bg-[#161b22]/90"
            : "border-ink/10 bg-white/90 shadow-[0_8px_24px_-14px_rgba(42,50,56,0.22)]"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 sm:gap-4 px-2.5 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <Link
              to="/"
              className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2 sm:px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                isDark
                  ? "bg-slate-800 text-emerald-400 hover:bg-slate-700 border border-slate-700"
                  : "bg-mint text-brand-deep hover:bg-brand hover:text-white border border-brand/20"
              }`}
            >
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">Website Home</span>
              <span className="sm:hidden">Home</span>
            </Link>

            <Link to="/" className="flex items-center gap-2 min-w-0 group">
              <div
                className={`grid size-8 sm:size-9 place-items-center rounded-xl font-display text-base sm:text-lg font-extrabold text-white shrink-0 transition group-hover:scale-105 ${
                  isDark
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-brand shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                }`}
              >
                C
              </div>
              <div className="hidden sm:block leading-tight min-w-0">
                <div className="flex items-center gap-1.5">
                  <p
                    className={`font-display text-sm sm:text-base font-extrabold truncate ${
                      isDark ? "text-white" : "text-brand-deep"
                    }`}
                  >
                    CivicRewards
                  </p>
                  <span
                    className={`hidden md:inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isDark ? "bg-emerald-500/20 text-emerald-400" : "bg-mint text-brand-deep"
                    }`}
                  >
                    2026 Candidates
                  </span>
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Light / Dark Mode Selector (Light Default) */}
            <div
              role="group"
              aria-label="Color theme"
              className={`inline-flex items-center rounded-xl p-0.5 border ${
                isDark ? "border-slate-700 bg-slate-900" : "border-ink/10 bg-cream"
              }`}
            >
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-pressed={theme === "light"}
                title="Light mode"
                className={`inline-flex items-center gap-1 rounded-lg px-1.5 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  !isDark ? "bg-white text-brand-deep shadow-xs" : "text-slate-400 hover:text-white"
                }`}
              >
                <Sun className="size-3.5 text-accent-warm" />
                <span className="hidden sm:inline">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-pressed={theme === "dark"}
                title="Dark mode"
                className={`inline-flex items-center gap-1 rounded-lg px-1.5 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  isDark ? "bg-slate-800 text-emerald-400 shadow-xs" : "text-ink/60 hover:text-ink"
                }`}
              >
                <Moon className="size-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            <Link
              to="/ReportApp"
              className={`inline-flex items-center gap-1 text-xs font-bold px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border transition ${
                isDark
                  ? "text-emerald-300 hover:text-emerald-200 bg-slate-800/90 border-slate-700"
                  : "text-brand-deep hover:bg-brand hover:text-white bg-mint/70 border-brand/25"
              }`}
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span className="hidden min-[440px]:inline whitespace-nowrap">Reporting App</span>
              <span className="min-[440px]:hidden">Report</span>
            </Link>

            <Link
              to="/councillor"
              className={`inline-flex items-center gap-1 rounded-xl px-2 sm:px-3.5 py-1.5 sm:py-2 font-display text-xs sm:text-sm font-bold transition ${
                isDark
                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  : "bg-brand text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)] hover:bg-brand-deep active:translate-y-0.5 active:shadow-none"
              }`}
            >
              <Building2 className="size-3.5 sm:hidden shrink-0" />
              <span className="hidden sm:inline">Sitting Councillors</span>
              <span className="sm:hidden">Councillors</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-6">
        {/* Hero Directory Intro Banner */}
        <section
          className={`rounded-2xl sm:rounded-3xl p-4 sm:p-6 border transition-colors ${
            isDark
              ? "border-slate-800 bg-[#161b22]"
              : "border-white/70 bg-white shadow-[0_18px_40px_-28px_rgba(42,50,56,0.35)]"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-mint text-brand-deep"
                  }`}
                >
                  <Vote className="size-3" />
                  2026 Local Government Elections
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isDark ? "bg-slate-800 text-slate-300" : "bg-gold/35 text-ink"
                  }`}
                >
                  {totalNationwideWards.toLocaleString("en-ZA").replace(/,/g, " ")} Wards Nationwide
                </span>
              </div>
              <h1
                className={`mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                  isDark ? "text-white" : "text-ink"
                }`}
              >
                Find Your 2026 Ward Candidates
              </h1>
              <p
                className={`mt-1 text-xs sm:text-sm max-w-2xl leading-relaxed ${
                  isDark ? "text-slate-400" : "text-ink/75"
                }`}
              >
                Browse every certified 2026 candidate across all {municipalities.length || 215}{" "}
                South African municipalities. Tap any candidate card to view their full profile
                card, ward ballot, and contact channels.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                className={`rounded-xl px-3.5 py-2 border text-center ${
                  isDark ? "border-slate-700 bg-slate-900/70" : "border-brand/15 bg-cream"
                }`}
              >
                <p
                  className={`font-display text-lg sm:text-xl font-extrabold leading-none ${
                    isDark ? "text-emerald-400" : "text-brand-deep"
                  }`}
                >
                  {candidates === "loading" ? "…" : candidates.length}
                </p>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                    isDark ? "text-slate-400" : "text-ink/65"
                  }`}
                >
                  Candidates
                </p>
              </div>
              <div
                className={`rounded-xl px-3.5 py-2 border text-center ${
                  isDark ? "border-slate-700 bg-slate-900/70" : "border-brand/15 bg-cream"
                }`}
              >
                <p
                  className={`font-display text-lg sm:text-xl font-extrabold leading-none ${
                    isDark ? "text-emerald-400" : "text-brand-deep"
                  }`}
                >
                  {wards === "loading" ? (selected?.wardCount ?? "…") : wards.length}
                </p>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                    isDark ? "text-slate-400" : "text-ink/65"
                  }`}
                >
                  Wards
                </p>
              </div>
              <Link
                to="/ReportApp"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 font-display text-xs sm:text-sm font-bold transition ${
                  isDark
                    ? "bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
                    : "bg-accent-warm text-white shadow-[0_3px_0_oklch(0.616_0.144_47.6)] hover:bg-accent-deep active:translate-y-0.5 active:shadow-none"
                }`}
              >
                <Smartphone className="size-4" />
                Report a Problem
              </Link>
            </div>
          </div>
        </section>

        <div className="flex flex-col md:flex-row gap-5 sm:gap-6 items-start">
          {/* Mobile Municipality Picker (< md) */}
          <div className="w-full md:hidden space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <p
                className={`text-[11px] font-black uppercase tracking-wider ${
                  isDark ? "text-slate-200" : "text-slate-950"
                }`}
              >
                Municipalities ({municipalities.length || 215})
              </p>
              <button
                type="button"
                onClick={() => setMobileShowAllMunis((v) => !v)}
                className={`text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  isDark ? "text-emerald-400" : "text-brand-deep"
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

            <nav className="flex gap-2 overflow-x-auto pb-1.5 snap-x snap-mandatory">
              {featuredMunicipalities.map((m) => {
                const active = m.slug === activeSlug;
                return (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => handleSelectMunicipality(m.slug)}
                    className={`snap-start shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition border flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                          : "bg-brand border-brand-deep text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                        : isDark
                          ? "bg-[#161b22] border-slate-800 text-white"
                          : "bg-white border-ink/15 text-slate-950"
                    }`}
                  >
                    <span className="truncate max-w-[160px]">{m.name}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                        active
                          ? isDark
                            ? "bg-emerald-500/30 text-emerald-200"
                            : "bg-white/20 text-white"
                          : isDark
                            ? "bg-slate-800 text-slate-300"
                            : "bg-cream text-slate-900"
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
                  isDark ? "bg-[#161b22] border-slate-800" : "bg-white border-ink/10 shadow-sm"
                }`}
              >
                <div className="relative mb-2">
                  <Search
                    className={`absolute left-3 top-1/2 -translate-y-1/2 size-3.5 ${
                      isDark ? "text-slate-500" : "text-ink/45"
                    }`}
                  />
                  <input
                    type="text"
                    value={muniSearch}
                    onChange={(e) => setMuniSearch(e.target.value)}
                    placeholder="Search municipality or province..."
                    className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
                        : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand"
                    }`}
                  />
                </div>
                <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                  {filteredMunicipalities.map((m) => {
                    const active = m.slug === activeSlug;
                    return (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => handleSelectMunicipality(m.slug)}
                        className={`text-left rounded-xl px-3 py-2 text-xs font-extrabold border transition cursor-pointer ${
                          active
                            ? isDark
                              ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                              : "bg-brand border-brand-deep text-white"
                            : isDark
                              ? "border-slate-800 text-white hover:border-emerald-500/40"
                              : "border-ink/15 text-slate-950 hover:bg-mint/40"
                        }`}
                      >
                        <span className="block truncate font-extrabold">{m.name}</span>
                        <span
                          className={`block text-[10px] font-semibold ${
                            active
                              ? isDark
                                ? "text-emerald-200/80"
                                : "text-white/85"
                              : isDark
                                ? "text-slate-400"
                                : "text-slate-700"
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
            className={`hidden md:block md:w-[260px] lg:w-[285px] shrink-0 rounded-2xl p-3 border sticky top-[76px] ${
              isDark
                ? "border-slate-800 bg-[#161b22]"
                : "border-white/80 bg-white shadow-[0_14px_32px_-22px_rgba(42,50,56,0.3)]"
            }`}
          >
            <div className="flex items-center justify-between px-2 mb-2">
              <p
                className={`text-xs font-black uppercase tracking-wider ${
                  isDark ? "text-slate-200" : "text-slate-950"
                }`}
              >
                Municipalities
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isDark ? "bg-slate-800 text-slate-300" : "bg-cream text-slate-900"
                }`}
              >
                {municipalities.length || 215}
              </span>
            </div>

            <div className="relative mb-2.5">
              <Search
                className={`absolute left-3 top-1/2 -translate-y-1/2 size-3.5 ${
                  isDark ? "text-slate-500" : "text-ink/45"
                }`}
              />
              <input
                type="text"
                value={muniSearch}
                onChange={(e) => setMuniSearch(e.target.value)}
                placeholder="Search municipality or province..."
                className={`w-full rounded-xl border pl-8 pr-7 py-2 text-xs font-medium focus:outline-none focus:ring-2 ${
                  isDark
                    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
                    : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand"
                }`}
              />
              {muniSearch && (
                <button
                  type="button"
                  onClick={() => setMuniSearch("")}
                  aria-label="Clear municipality filter"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 cursor-pointer ${
                    isDark ? "text-slate-400 hover:text-white" : "text-ink/45 hover:text-ink"
                  }`}
                >
                  <X className="size-3.5" />
                </button>
              )}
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
                          : "bg-brand border-brand-deep text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                        : isDark
                          ? "border-transparent text-white hover:bg-slate-800/70"
                          : "border-transparent text-slate-950 hover:bg-cream"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block truncate font-extrabold">{m.name}</span>
                      <span
                        className={`block truncate text-[10px] font-semibold ${
                          active
                            ? isDark
                              ? "text-emerald-200/80"
                              : "text-white/85"
                            : isDark
                              ? "text-slate-400"
                              : "text-slate-600"
                        }`}
                      >
                        {m.province}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shrink-0 ${
                        active
                          ? isDark
                            ? "bg-emerald-500/25 text-emerald-200"
                            : "bg-white/20 text-white"
                          : isDark
                            ? "bg-slate-800 text-slate-300"
                            : "bg-cream text-slate-900"
                      }`}
                    >
                      {m.wardCount}
                    </span>
                  </button>
                );
              })}
              {filteredMunicipalities.length === 0 && municipalities.length > 0 && (
                <p className={`text-xs px-2 py-3 ${isDark ? "text-slate-500" : "text-ink/55"}`}>
                  No municipality matches "{muniSearch}".
                </p>
              )}
            </nav>
          </aside>

          {/* Right Panel — Candidate Cards & Wards Explorer */}
          <section className="flex-1 min-w-0 w-full">
            {/* Sticky Search + Ward Selector + View Tabs */}
            <div
              className={`sticky top-[53px] sm:top-[61px] z-30 -mx-1 px-1 py-2.5 backdrop-blur-md flex flex-col gap-2.5 ${
                isDark ? "bg-[#0d1117]/95" : "bg-cream/95"
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-2.5 lg:items-center">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 size-4 ${
                      isDark ? "text-slate-400" : "text-ink/45"
                    }`}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setVisibleLimit(CANDIDATES_PAGE_SIZE);
                    }}
                    placeholder="Search Candidate, Party, Ward #, or Area..."
                    className={`w-full rounded-xl border pl-10 pr-9 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-slate-700 bg-[#161b22] text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
                        : "border-ink/15 bg-white text-ink placeholder:text-ink/45 shadow-xs focus:ring-brand"
                    }`}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 transition cursor-pointer ${
                        isDark
                          ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                          : "text-ink/45 hover:bg-cream hover:text-ink"
                      }`}
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  {wardOptions.length > 0 && (
                    <select
                      aria-label="Filter by ward"
                      value={wardFilter}
                      onChange={(e) => {
                        setWardFilter(e.target.value);
                        setVisibleLimit(CANDIDATES_PAGE_SIZE);
                      }}
                      className={`min-w-0 max-w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 cursor-pointer ${
                        isDark
                          ? "border-slate-700 bg-[#161b22] text-slate-100 focus:ring-emerald-400"
                          : "border-ink/15 bg-white text-ink shadow-xs focus:ring-brand"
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
                      isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-xs"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setTab("cards")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                        tab === "cards"
                          ? isDark
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                            : "bg-brand text-white shadow-xs"
                          : isDark
                            ? "text-slate-400 hover:text-white"
                            : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      <LayoutGrid className="size-3.5 shrink-0" />
                      <span>Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("list")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                        tab === "list"
                          ? isDark
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                            : "bg-brand text-white shadow-xs"
                          : isDark
                            ? "text-slate-400 hover:text-white"
                            : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      <Users className="size-3.5 shrink-0" />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("wards")}
                      className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                        tab === "wards"
                          ? isDark
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                            : "bg-brand text-white shadow-xs"
                          : isDark
                            ? "text-slate-400 hover:text-white"
                            : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      <MapPin className="size-3.5 shrink-0" />
                      <span>Wards</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Active City Heading */}
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                    isDark ? "text-emerald-400" : "text-brand-deep"
                  }`}
                >
                  <MapPin className="size-3.5" />
                  <span>{selected?.province ?? "South Africa"}</span>
                </div>
                <h2
                  className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5 ${
                    isDark ? "text-white" : "text-ink"
                  }`}
                >
                  {selected?.name ?? "Loading municipality…"}
                </h2>
                <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                  {tab === "wards"
                    ? wards === "loading"
                      ? "Loading wards…"
                      : `Showing ${filteredWards.length} of ${wards.length} ward${wards.length === 1 ? "" : "s"}`
                    : candidates === "loading"
                      ? "Loading candidate cards…"
                      : `Showing ${visibleCandidates.length} of ${filteredCandidates.length} candidate${
                          filteredCandidates.length === 1 ? "" : "s"
                        }${wardFilter !== "all" ? ` in Ward ${wardFilter}` : ""}`}
                </p>
              </div>
            </div>

            {/* Results Area */}
            {tab === "wards" ? (
              wards === "loading" ? (
                <div
                  className={`mt-5 rounded-2xl p-8 text-center border ${
                    isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-sm"
                  }`}
                >
                  <p
                    className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-ink/60"}`}
                  >
                    Loading wards…
                  </p>
                </div>
              ) : filteredWards.length === 0 ? (
                <div
                  className={`mt-5 rounded-2xl p-8 text-center border ${
                    isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-sm"
                  }`}
                >
                  <p
                    className={`font-display text-base font-bold ${
                      isDark ? "text-slate-200" : "text-ink"
                    }`}
                  >
                    No matching wards found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setWardFilter("all");
                    }}
                    className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                      isDark
                        ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                        : "bg-brand text-white hover:bg-brand-deep"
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
                      className={`group flex flex-col justify-between rounded-2xl p-4 border transition duration-200 hover:-translate-y-0.5 ${
                        isDark
                          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_8px_22px_rgba(0,0,0,0.45)] hover:border-emerald-400/50"
                          : "bg-white border-ink/10 text-ink shadow-[0_8px_22px_-10px_rgba(42,50,56,0.2)] hover:shadow-[0_14px_28px_-10px_rgba(42,50,56,0.28)]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 font-display text-xs font-extrabold ${
                              isDark
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-mint text-brand-deep"
                            }`}
                          >
                            WARD {w.wardNumber}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isDark ? "bg-slate-800 text-slate-300" : "bg-cream text-ink/75"
                            }`}
                          >
                            LGE 2026
                          </span>
                        </div>
                        <p
                          className={`font-display text-sm font-bold mt-3 line-clamp-2 ${
                            isDark ? "text-white" : "text-ink"
                          }`}
                        >
                          {w.areas ?? `Ward ${w.wardNumber}`}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-dashed flex items-center justify-between gap-2 text-xs border-current/10">
                        <span className={isDark ? "text-slate-400" : "text-ink/65"}>
                          {w.candidateCount} candidate{w.candidateCount === 1 ? "" : "s"}
                        </span>
                        <span
                          className={`font-display font-extrabold group-hover:translate-x-0.5 transition-transform ${
                            isDark ? "text-emerald-400" : "text-brand-deep"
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
                  isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-sm"
                }`}
              >
                <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-ink/60"}`}>
                  Loading 2026 candidate cards…
                </p>
              </div>
            ) : loadError ? (
              <div
                className={`mt-5 rounded-2xl p-8 text-center border ${
                  isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-sm"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-slate-200" : "text-ink"
                  }`}
                >
                  Unable to load candidates right now
                </p>
                <p className={`text-xs mt-1 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    loadMunicipalities();
                    loadMunicipalityCandidates(activeSlug);
                  }}
                  className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    isDark
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-brand text-white hover:bg-brand-deep"
                  }`}
                >
                  Try Again
                </button>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div
                className={`mt-5 rounded-2xl p-8 text-center border ${
                  isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-sm"
                }`}
              >
                <p
                  className={`font-display text-base font-bold ${
                    isDark ? "text-slate-200" : "text-ink"
                  }`}
                >
                  No candidates match your filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setWardFilter("all");
                  }}
                  className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    isDark
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-brand text-white hover:bg-brand-deep"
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
                      className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-display text-xs sm:text-sm font-bold transition cursor-pointer ${
                        isDark
                          ? "bg-slate-800 text-emerald-300 border border-slate-700 hover:bg-slate-700"
                          : "bg-white text-brand-deep border border-brand/25 shadow-sm hover:bg-mint"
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
