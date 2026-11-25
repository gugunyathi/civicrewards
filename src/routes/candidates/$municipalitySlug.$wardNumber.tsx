import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Home, LayoutGrid, Moon, Rows3, Smartphone, Sun, Vote } from "lucide-react";
import {
  getCandidatesForWard,
  type CandidateListItem,
  type WardCandidatesPayload,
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
  CandidateLongCard,
  CandidateLongCardModal,
  CandidateShortCard,
  ClaimModal,
  ReportModal,
  type CandidateCardSubject,
} from "@/components/candidates/CandidateCards";

type WardCardFormat = "short" | "long";
const isValidWardCardFormat = (v: string): v is WardCardFormat => v === "short" || v === "long";

export const Route = createFileRoute("/candidates/$municipalitySlug/$wardNumber")({
  head: () => ({
    meta: [
      { title: "Ward Candidates — CivicRewards" },
      {
        name: "description",
        content:
          "Every certified candidate standing in this ward for the 2026 local government elections.",
      },
    ],
  }),
  component: WardCandidatesPage,
});

type WardData = WardCandidatesPayload | null | "loading";

function WardCandidatesPage() {
  const { municipalitySlug, wardNumber } = Route.useParams();
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [cardFormat, setCardFormat] = usePersistedPreference<WardCardFormat>(
    "civicrewards_candidate_ward_format",
    "short",
    isValidWardCardFormat,
  );

  const [data, setData] = useState<WardData>("loading");
  const [claims, setClaims] = useState<Record<number, ShadowCouncillorClaim>>({});
  const [activeLongCard, setActiveLongCard] = useState<CandidateCardSubject | null>(null);
  const [claimingCandidate, setClaimingCandidate] = useState<CandidateListItem | null>(null);
  const [reportingCandidate, setReportingCandidate] = useState<CandidateListItem | null>(null);

  useEffect(() => {
    setData("loading");
    getCandidatesForWard({ data: { municipalitySlug, wardNumber } })
      .then(setData)
      .catch(() => setData(null));
  }, [municipalitySlug, wardNumber]);

  const candidateIds = useMemo(
    () => (data && data !== "loading" ? data.candidates.map((c) => c.id) : []),
    [data],
  );

  const refreshClaims = useCallback(() => {
    if (candidateIds.length === 0) return;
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

  const subjects: CandidateCardSubject[] = useMemo(() => {
    if (!data || data === "loading") return [];
    return data.candidates.map((c) => ({
      ...c,
      wardNumber,
      areas: data.areas,
    }));
  }, [data, wardNumber]);

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 overflow-x-hidden ${
        isDark
          ? "bg-[#0d1117] text-slate-100 selection:bg-emerald-500 selection:text-slate-950"
          : "bg-cream text-ink selection:bg-brand selection:text-white"
      }`}
    >
      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark
            ? "border-slate-800 bg-[#161b22]/90"
            : "border-ink/10 bg-white/90 shadow-[0_8px_24px_-14px_rgba(42,50,56,0.22)]"
        }`}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/candidates"
              search={{ m: municipalitySlug }}
              aria-label="Back to Directory"
              title="Back to Directory"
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
              <p
                className={`hidden sm:block font-display text-sm sm:text-base font-extrabold truncate ${
                  isDark ? "text-white" : "text-brand-deep"
                }`}
              >
                CivicRewards
              </p>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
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
              <Home className="size-3.5" />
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

      <main className="mx-auto max-w-4xl px-3 sm:px-6 py-5 sm:py-8 space-y-5">
        {data === "loading" && (
          <div
            className={`rounded-2xl border border-dashed p-10 text-center ${
              isDark ? "border-slate-700" : "border-ink/15"
            }`}
          >
            <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-ink/60"}`}>
              Loading Ward {wardNumber} candidates…
            </p>
          </div>
        )}

        {data === null && (
          <div
            className={`rounded-2xl border p-8 text-center ${
              isDark
                ? "border-slate-800 bg-[#161b22]"
                : "border-ink/10 bg-white shadow-[0_10px_25px_rgba(42,50,56,0.08)]"
            }`}
          >
            <p
              className={`font-display text-base font-bold ${
                isDark ? "text-slate-200" : "text-ink"
              }`}
            >
              We don't have this ward yet
            </p>
            <p className={`text-xs mt-1.5 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
              Ward {wardNumber} isn't in our 2026 candidate list for that municipality.
            </p>
            <Link
              to="/candidates"
              className={`inline-block mt-4 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                isDark
                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  : "bg-brand text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)] hover:bg-brand-deep"
              }`}
            >
              Back to Directory
            </Link>
          </div>
        )}

        {data && data !== "loading" && (
          <>
            {/* Ward Header Banner */}
            <section
              className={`rounded-2xl sm:rounded-3xl p-4 sm:p-6 border transition-colors ${
                isDark
                  ? "border-slate-800 bg-[#161b22]"
                  : "border-white/80 bg-white shadow-[0_16px_36px_-24px_rgba(42,50,56,0.3)]"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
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
                    {data.municipalityName && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isDark ? "bg-slate-800 text-slate-300" : "bg-cream text-ink/80"
                        }`}
                      >
                        {data.municipalityName}
                      </span>
                    )}
                  </div>
                  <h1
                    className={`mt-2 font-display text-xl sm:text-2xl font-extrabold tracking-tight ${
                      isDark ? "text-white" : "text-ink"
                    }`}
                  >
                    Ward {wardNumber} — {data.areas ?? "Candidates"}
                  </h1>
                  <p
                    className={`text-xs sm:text-sm mt-1 ${isDark ? "text-slate-400" : "text-ink/70"}`}
                  >
                    {data.candidates.length} certified candidate
                    {data.candidates.length === 1 ? "" : "s"} standing (IEC 16 Sep 2026 list).
                    Switch between compact short cards and full candidate cards below.
                  </p>
                </div>

                {/* Short Card vs Long Card Selector */}
                <div
                  role="group"
                  aria-label="Card display mode"
                  className={`inline-flex items-center gap-1 rounded-xl p-1 border self-start sm:self-center shrink-0 ${
                    isDark ? "border-slate-800 bg-[#0d1117]" : "border-ink/10 bg-cream"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setCardFormat("short")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      cardFormat === "short"
                        ? isDark
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                          : "bg-brand text-white shadow-xs"
                        : isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    <LayoutGrid className="size-3.5" />
                    Short Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardFormat("long")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      cardFormat === "long"
                        ? isDark
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                          : "bg-brand text-white shadow-xs"
                        : isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    <Rows3 className="size-3.5" />
                    Long Cards
                  </button>
                </div>
              </div>
            </section>

            {/* Candidate Cards Display */}
            {cardFormat === "short" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {subjects.map((c) => (
                  <CandidateShortCard
                    key={c.id}
                    candidate={c}
                    municipalityName={data.municipalityName}
                    claim={claims[c.id] ?? null}
                    isDark={isDark}
                    onOpenLongCard={() => setActiveLongCard(c)}
                  />
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-[680px] space-y-5">
                {subjects.map((c) => (
                  <CandidateLongCard
                    key={c.id}
                    candidate={c}
                    municipalitySlug={municipalitySlug}
                    municipalityName={data.municipalityName}
                    claim={claims[c.id] ?? null}
                    isDark={isDark}
                    showWardBallotButton={false}
                    onClaim={() => setClaimingCandidate(c)}
                    onReport={() => setReportingCandidate(c)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {activeLongCard && data && data !== "loading" && (
        <CandidateLongCardModal
          candidate={activeLongCard}
          municipalitySlug={municipalitySlug}
          municipalityName={data.municipalityName}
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
