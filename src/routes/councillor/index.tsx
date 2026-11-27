import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  Home,
  LayoutGrid,
  Moon,
  Smartphone,
  Sun,
  User,
  Users,
  Vote,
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
import type { PredictiveSuggestion } from "@/lib/predictiveSearch";
import { PredictiveSearchInput } from "@/components/PredictiveSearchInput";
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
  const navigate = useNavigate();
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [selectedId, setSelectedId] = usePersistedPreference<string>(
    "civicrewards_councillor_municipality",
    TOP_MUNICIPALITIES[0]!.id,
    isValidMunicipalityId,
  );
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState<string>("all");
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

  // Instant client-side predictive suggestions from site content + loaded municipalities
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

  // Instant predictive suggestions for "+ more municipalities" sidebar search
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

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 overflow-x-clip ${
        isDark
          ? "bg-[#0B0F17] text-white selection:bg-emerald-500 selection:text-slate-950"
          : "bg-[#F5F2EB] text-[#141920] selection:bg-[#062820] selection:text-white"
      }`}
    >
      {/* Sticky CivicRewards Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark ? "border-white/10 bg-[#0D1422]/90" : "border-[#DFD9CC] bg-white/92"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/"
              aria-label="Back to Home"
              title="Back to Home"
              className={`grid size-8 sm:size-9 place-items-center rounded-xl transition shrink-0 border ${
                isDark
                  ? "bg-white/5 text-emerald-400 hover:bg-white/10 border-white/10"
                  : "bg-[#F5F2EB] text-[#062820] hover:bg-[#062820] hover:text-white border-[#DFD9CC]"
              }`}
            >
              <ArrowLeft className="size-4" />
            </Link>

            <Link to="/" className="flex items-center gap-2 min-w-0 group">
              <div
                className={`grid size-8 sm:size-9 place-items-center rounded-xl font-display text-base sm:text-lg font-extrabold shrink-0 transition group-hover:scale-105 ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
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
              to="/candidates"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold border transition ${
                isDark
                  ? "bg-white/5 text-slate-200 hover:text-white border-white/10"
                  : "bg-white text-[#141920] hover:border-[#065F46] hover:text-[#065F46] border-[#DFD9CC]"
              }`}
            >
              <Vote className="size-3.5 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">2026 Candidates</span>
              <span className="sm:hidden">2026</span>
            </Link>

            <Link
              to="/"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold border transition ${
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
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-1.5 text-xs font-bold transition shrink-0 ${
                isDark
                  ? "bg-[#10B981] hover:bg-[#34D399] text-[#041B15]"
                  : "bg-[#062820] hover:bg-[#065F46] text-white"
              }`}
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">Reporting App</span>
              <span className="md:hidden">Report</span>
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
                <span>South Africa Municipal Directory</span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className={isDark ? "text-[#38BDF8]" : "text-[#92400E]"}>
                  9 Metros &amp; LGE 2026 Connected
                </span>
              </div>
              <h1
                className={`mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance ${
                  isDark ? "text-white" : "text-[#141920]"
                }`}
              >
                Find Your Ward Councillor &amp; Service Channels
              </h1>
              <p
                className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                  isDark ? "text-[#94A3B8]" : "text-[#4B5563]"
                }`}
              >
                Search across sitting ward councillors, suburbs, political parties, or all{" "}
                {moreMunicipalities.length || 215} South African municipalities to view verified
                contacts, WhatsApp/Telegram channels, ward maps, and live service reports.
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
                  {wards.length}
                </p>
                <p
                  className={`font-mono text-[10px] font-semibold mt-1 ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  {selected.abbreviation} Wards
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
                  {approvedCount}
                </p>
                <p
                  className={`font-mono text-[10px] font-semibold mt-1 ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  Verified Active
                </p>
              </div>
              <Link
                to="/ReportApp"
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-3 font-display text-xs sm:text-sm font-bold transition ${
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
          {/* Mobile Municipality Horizontal Strip (< md) */}
          <div className="w-full md:hidden space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <p
                className={`font-mono text-[11px] font-bold ${
                  isDark ? "text-slate-300" : "text-[#141920]"
                }`}
              >
                Major Metros ({TOP_MUNICIPALITIES.length})
              </p>
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className={`text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  isDark ? "text-emerald-400" : "text-[#065F46]"
                }`}
              >
                {showMore
                  ? "Hide all municipalities"
                  : `+${otherMunicipalities.length || 206} more (2026 DB)`}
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
                    className={`snap-start shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition border flex items-center gap-2 cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-[#10B981] border-[#10B981] text-[#041B15]"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "bg-[#0D1422] border-white/10 text-slate-200"
                          : "bg-white border-[#DFD9CC] text-[#141920]"
                    }`}
                  >
                    <span>{m.abbreviation}</span>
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
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {showMore && (
              <div
                className={`rounded-2xl p-3 border ${
                  isDark ? "bg-[#0D1422] border-white/10" : "bg-white border-[#DFD9CC]"
                }`}
              >
                <p className={`text-[11px] mb-2 ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
                  Search all {otherMunicipalities.length || 206} municipalities for 2026 candidates:
                </p>
                <div className="mb-2">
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
                <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {filteredMoreMunicipalities.map((m) => (
                    <Link
                      key={m.slug}
                      to="/candidates"
                      search={{ m: m.slug }}
                      className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                        isDark
                          ? "border-white/10 text-white hover:border-emerald-400/50 hover:bg-white/[0.04]"
                          : "border-[#EBE6DA] text-[#141920] hover:bg-[#F5F2EB]"
                      }`}
                    >
                      <span className="block truncate font-bold">{m.name}</span>
                      <span
                        className={`block text-[10px] font-medium ${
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

          {/* Desktop Municipality Sidebar (md+) */}
          <aside
            className={`hidden md:block md:w-[255px] lg:w-[280px] shrink-0 rounded-2xl p-3.5 border sticky top-[76px] ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <div className="flex items-center justify-between px-1.5 mb-2.5">
              <p
                className={`font-mono text-xs font-bold ${
                  isDark ? "text-slate-300" : "text-[#065F46]"
                }`}
              >
                Major Metros
              </p>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isDark ? "text-slate-400" : "text-[#6B7280]"
                }`}
              >
                {TOP_MUNICIPALITIES.length}
              </span>
            </div>

            <nav className="flex flex-col gap-1">
              {TOP_MUNICIPALITIES.map((m) => {
                const active = m.id === selectedId;
                const count = (WARDS_BY_MUNICIPALITY[m.id] ?? []).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs lg:text-[13px] font-semibold transition flex items-center justify-between gap-2 border cursor-pointer ${
                      active
                        ? isDark
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "border-transparent text-slate-200 hover:bg-white/[0.04]"
                          : "border-transparent text-[#141920] hover:bg-[#F5F2EB]"
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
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
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className={`mt-3 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold border transition cursor-pointer ${
                isDark
                  ? "border-white/10 bg-[#131C2E] text-slate-200 hover:border-emerald-400/40"
                  : "border-[#DFD9CC] bg-[#F5F2EB] text-[#141920] hover:border-[#065F46]"
              }`}
            >
              <span className="truncate">
                {showMore
                  ? "Hide other municipalities"
                  : `All municipalities${otherMunicipalities.length ? ` (+${otherMunicipalities.length})` : ""}`}
              </span>
              <ChevronDown
                className={`size-3.5 shrink-0 transition-transform ${showMore ? "rotate-180" : ""}`}
              />
            </button>

            {showMore && (
              <div className="mt-2.5">
                <p
                  className={`text-[11px] px-1 mb-2 leading-snug ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  Tap any municipality below to view its 2026 election candidates.
                </p>
                <div className="mb-2">
                  <PredictiveSearchInput
                    size="sm"
                    value={moreSearch}
                    onChange={setMoreSearch}
                    localSuggestions={localMoreMuniSuggestions}
                    enableRemoteSearch={false}
                    scope="candidates"
                    isDark={isDark}
                    placeholder="Search municipality..."
                    onSelectSuggestion={(item) => {
                      if (item.municipalitySlug) {
                        navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
                      }
                    }}
                  />
                </div>
                <nav className="flex flex-col gap-1 max-h-[42vh] overflow-y-auto pr-1">
                  {filteredMoreMunicipalities.map((m) => (
                    <Link
                      key={m.slug}
                      to="/candidates"
                      search={{ m: m.slug }}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                        isDark
                          ? "border-white/10 text-white hover:border-emerald-400/40 hover:bg-white/[0.04]"
                          : "border-[#EBE6DA] text-[#141920] hover:bg-[#F5F2EB]"
                      }`}
                    >
                      <span className="block truncate font-bold">{m.name}</span>
                      <span
                        className={`block text-[10px] ${
                          isDark ? "text-slate-400" : "text-[#6B7280]"
                        }`}
                      >
                        {m.province} · {m.wardCount} wards
                      </span>
                    </Link>
                  ))}
                  {filteredMoreMunicipalities.length === 0 && otherMunicipalities.length > 0 && (
                    <p
                      className={`text-xs px-1 py-2 ${isDark ? "text-slate-400" : "text-[#6B7280]"}`}
                    >
                      No municipality matches &ldquo;{moreSearch}&rdquo;.
                    </p>
                  )}
                </nav>
              </div>
            )}
          </aside>

          {/* Right Panel — Ward & Councillor Explorer */}
          <section className="flex-1 min-w-0 w-full">
            {/* Sticky Predictive Search + View Tabs */}
            <div
              className={`sticky top-[53px] sm:top-[61px] z-30 -mx-1 px-1 py-2.5 backdrop-blur-md flex flex-col gap-2 ${
                isDark ? "bg-[#0B0F17]/95" : "bg-[#F5F2EB]/95"
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-2.5 lg:items-center">
                <PredictiveSearchInput
                  value={search}
                  onChange={setSearch}
                  localSuggestions={localWardSuggestions}
                  onSelectSuggestion={handleSelectMainSuggestion}
                  scope="councillor"
                  municipalityId={selectedId}
                  municipalitySlug={candidateSlugForSelected}
                  isDark={isDark}
                  placeholder="Predictive search: Ward #, Councillor, Suburb, Party, or City..."
                />

                <div
                  className={`grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl p-1 border shrink-0 ${
                    isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-[#EBE6DA]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTab("wards")}
                    className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                      tab === "wards"
                        ? isDark
                          ? "bg-[#10B981] text-[#041B15]"
                          : "bg-[#062820] text-white"
                        : isDark
                          ? "text-slate-300 hover:text-white"
                          : "text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    <LayoutGrid className="size-3.5 shrink-0" />
                    <span>Wards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("councillors")}
                    className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                      tab === "councillors"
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
                  <Link
                    to="/candidates"
                    search={candidateSlugForSelected ? { m: candidateSlugForSelected } : {}}
                    className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                      isDark
                        ? "text-slate-300 hover:text-emerald-300"
                        : "text-[#4B5563] hover:text-[#065F46]"
                    }`}
                  >
                    <Vote className="size-3.5 shrink-0" />
                    <span>Candidates</span>
                  </Link>
                </div>
              </div>

              {/* Interactive Party & Verified Filter Controls */}
              {wards.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPartyFilter("all")}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                      partyFilter === "all"
                        ? isDark
                          ? "bg-white/15 border-white/30 text-white"
                          : "bg-[#062820] border-[#062820] text-white"
                        : isDark
                          ? "bg-[#0D1422] border-white/10 text-slate-300 hover:text-white"
                          : "bg-white border-[#DFD9CC] text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    All ({wards.length})
                  </button>
                  {approvedCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPartyFilter((prev) => (prev === "verified" ? "all" : "verified"))
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                        partyFilter === "verified"
                          ? isDark
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                            : "bg-[#065F46] border-[#065F46] text-white"
                          : isDark
                            ? "bg-[#0D1422] border-white/10 text-emerald-300 hover:border-emerald-400/40"
                            : "bg-white border-[#DFD9CC] text-[#065F46] hover:border-[#065F46]"
                      }`}
                    >
                      Verified Active ({approvedCount})
                    </button>
                  )}
                  {topParties.map((p) => {
                    const active = partyFilter.toLowerCase() === p.name.toLowerCase();
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setPartyFilter((prev) => (prev === p.name ? "all" : p.name))}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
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
                <h2
                  className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${
                    isDark ? "text-white" : "text-[#141920]"
                  }`}
                >
                  {selected.name}
                </h2>
                <p
                  className={`font-mono text-xs mt-0.5 tabular-nums ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  {wards.length === 0
                    ? "This municipality isn't connected yet — check back soon."
                    : `Showing ${filteredWards.length} of ${wards.length} ${
                        tab === "wards" ? "ward" : "councillor"
                      }${wards.length === 1 ? "" : "s"}${
                        partyFilter !== "all" ? ` · ${partyFilter}` : ""
                      }`}
                </p>
              </div>
            </div>

            {/* Results */}
            {wards.length === 0 ? (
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
                  Not yet connected
                </p>
                <p
                  className={`text-xs mt-1.5 max-w-md mx-auto ${
                    isDark ? "text-slate-400" : "text-[#4B5563]"
                  }`}
                >
                  We don't have ward data for {selected.name} yet. More municipalities are being
                  added continuously.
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
                  No wards match your filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPartyFilter("all");
                  }}
                  className={`mt-3 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    isDark
                      ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                      : "bg-[#062820] text-white hover:bg-[#065F46]"
                  }`}
                >
                  Reset Filters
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
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/50"
          : "bg-white border-[#DFD9CC] text-[#141920] hover:border-[#065F46]"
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
          <span className="font-display text-[11px] font-extrabold tracking-[0.04em] uppercase whitespace-nowrap tabular-nums">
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
      <div className="p-3.5 flex items-center gap-3 flex-1">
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
              isDark ? "text-white" : "text-[#141920]"
            }`}
          >
            {displayName}
          </p>
          <p
            className={`font-body text-[11px] mt-0.5 truncate ${
              isDark ? "text-[#94A3B8]" : "text-[#4B5563]"
            }`}
          >
            {areaText}
          </p>
        </div>
      </div>

      {/* Clean Typographic Footer */}
      <div
        className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 font-mono text-[11px] ${
          isDark ? "bg-[#111827] border-white/10" : "bg-[#FAF8F4] border-[#EBE6DA]"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          {w.residentEstimate ? (
            <span
              className={`font-semibold truncate ${isDark ? "text-[#34D399]" : "text-[#065F46]"}`}
            >
              {w.residentEstimate}
            </span>
          ) : openCount != null ? (
            <span
              className={`font-semibold truncate tabular-nums ${isDark ? "text-[#38BDF8]" : "text-[#065F46]"}`}
            >
              {openCount} Active Reports
            </span>
          ) : (
            <span
              className={`font-semibold truncate ${isDark ? "text-slate-300" : "text-[#4B5563]"}`}
            >
              {theme.abbrev}
            </span>
          )}
        </div>
        <span
          className="font-display text-[11px] font-extrabold whitespace-nowrap group-hover:translate-x-0.5 transition-transform shrink-0"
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
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/50"
          : "bg-white border-[#DFD9CC] text-[#141920] hover:border-[#065F46]"
      }`}
    >
      <div className="min-w-0 flex items-center gap-3 p-3 sm:p-3.5 flex-1">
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
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="rounded px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white shrink-0 tabular-nums"
              style={{ background: theme.bannerBg }}
            >
              WARD {w.wardNumber}
            </span>
            <p
              className={`font-display text-sm sm:text-[15px] font-bold truncate ${
                unclaimed
                  ? isDark
                    ? "italic text-slate-400"
                    : "italic text-[#6B7280]"
                  : isDark
                    ? "text-white"
                    : "text-[#141920]"
              }`}
            >
              {displayName}
            </p>
            <span
              className={`hidden sm:inline font-mono text-[11px] font-bold ${
                isDark ? "text-slate-400" : "text-[#6B7280]"
              }`}
            >
              · {theme.abbrev}
            </span>
          </div>
          <p
            className={`font-body text-xs mt-0.5 truncate ${
              isDark ? "text-[#94A3B8]" : "text-[#4B5563]"
            }`}
          >
            {w.regionName}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 pr-3 sm:pr-4 shrink-0">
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
            className={`hidden sm:inline font-mono text-[11px] font-semibold whitespace-nowrap tabular-nums ${
              isDark ? "text-[#38BDF8]" : "text-[#065F46]"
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
