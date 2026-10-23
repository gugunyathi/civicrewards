import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, LayoutGrid, Search, Smartphone, Users, Vote } from "lucide-react";
import { TOP_MUNICIPALITIES, WARDS_BY_MUNICIPALITY, getPublicWardSummary, type WardListing } from "@/lib/wardDirectory";
import { getCandidateMunicipalities, type CandidateMunicipality } from "@/lib/electionCandidateDirectory";

type ExplorerTab = "wards" | "councillors";

// The 9 municipalities above already have real sitting-councillor data (see
// TOP_MUNICIPALITIES) — their matching slugs in the nationwide 2026
// candidate directory, confirmed by direct lookup against
// election_2026_municipalities so the "all other municipalities" list below
// never double-lists one of these 9 under a slightly different name.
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

const ACCENT = "#C6FF3D";
const CARD = "#161b22";
const BORDER = "rgba(255,255,255,0.08)";

function CouncillorDirectoryPage() {
  const [selectedId, setSelectedId] = useState(TOP_MUNICIPALITIES[0]!.id);
  const [search, setSearch] = useState("");
  const [openCounts, setOpenCounts] = useState<Record<string, number | null>>({});
  const [tab, setTab] = useState<ExplorerTab>("wards");
  const [moreMunicipalities, setMoreMunicipalities] = useState<CandidateMunicipality[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [moreSearch, setMoreSearch] = useState("");

  const wards = WARDS_BY_MUNICIPALITY[selectedId] ?? [];
  const selected = TOP_MUNICIPALITIES.find((m) => m.id === selectedId)!;
  const candidateSlugForSelected = TOP_MUNICIPALITY_CANDIDATE_SLUGS[selectedId];

  useEffect(() => {
    getCandidateMunicipalities()
      .then((list) => setMoreMunicipalities(list.filter((m) => !TOP_MUNICIPALITY_SLUG_SET.has(m.slug))))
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
    // Keyed by municipalityId+wardNumber, not wardNumber alone — ward
    // numbers restart at 1 in every municipality, so "ward 1" in Cape Town
    // and "ward 1" in Johannesburg would otherwise silently share one
    // cached count.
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
        (w.councillorName ?? "").toLowerCase().includes(q),
    );
  }, [wards, search]);

  return (
    <div className="min-h-screen bg-[#0d1117] text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-[#161b22] px-4 sm:px-6 py-3 sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-slate-700 hover:text-emerald-300 border border-slate-700 transition shadow-sm"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Back to Website Home</span>
              <span className="sm:hidden">Back</span>
            </Link>
            <div className="flex items-center gap-2">
              <p className="font-extrabold text-sm sm:text-base text-white">CivicRewards</p>
              <span className="hidden sm:inline-block rounded bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                Councillor Directory
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/ReportApp"
              className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-emerald-400 font-semibold px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 transition"
            >
              <Smartphone className="size-3.5" />
              Resident App
            </Link>
            <Link
              to="/councillor/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
            >
              Councillor Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col md:flex-row gap-6">
        {/* Left panel — Top 9 municipalities, ~25% width */}
        <aside className="md:w-[25%] shrink-0 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 px-1">
            Municipalities
          </p>
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1">
            {TOP_MUNICIPALITIES.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className="shrink-0 md:shrink text-left rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition whitespace-nowrap md:whitespace-normal"
                  style={{
                    background: active ? "rgba(198,255,61,0.1)" : "transparent",
                    border: `1px solid ${active ? ACCENT + "60" : BORDER}`,
                    color: active ? ACCENT : "rgba(226,232,240,0.7)",
                  }}
                >
                  {m.name}
                  {!m.connected && (
                    <span className="ml-1.5 text-[10px] font-normal text-slate-500">soon</span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setShowMore((v) => !v)}
            className="mt-3 flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition"
            style={{ border: `1px solid ${BORDER}`, color: "rgba(226,232,240,0.6)" }}
          >
            <span>
              {showMore
                ? "Hide other municipalities"
                : `Show all municipalities${moreMunicipalities.length ? ` (+${moreMunicipalities.length} more)` : ""}`}
            </span>
            <ChevronDown
              className="size-3.5 shrink-0 transition-transform"
              style={{ transform: showMore ? "rotate(180deg)" : "none" }}
            />
          </button>

          {showMore && (
            <div className="mt-2">
              <p className="text-[11px] text-slate-500 px-1 mb-2">
                No sitting-councillor data yet for these — tap one to see its 2026 election
                candidates instead.
              </p>
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-500" />
                <input
                  type="text"
                  value={moreSearch}
                  onChange={(e) => setMoreSearch(e.target.value)}
                  placeholder="Search municipality or province..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-8 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <nav className="flex flex-col gap-1 max-h-[50vh] overflow-y-auto pr-1">
                {filteredMoreMunicipalities.map((m) => (
                  <Link
                    key={m.slug}
                    to="/candidates"
                    search={{ m: m.slug }}
                    className="text-left rounded-xl px-3.5 py-2 text-xs font-semibold transition"
                    style={{ border: `1px solid ${BORDER}`, color: "rgba(226,232,240,0.6)" }}
                  >
                    <span className="block truncate">{m.name}</span>
                    <span className="block text-[10px] font-normal text-slate-500">{m.province}</span>
                  </Link>
                ))}
                {filteredMoreMunicipalities.length === 0 && moreMunicipalities.length > 0 && (
                  <p className="text-xs text-slate-500 px-1 py-2">No municipality matches "{moreSearch}".</p>
                )}
              </nav>
            </div>
          )}
        </aside>

        {/* Right panel — ward explorer, ~75% width */}
        <section className="flex-1 min-w-0">
          <div
            className="sticky top-[61px] z-30 -mx-1 px-1 pb-3 pt-1 flex flex-col sm:flex-row gap-2.5 sm:items-center"
            style={{ background: "#0d1117" }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Ward Number (e.g. Ward 115) or Councillor Name..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
              />
            </div>
            <div
              className="inline-flex items-center gap-1 rounded-xl p-1 shrink-0"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${BORDER}` }}
            >
              <button
                onClick={() => setTab("wards")}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
                style={
                  tab === "wards"
                    ? { background: "rgba(198,255,61,0.1)", border: `1px solid ${ACCENT}60`, color: ACCENT }
                    : { background: "transparent", border: "1px solid transparent", color: "rgba(226,232,240,0.55)" }
                }
              >
                <LayoutGrid className="size-3.5" />
                Wards
              </button>
              <button
                onClick={() => setTab("councillors")}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
                style={
                  tab === "councillors"
                    ? { background: "rgba(198,255,61,0.1)", border: `1px solid ${ACCENT}60`, color: ACCENT }
                    : { background: "transparent", border: "1px solid transparent", color: "rgba(226,232,240,0.55)" }
                }
              >
                <Users className="size-3.5" />
                Councillors
              </button>
              <Link
                to="/candidates"
                search={candidateSlugForSelected ? { m: candidateSlugForSelected } : {}}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
                style={{ background: "transparent", border: "1px solid transparent", color: "rgba(226,232,240,0.55)" }}
              >
                <Vote className="size-3.5" />
                Candidates
              </Link>
            </div>
          </div>

          <div className="mt-2">
            <h1 className="font-extrabold text-lg sm:text-xl text-white">{selected.name}</h1>
            <p className="text-xs text-slate-400 mt-1">
              {wards.length === 0
                ? "This municipality isn't connected yet — check back soon."
                : `${filteredWards.length} of ${wards.length} ${tab === "wards" ? "ward" : "councillor"}${wards.length === 1 ? "" : "s"} shown.`}
            </p>
          </div>

          {wards.length === 0 ? (
            <div
              className="mt-5 rounded-2xl p-8 text-center"
              style={{ background: CARD, border: `1px solid ${BORDER}` }}
            >
              <p className="text-sm text-slate-300 font-semibold">Not yet connected</p>
              <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
                {tab === "wards"
                  ? `We don't have real ward or councillor data for ${selected.name} yet. City of Johannesburg's Ward 115 is live today — more municipalities are on our roadmap.`
                  : `No councillors listed for ${selected.name} yet. City of Johannesburg's Ward 115 has a real, claimed councillor today — more municipalities are on our roadmap.`}
              </p>
            </div>
          ) : tab === "wards" ? (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredWards.map((w) => (
                <WardCard
                  key={`${w.municipalityId}-${w.wardNumber}`}
                  ward={w}
                  openCount={openCounts[`${w.municipalityId}-${w.wardNumber}`]}
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-2.5">
              {filteredWards.map((w) => (
                <CouncillorRow
                  key={`${w.municipalityId}-${w.wardNumber}`}
                  ward={w}
                  openCount={openCounts[`${w.municipalityId}-${w.wardNumber}`]}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Split "Baronetcy Estate / De Duin (+10 more)" into the individual named
// suburbs plus the trailing count, so the card can render them as real
// chips instead of one truncated line.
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

function PartyBadge({ party }: { party: string | null }) {
  if (!party) return null;
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
      style={{ background: "rgba(255,255,255,0.06)", color: "rgba(226,232,240,0.75)", border: `1px solid ${BORDER}` }}
    >
      {party}
    </span>
  );
}

function WardCard({ ward: w, openCount }: { ward: WardListing; openCount: number | null | undefined }) {
  const { names, more } = splitNeighbourhoods(w.regionName);
  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      className="group block rounded-2xl p-4 transition hover:border-emerald-400/40 hover:shadow-[0_0_0_1px_rgba(198,255,61,0.15),0_8px_24px_-8px_rgba(0,0,0,0.5)]"
      style={{ background: CARD, border: `1px solid ${BORDER}` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center justify-center rounded-lg text-[11px] font-extrabold shrink-0"
          style={{ width: 30, height: 30, background: "rgba(198,255,61,0.1)", border: `1px solid ${ACCENT}40`, color: ACCENT }}
        >
          {w.wardNumber}
        </span>
        <PartyBadge party={w.party} />
      </div>

      <p className="text-sm font-bold text-white mt-3">
        {w.councillorName ? `Cllr ${w.councillorName}` : "Unclaimed profile"}
      </p>
      <p className="text-[11px] mt-0.5" style={{ color: w.councillorName ? ACCENT : "rgba(226,232,240,0.4)" }}>
        {w.councillorName ? "Ward councillor" : "Not yet claimed"}
      </p>

      {names.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {names.slice(0, 4).map((n) => (
            <span key={n} className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-400">
              {n}
            </span>
          ))}
          {(more > 0 || names.length > 4) && (
            <span className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-500">
              +{more || names.length - 4} more
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 mt-3 pt-3" style={{ borderTop: `1px solid ${BORDER}` }}>
        {w.residentEstimate && (
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
            {w.residentEstimate}
          </span>
        )}
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          {openCount == null ? "…" : `${openCount} Active Reports`}
        </span>
      </div>
    </Link>
  );
}

function CouncillorRow({ ward: w, openCount }: { ward: WardListing; openCount: number | null | undefined }) {
  const unclaimed = !w.councillorName;
  return (
    <Link
      to="/councillor/$municipalityId/$wardNumber"
      params={{ municipalityId: w.municipalityId, wardNumber: w.wardNumber }}
      className="flex items-center justify-between gap-4 rounded-2xl p-4 transition hover:border-emerald-400/40"
      style={{ background: CARD, border: `1px solid ${BORDER}` }}
    >
      <div className="min-w-0 flex items-center gap-3">
        <span
          className="inline-flex items-center justify-center rounded-lg text-[11px] font-extrabold shrink-0"
          style={{ width: 30, height: 30, background: "rgba(198,255,61,0.1)", border: `1px solid ${ACCENT}40`, color: ACCENT }}
        >
          {w.wardNumber}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p
              className="text-sm font-bold truncate"
              style={{ color: unclaimed ? "rgba(226,232,240,0.45)" : "white", fontStyle: unclaimed ? "italic" : "normal" }}
            >
              {unclaimed ? "Unclaimed profile" : `Cllr ${w.councillorName}`}
            </p>
            <PartyBadge party={w.party} />
          </div>
          <p className="text-xs mt-1 text-slate-400 truncate">{w.regionName}</p>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {w.residentEstimate && (
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300 whitespace-nowrap">
            {w.residentEstimate}
          </span>
        )}
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300 whitespace-nowrap">
          {openCount == null ? "…" : `${openCount} Active Reports`}
        </span>
      </div>
    </Link>
  );
}
