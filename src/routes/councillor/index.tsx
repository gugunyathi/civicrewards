import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  Home,
  LayoutGrid,
  MapPin,
  Moon,
  Search,
  Smartphone,
  Sun,
  User,
  Users,
  Vote,
  X,
} from "lucide-react";
import {
  TOP_MUNICIPALITIES,
  WARDS_BY_MUNICIPALITY,
  getPublicWardSummary,
  type WardListing,
} from "@/lib/wardDirectory";
import {
  getCandidateMunicipalities,
  type CandidateMunicipality,
} from "@/lib/electionCandidateDirectory";
import {
  PartyEmblem,
  getCouncillorInitials,
  getPartyTheme,
} from "@/components/councillor/partyTheme";
import {
  useDirectoryTheme,
  usePersistedPreference,
} from "@/components/councillor/useDirectoryTheme";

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

function CouncillorDirectoryPage() {
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [selectedId, setSelectedId] = usePersistedPreference<string>(
    "civicrewards_councillor_municipality",
    TOP_MUNICIPALITIES[0]!.id,
    isValidMunicipalityId,
  );
  const [search, setSearch] = useState("");
  const [openCounts, setOpenCounts] = useState<Record<string, number | null>>({});
  const [tab, setTab] = usePersistedPreference<ExplorerTab>(
    "civicrewards_councillor_tab",
    "wards",
    isValidExplorerTab,
  );
  const [moreMunicipalities, setMoreMunicipalities] = useState<CandidateMunicipality[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [moreSearch, setMoreSearch] = useState("");

  const wards = useMemo(() => WARDS_BY_MUNICIPALITY[selectedId] ?? [], [selectedId]);
  const selected = TOP_MUNICIPALITIES.find((m) => m.id === selectedId)!;
  const candidateSlugForSelected = TOP_MUNICIPALITY_CANDIDATE_SLUGS[selectedId];

  useEffect(() => {
    getCandidateMunicipalities()
      .then((list) =>
        setMoreMunicipalities(list.filter((m) => !TOP_MUNICIPALITY_SLUG_SET.has(m.slug))),
      )
      .catch(() => setMoreMunicipalities([]));
  }, []);

  const filteredMoreMunicipalities = useMemo(() => {
    const q = moreSearch.trim().toLowerCase();
    if (!q) return moreMunicipalities;
    return moreMunicipalities.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.province ?? "").toLowerCase().includes(q),
    );
  }, [moreMunicipalities, moreSearch]);

  useEffect(() => {
    wards.forEach((w) => {
      const key = `${w.municipalityId}-${w.wardNumber}`;
      if (openCounts[key] !== undefined) return;
      getPublicWardSummary({ data: { municipalityId: w.municipalityId, wardNumber: w.wardNumber } })
        .then((summary) => {
          setOpenCounts((prev) => ({ ...prev, [key]: summary?.openReportCount ?? null }));
        })
        .catch(() => {
          setOpenCounts((prev) => ({ ...prev, [key]: null }));
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const filteredWards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return wards;
    return wards.filter(
      (w) =>
        w.wardNumber.toLowerCase().includes(q) ||
        w.regionName.toLowerCase().includes(q) ||
        (w.councillorName ?? "").toLowerCase().includes(q) ||
        (w.party ?? "").toLowerCase().includes(q),
    );
  }, [wards, search]);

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
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/councillor"
              onClick={() => {
                setSearch("");
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              aria-label="Councillor Landing Page"
              title="Councillor Landing Page"
              className={`grid size-8 sm:size-9 place-items-center rounded-xl transition shrink-0 ${
                isDark
                  ? "bg-slate-800 text-emerald-400 hover:bg-slate-700 border border-slate-700"
                  : "bg-mint text-brand-deep hover:bg-brand hover:text-white border border-brand/20"
              }`}
            >
              <ArrowLeft className="size-4" />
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
                    Councillor Directory
                  </span>
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition ${
                  isDark ? "bg-slate-800 text-emerald-400 shadow-xs" : "text-ink/60 hover:text-ink"
                }`}
              >
                <Moon className="size-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold border transition ${
                isDark
                  ? "bg-slate-800/80 text-slate-300 hover:text-white border-slate-700"
                  : "bg-white text-ink/80 hover:text-brand-deep border-ink/15 hover:border-brand/30"
              }`}
            >
              <Home className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">Website Home</span>
              <span className="sm:hidden">Home</span>
            </Link>

            <Link
              to="/ReportApp"
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white shadow-[0_3px_0_rgb(153,27,27)] transition active:translate-y-0.5 active:shadow-none shrink-0"
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">Reporting App</span>
              <span className="md:hidden">Report</span>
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
                  <MapPin className="size-3" />
                  South Africa Municipal Directory
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isDark ? "bg-slate-800 text-slate-300" : "bg-gold/35 text-ink"
                  }`}
                >
                  LGE 2026 Ready
                </span>
              </div>
              <h1
                className={`mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                  isDark ? "text-white" : "text-ink"
                }`}
              >
                Find Your Ward Councillor
              </h1>
              <p
                className={`mt-1 text-xs sm:text-sm max-w-2xl leading-relaxed ${
                  isDark ? "text-slate-400" : "text-ink/75"
                }`}
              >
                Select your city and tap any ward card to view councillor details, direct WhatsApp
                &amp; Telegram community channels, and CivicRewards service reporting.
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
                  {wards.length}
                </p>
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                    isDark ? "text-slate-400" : "text-ink/65"
                  }`}
                >
                  {selected.abbreviation} Wards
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
          {/* Mobile Municipality Horizontal Strip (< md) */}
          <div className="w-full md:hidden space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <p
                className={`text-[11px] font-black uppercase tracking-wider ${
                  isDark ? "text-slate-200" : "text-slate-950"
                }`}
              >
                Municipalities
              </p>
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className={`text-[11px] font-bold inline-flex items-center gap-1 ${
                  isDark ? "text-emerald-400" : "text-brand-deep"
                }`}
              >
                {showMore ? "Hide other cities" : `+${moreMunicipalities.length || ""} more`}
                <ChevronDown
                  className={`size-3.5 transition-transform ${showMore ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <nav className="flex gap-2 overflow-x-auto pb-1.5 snap-x snap-mandatory">
              {TOP_MUNICIPALITIES.map((m) => {
                const active = m.id === selectedId;
                const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`snap-start shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition border flex items-center gap-1.5 ${
                      active
                        ? isDark
                          ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                          : "bg-brand border-brand-deep text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                        : isDark
                          ? "bg-[#161b22] border-slate-800 text-white"
                          : "bg-white border-ink/15 text-slate-950"
                    }`}
                  >
                    <span>{m.abbreviation}</span>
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
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {showMore && (
              <div
                className={`rounded-2xl p-3 border ${
                  isDark ? "bg-[#161b22] border-slate-800" : "bg-white border-ink/10 shadow-sm"
                }`}
              >
                <p className={`text-[11px] mb-2 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                  Tap a municipality below to browse its 2026 election candidates:
                </p>
                <div className="relative mb-2">
                  <Search
                    className={`absolute left-3 top-1/2 -translate-y-1/2 size-3.5 ${
                      isDark ? "text-slate-500" : "text-ink/45"
                    }`}
                  />
                  <input
                    type="text"
                    value={moreSearch}
                    onChange={(e) => setMoreSearch(e.target.value)}
                    placeholder="Search municipality or province..."
                    className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
                        : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand"
                    }`}
                  />
                </div>
                <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {filteredMoreMunicipalities.map((m) => (
                    <Link
                      key={m.slug}
                      to="/candidates"
                      search={{ m: m.slug }}
                      className={`rounded-xl px-3 py-2 text-xs font-extrabold border transition ${
                        isDark
                          ? "border-slate-800 text-white hover:border-emerald-500/40"
                          : "border-ink/15 text-slate-950 hover:bg-mint/50"
                      }`}
                    >
                      <span className="block truncate font-extrabold">{m.name}</span>
                      <span
                        className={`block text-[10px] font-semibold ${isDark ? "text-slate-400" : "text-slate-700"}`}
                      >
                        {m.province}
                      </span>
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>

          {/* Desktop Municipality Sidebar (md+) */}
          <aside
            className={`hidden md:block md:w-[250px] lg:w-[275px] shrink-0 rounded-2xl p-3 border sticky top-[76px] ${
              isDark
                ? "border-slate-800 bg-[#161b22]"
                : "border-white/80 bg-white shadow-[0_14px_32px_-22px_rgba(42,50,56,0.3)]"
            }`}
          >
            <p
              className={`text-xs font-black uppercase tracking-wider mb-2.5 px-2 ${
                isDark ? "text-slate-200" : "text-slate-950"
              }`}
            >
              Municipalities
            </p>
            <nav className="flex flex-col gap-1.5">
              {TOP_MUNICIPALITIES.map((m) => {
                const active = m.id === selectedId;
                const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full text-left rounded-xl px-3 py-2.5 text-xs lg:text-[13px] font-extrabold transition flex items-center justify-between gap-2 border ${
                      active
                        ? isDark
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                          : "bg-brand border-brand-deep text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                        : isDark
                          ? "border-transparent text-white hover:bg-slate-800/70"
                          : "border-transparent text-slate-950 hover:bg-cream"
                    }`}
                  >
                    <span className="truncate font-extrabold">{m.name}</span>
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
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className={`mt-3 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-extrabold border transition ${
                isDark
                  ? "border-slate-800 text-slate-200 hover:bg-slate-800/70"
                  : "border-ink/15 text-slate-950 hover:bg-cream"
              }`}
            >
              <span className="truncate">
                {showMore
                  ? "Hide other municipalities"
                  : `All municipalities${moreMunicipalities.length ? ` (+${moreMunicipalities.length})` : ""}`}
              </span>
              <ChevronDown
                className={`size-3.5 shrink-0 transition-transform ${showMore ? "rotate-180" : ""}`}
              />
            </button>

            {showMore && (
              <div className="mt-2.5">
                <p
                  className={`text-[11px] px-1 mb-2 leading-snug ${
                    isDark ? "text-slate-400" : "text-ink/70"
                  }`}
                >
                  Tap any municipality below to view its 2026 election candidates.
                </p>
                <div className="relative mb-2">
                  <Search
                    className={`absolute left-3 top-1/2 -translate-y-1/2 size-3.5 ${
                      isDark ? "text-slate-500" : "text-ink/45"
                    }`}
                  />
                  <input
                    type="text"
                    value={moreSearch}
                    onChange={(e) => setMoreSearch(e.target.value)}
                    placeholder="Search municipality..."
                    className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
                        : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand"
                    }`}
                  />
                </div>
                <nav className="flex flex-col gap-1 max-h-[42vh] overflow-y-auto pr-1">
                  {filteredMoreMunicipalities.map((m) => (
                    <Link
                      key={m.slug}
                      to="/candidates"
                      search={{ m: m.slug }}
                      className={`rounded-xl px-3 py-2 text-xs font-extrabold border transition ${
                        isDark
                          ? "border-slate-800 text-white hover:border-emerald-500/40"
                          : "border-ink/15 text-slate-950 hover:bg-mint/40"
                      }`}
                    >
                      <span className="block truncate font-extrabold">{m.name}</span>
                      <span
                        className={`block text-[10px] font-semibold ${
                          isDark ? "text-slate-400" : "text-slate-700"
                        }`}
                      >
                        {m.province}
                      </span>
                    </Link>
                  ))}
                  {filteredMoreMunicipalities.length === 0 && moreMunicipalities.length > 0 && (
                    <p className={`text-xs px-1 py-2 ${isDark ? "text-slate-500" : "text-ink/55"}`}>
                      No municipality matches "{moreSearch}".
                    </p>
                  )}
                </nav>
              </div>
            )}
          </aside>

          {/* Right Panel — Ward & Councillor Explorer */}
          <section className="flex-1 min-w-0 w-full">
            {/* Sticky Search + View Tabs */}
            <div
              className={`sticky top-[53px] sm:top-[61px] z-30 -mx-1 px-1 py-2.5 backdrop-blur-md flex flex-col lg:flex-row gap-2.5 lg:items-center ${
                isDark ? "bg-[#0d1117]/95" : "bg-cream/95"
              }`}
            >
              <div className="relative flex-1 min-w-0">
                <Search
                  className={`absolute left-3.5 top-1/2 -translate-y-1/2 size-4 ${
                    isDark ? "text-slate-400" : "text-ink/45"
                  }`}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Ward #, Councillor, Party, or Suburb..."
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
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 transition ${
                      isDark
                        ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                        : "text-ink/45 hover:bg-cream hover:text-ink"
                    }`}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div
                className={`grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl p-1 border shrink-0 ${
                  isDark ? "border-slate-800 bg-[#161b22]" : "border-ink/10 bg-white shadow-xs"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setTab("wards")}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                    tab === "wards"
                      ? isDark
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        : "bg-brand text-white shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-ink/70 hover:text-ink"
                  }`}
                >
                  <LayoutGrid className="size-3.5 shrink-0" />
                  <span>Wards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("councillors")}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                    tab === "councillors"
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
                <Link
                  to="/candidates"
                  search={candidateSlugForSelected ? { m: candidateSlugForSelected } : {}}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                    isDark
                      ? "text-slate-400 hover:text-emerald-300"
                      : "text-ink/70 hover:text-brand-deep"
                  }`}
                >
                  <Vote className="size-3.5 shrink-0" />
                  <span>Candidates</span>
                </Link>
              </div>
            </div>

            {/* Active City Heading */}
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2
                  className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight ${
                    isDark ? "text-white" : "text-ink"
                  }`}
                >
                  {selected.name}
                </h2>
                <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                  {wards.length === 0
                    ? "This municipality isn't connected yet — check back soon."
                    : `Showing ${filteredWards.length} of ${wards.length} ${
                        tab === "wards" ? "ward" : "councillor"
                      }${wards.length === 1 ? "" : "s"}`}
                </p>
              </div>
            </div>

            {/* Results */}
            {wards.length === 0 ? (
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
                  Not yet connected
                </p>
                <p
                  className={`text-xs mt-1.5 max-w-md mx-auto ${
                    isDark ? "text-slate-400" : "text-ink/65"
                  }`}
                >
                  We don't have ward data for {selected.name} yet. More municipalities are being
                  added continuously.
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
                  No wards match "{search}"
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    isDark
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-brand text-white hover:bg-brand-deep"
                  }`}
                >
                  Reset Search
                </button>
              </div>
            ) : tab === "wards" ? (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                {filteredWards.map((w) => (
                  <WardCard
                    key={`${w.municipalityId}-${w.wardNumber}`}
                    ward={w}
                    openCount={openCounts[`${w.municipalityId}-${w.wardNumber}`]}
                    isDark={isDark}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-2.5">
                {filteredWards.map((w) => (
                  <CouncillorRow
                    key={`${w.municipalityId}-${w.wardNumber}`}
                    ward={w}
                    openCount={openCounts[`${w.municipalityId}-${w.wardNumber}`]}
                    isDark={isDark}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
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

function WardCard({
  ward: w,
  openCount,
  isDark,
}: {
  ward: WardListing;
  openCount: number | null | undefined;
  isDark: boolean;
}) {
  const { names, more } = splitNeighbourhoods(w.regionName);
  const theme = getPartyTheme(w.party);
  const isWard115Coj = w.municipalityId === "coj" && w.wardNumber === "115";
  const displayName = isWard115Coj
    ? "Councillor Mark Van der Merwe"
    : w.councillorName
      ? `Councillor ${w.councillorName}`
      : "Unclaimed profile";
  const areaText =
    names.length > 0 && w.regionName !== "Area not yet listed"
      ? `${names.slice(0, 2).join(" • ")}${
          more > 0 || names.length > 2 ? ` (+${more || names.length - 2})` : ""
        }`
      : "Area not yet listed";

  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      className={`group flex flex-col h-full rounded-2xl overflow-hidden border transition duration-200 hover:-translate-y-0.5 ${
        isDark
          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_8px_22px_rgba(0,0,0,0.45)] hover:border-slate-500/80 hover:shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
          : "bg-white border-ink/10 text-[#0f172a] shadow-[0_8px_22px_-10px_rgba(42,50,56,0.22)] hover:shadow-[0_16px_30px_-10px_rgba(42,50,56,0.3)]"
      }`}
    >
      {/* Compact Party Banner */}
      <div
        className="text-white px-3.5 py-2 flex items-center justify-between gap-2"
        style={{ background: theme.bannerBg }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {theme.logoImg ? (
            <img
              src={theme.logoImg}
              alt={`${theme.abbrev} Logo`}
              className="h-5 w-auto object-contain shrink-0"
            />
          ) : (
            <PartyEmblem theme={theme} compact />
          )}
          <span className="h-3.5 w-px bg-white/35 shrink-0" />
          <span className="font-display text-[11px] font-extrabold tracking-[0.04em] uppercase whitespace-nowrap">
            WARD {w.wardNumber}
          </span>
        </div>
        <span
          className="bg-white px-1.5 py-0.5 -skew-x-12 rounded-[2px] text-[10px] font-black tracking-tight shadow-sm shrink-0 whitespace-nowrap"
          style={{ color: theme.badgeText }}
        >
          LGE 2026
        </span>
      </div>

      {/* Compact Profile Section */}
      <div
        className={`p-3.5 flex items-center gap-3 flex-1 transition-colors ${
          isDark ? "bg-[#161b22]" : "bg-white"
        }`}
      >
        {isWard115Coj ? (
          <img
            src="/assets/aistudio/image_739836aa_82c30e0e.jpg"
            alt={displayName}
            className="size-14 rounded-full object-cover object-top border-2 shrink-0"
            style={{ borderColor: isDark ? theme.darkAccent : theme.accent }}
          />
        ) : (
          <div
            className="size-14 rounded-full border-2 text-white flex flex-col items-center justify-center shrink-0 shadow-inner"
            style={{
              borderColor: isDark ? theme.darkAccent : theme.accent,
              background: theme.bannerBg,
            }}
          >
            <User className="size-4 text-white/85" />
            <span className="text-[9px] font-extrabold tracking-wider text-white/95 leading-none mt-0.5">
              {getCouncillorInitials(w.councillorName, w.wardNumber)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p
            className={`font-display text-[15px] font-bold leading-snug line-clamp-2 ${
              isDark ? "text-white" : "text-[#0f172a]"
            }`}
          >
            {displayName}
          </p>
          <p
            className={`font-body text-[11px] mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#475569]"
            }`}
          >
            {areaText}
          </p>
        </div>
      </div>

      {/* Compact Footer */}
      <div
        className={`px-3.5 py-2 border-t flex items-center justify-between gap-2 text-[10px] transition-colors ${
          isDark ? "bg-[#0f1723] border-slate-800" : "bg-[#f8fafc] border-[#f1f5f9]"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {w.residentEstimate ? (
            <span
              className={`rounded-full font-semibold px-2 py-0.5 whitespace-nowrap ${
                isDark
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                  : "bg-[#dcfce7] text-[#166534]"
              }`}
            >
              {w.residentEstimate}
            </span>
          ) : openCount != null ? (
            <span
              className={`rounded-full font-semibold px-2 py-0.5 whitespace-nowrap ${
                isDark
                  ? "bg-slate-800 text-sky-300 border border-slate-700"
                  : "bg-[#eff6ff] text-[#1d4ed8]"
              }`}
            >
              {openCount} Active Reports
            </span>
          ) : (
            <span
              className={`rounded-full font-semibold px-2 py-0.5 whitespace-nowrap ${
                isDark
                  ? "bg-slate-800 text-sky-300 border border-slate-700"
                  : "bg-[#eff6ff] text-[#1d4ed8]"
              }`}
            >
              {theme.abbrev}
            </span>
          )}
        </div>
        <span
          className="font-display text-[11px] font-extrabold whitespace-nowrap group-hover:translate-x-0.5 transition-transform"
          style={{ color: isDark ? theme.darkAccent : theme.accent }}
        >
          View Card →
        </span>
      </div>
    </Link>
  );
}

function CouncillorRow({
  ward: w,
  openCount,
  isDark,
}: {
  ward: WardListing;
  openCount: number | null | undefined;
  isDark: boolean;
}) {
  const unclaimed = !w.councillorName;
  const theme = getPartyTheme(w.party);
  const isWard115Coj = w.municipalityId === "coj" && w.wardNumber === "115";
  const displayName = isWard115Coj
    ? "Councillor Mark Van der Merwe"
    : unclaimed
      ? "Unclaimed profile"
      : `Councillor ${w.councillorName}`;

  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      className={`group flex items-center justify-between gap-3 sm:gap-4 rounded-2xl border overflow-hidden transition hover:-translate-y-0.5 ${
        isDark
          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-md hover:border-slate-500/80 hover:shadow-lg"
          : "bg-white border-ink/10 text-[#0f172a] shadow-[0_6px_16px_-10px_rgba(42,50,56,0.2)] hover:shadow-[0_12px_24px_-10px_rgba(42,50,56,0.28)]"
      }`}
    >
      <div className="min-w-0 flex items-center gap-3 p-3 sm:p-3.5 flex-1">
        <div
          className="w-1.5 self-stretch rounded-full shrink-0"
          style={{ background: theme.bannerBg }}
        />
        {isWard115Coj ? (
          <img
            src="/assets/aistudio/image_739836aa_82c30e0e.jpg"
            alt={displayName}
            className="size-11 sm:size-12 rounded-full object-cover object-top border-2 shrink-0"
            style={{ borderColor: isDark ? theme.darkAccent : theme.accent }}
          />
        ) : (
          <div
            className="size-11 sm:size-12 rounded-full border-2 text-white flex flex-col items-center justify-center shrink-0"
            style={{
              borderColor: isDark ? theme.darkAccent : theme.accent,
              background: theme.bannerBg,
            }}
          >
            <User className="size-3.5 text-white/85" />
            <span className="text-[9px] font-extrabold leading-none mt-0.5">
              {getCouncillorInitials(w.councillorName, w.wardNumber)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span
              className="rounded px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white shrink-0"
              style={{ background: theme.bannerBg }}
            >
              WARD {w.wardNumber}
            </span>
            <p
              className={`font-display text-sm sm:text-[15px] font-bold truncate ${
                unclaimed
                  ? isDark
                    ? "italic text-slate-400"
                    : "italic text-[#64748b]"
                  : isDark
                    ? "text-white"
                    : "text-[#0f172a]"
              }`}
            >
              {displayName}
            </p>
            <span
              className="hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-black border shrink-0"
              style={{
                color: isDark ? theme.darkAccent : theme.accent,
                borderColor: `${isDark ? theme.darkAccent : theme.accent}44`,
                background: isDark ? "#0f1723" : "#f8fafc",
              }}
            >
              {theme.abbrev}
            </span>
          </div>
          <p
            className={`font-body text-xs mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#475569]"
            }`}
          >
            {w.regionName}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 pr-3 sm:pr-4 shrink-0">
        {w.residentEstimate ? (
          <span
            className={`hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
              isDark
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                : "bg-[#dcfce7] text-[#166534]"
            }`}
          >
            {w.residentEstimate}
          </span>
        ) : openCount != null ? (
          <span
            className={`hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
              isDark
                ? "bg-slate-800 text-sky-300 border border-slate-700"
                : "bg-[#eff6ff] text-[#1d4ed8]"
            }`}
          >
            {openCount} Active Reports
          </span>
        ) : null}
        <span
          className="font-display text-[11px] font-extrabold whitespace-nowrap group-hover:translate-x-0.5 transition-transform"
          style={{ color: isDark ? theme.darkAccent : theme.accent }}
        >
          View →
        </span>
      </div>
    </Link>
  );
}
