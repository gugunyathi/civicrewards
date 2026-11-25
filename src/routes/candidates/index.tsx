import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MapPin, Search, Vote } from "lucide-react";
import {
  getCandidateMunicipalities,
  getCandidateWards,
  type CandidateMunicipality,
  type CandidateWardSummary,
} from "@/lib/electionCandidateDirectory";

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
          "Every ward councillor candidate standing in South Africa's 2026 local government elections, for all 4 485 wards nationwide.",
      },
    ],
  }),
  component: CandidateDirectoryPage,
});

const ACCENT = "#C6FF3D";
const CARD = "#161b22";
const BORDER = "rgba(255,255,255,0.08)";

function CandidateDirectoryPage() {
  const { m: preselectedSlug } = Route.useSearch();
  const [municipalities, setMunicipalities] = useState<CandidateMunicipality[]>([]);
  const [muniSearch, setMuniSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(preselectedSlug ?? null);
  const [wards, setWards] = useState<CandidateWardSummary[] | "loading">("loading");
  const [wardSearch, setWardSearch] = useState("");

  useEffect(() => {
    getCandidateMunicipalities()
      .then(setMunicipalities)
      .catch(() => setMunicipalities([]));
  }, []);

  useEffect(() => {
    if (!selectedSlug) return;
    setWards("loading");
    setWardSearch("");
    getCandidateWards({ data: { municipalitySlug: selectedSlug } })
      .then(setWards)
      .catch(() => setWards([]));
  }, [selectedSlug]);

  const filteredMunicipalities = useMemo(() => {
    const q = muniSearch.trim().toLowerCase();
    if (!q) return municipalities;
    return municipalities.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.province ?? "").toLowerCase().includes(q),
    );
  }, [municipalities, muniSearch]);

  const selected = municipalities.find((m) => m.slug === selectedSlug) ?? null;

  const filteredWards = useMemo(() => {
    if (wards === "loading") return [];
    const q = wardSearch.trim().toLowerCase();
    if (!q) return wards;
    return wards.filter(
      (w) => w.wardNumber.toLowerCase().includes(q) || (w.areas ?? "").toLowerCase().includes(q),
    );
  }, [wards, wardSearch]);

  return (
    <div className="min-h-screen bg-[#0d1117] text-slate-100 font-sans overflow-x-hidden">
      <header className="border-b border-slate-800 bg-[#161b22] px-4 sm:px-6 py-3 sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 min-w-0">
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
                2026 Election Candidates
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col md:flex-row gap-6">
        {/* Left panel — searchable nationwide municipality list */}
        <aside className="md:w-[30%] shrink-0 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 px-1">
            All {municipalities.length || 215} Municipalities
          </p>
          <div className="relative mb-2.5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
            <input
              type="text"
              value={muniSearch}
              onChange={(e) => setMuniSearch(e.target.value)}
              placeholder="Search municipality or province..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <nav className="flex flex-col gap-1 max-h-[38vh] md:max-h-[65vh] overflow-y-auto pr-1">
            {filteredMunicipalities.map((m) => {
              const active = m.slug === selectedSlug;
              return (
                <button
                  key={m.slug}
                  onClick={() => setSelectedSlug(m.slug)}
                  className="text-left rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition"
                  style={{
                    background: active ? "rgba(198,255,61,0.1)" : "transparent",
                    border: `1px solid ${active ? ACCENT + "60" : BORDER}`,
                    color: active ? ACCENT : "rgba(226,232,240,0.7)",
                  }}
                >
                  <span className="block truncate">{m.name}</span>
                  <span className="block text-[10px] font-normal text-slate-500">
                    {m.province} · {m.wardCount} wards
                  </span>
                </button>
              );
            })}
            {filteredMunicipalities.length === 0 && municipalities.length > 0 && (
              <p className="text-xs text-slate-500 px-1 py-2">
                No municipality matches "{muniSearch}".
              </p>
            )}
          </nav>
        </aside>

        {/* Right panel — ward list for the selected municipality */}
        <section className="flex-1 min-w-0">
          {!selected ? (
            <div
              className="rounded-2xl p-8 text-center"
              style={{ background: CARD, border: `1px solid ${BORDER}` }}
            >
              <Vote className="size-8 mx-auto mb-3" style={{ color: ACCENT }} />
              <p className="text-sm font-semibold text-slate-200">
                Find who's standing in your ward
              </p>
              <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
                Search for your municipality on the left to see every certified candidate in all{" "}
                {municipalities.reduce((sum, m) => sum + m.wardCount, 0) || "4 485"} wards
                nationwide, from the IEC's certified 2026 candidate list.
              </p>
            </div>
          ) : (
            <>
              <div
                className="sticky top-[61px] z-30 -mx-1 px-1 pb-3 pt-1"
                style={{ background: "#0d1117" }}
              >
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <MapPin className="size-3.5" />
                  {selected.province}
                </div>
                <h1 className="font-extrabold text-lg sm:text-xl text-white">{selected.name}</h1>
                <p className="text-xs text-slate-400 mt-1">
                  {wards === "loading"
                    ? "Loading wards…"
                    : `${filteredWards.length} of ${wards.length} ward${wards.length === 1 ? "" : "s"} shown.`}
                </p>
                <div className="relative mt-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                  <input
                    type="text"
                    value={wardSearch}
                    onChange={(e) => setWardSearch(e.target.value)}
                    placeholder="Search by ward number or area..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                </div>
              </div>

              {wards === "loading" ? (
                <p className="text-sm text-slate-400 mt-5">Loading wards…</p>
              ) : (
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredWards.map((w) => (
                    <Link
                      key={w.wardNumber}
                      to="/candidates/$municipalitySlug/$wardNumber"
                      params={{ municipalitySlug: selected.slug, wardNumber: w.wardNumber }}
                      className="group block rounded-2xl p-4 transition hover:border-emerald-400/40 hover:shadow-[0_0_0_1px_rgba(198,255,61,0.15),0_8px_24px_-8px_rgba(0,0,0,0.5)]"
                      style={{ background: CARD, border: `1px solid ${BORDER}` }}
                    >
                      <span
                        className="inline-flex items-center justify-center rounded-lg text-[11px] font-extrabold shrink-0"
                        style={{
                          width: 30,
                          height: 30,
                          background: "rgba(198,255,61,0.1)",
                          border: `1px solid ${ACCENT}40`,
                          color: ACCENT,
                        }}
                      >
                        {w.wardNumber}
                      </span>
                      <p className="text-sm font-bold text-white mt-3 line-clamp-2">
                        {w.areas ?? "Ward " + w.wardNumber}
                      </p>
                      <p className="text-[11px] mt-2 text-slate-400">
                        {w.candidateCount} candidate{w.candidateCount === 1 ? "" : "s"} standing
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
