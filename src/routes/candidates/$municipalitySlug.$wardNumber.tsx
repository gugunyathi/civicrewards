import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Home, LayoutGrid, Moon, Rows3, Smartphone, Sun } from "lucide-react";
import {
  getCandidatesForWard,
  type CandidateListItem,
  type WardCandidatesPayload,
} from "@/lib/electionCandidateDirectory";
import {
  getShadowClaimsForCandidates,
  type ShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";
import type { PredictiveSuggestion } from "@/lib/predictiveSearch";
import { PredictiveSearchInput } from "@/components/PredictiveSearchInput";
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
  const navigate = useNavigate();
  const { municipalitySlug, wardNumber } = Route.useParams();
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [cardFormat, setCardFormat] = usePersistedPreference<WardCardFormat>(
    "civicrewards_candidate_ward_format",
    "short",
    isValidWardCardFormat,
  );

  const [data, setData] = useState<WardData>("loading");
  const [claims, setClaims] = useState<Record<number, ShadowCouncillorClaim>>({});
  const [jumpQuery, setJumpQuery] = useState("");
  const [activeLongCard, setActiveLongCard] = useState<CandidateCardSubject | null>(null);
  const [claimingCandidate, setClaimingCandidate] = useState<CandidateListItem | null>(null);
  const [reportingCandidate, setReportingCandidate] = useState<CandidateListItem | null>(null);

  useEffect(() => {
    setData("loading");
    setJumpQuery("");
    setActiveLongCard(null);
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

  const localJumpSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = jumpQuery.trim().toLowerCase();
    if (!q || !data || data === "loading") return [];
    const out: PredictiveSuggestion[] = [];
    for (const c of subjects) {
      if (out.length >= 6) break;
      if (
        c.name.toLowerCase().includes(q) ||
        c.party.toLowerCase().includes(q) ||
        (c.areas ?? "").toLowerCase().includes(q)
      ) {
        out.push({
          id: `ward-cand-${c.id}`,
          kind: "candidate",
          title: c.name,
          subtitle: `${c.party} · Ward ${wardNumber}${c.areas ? ` · ${c.areas}` : ""}`,
          badge: "In This Ward",
          source: "site",
          candidateId: c.id,
          municipalitySlug,
          wardNumber,
          claimed: Boolean(claims[c.id]),
        });
      }
    }
    return out;
  }, [jumpQuery, data, subjects, wardNumber, municipalitySlug, claims]);

  const handleSelectJump = (item: PredictiveSuggestion) => {
    setJumpQuery("");
    if (
      item.kind === "candidate" &&
      item.candidateId &&
      item.municipalitySlug === municipalitySlug &&
      item.wardNumber === wardNumber
    ) {
      const matched = subjects.find((s) => s.id === item.candidateId);
      if (matched) {
        setActiveLongCard(matched);
        return;
      }
    }

    if (
      (item.kind === "candidate" || item.kind === "area") &&
      item.municipalitySlug &&
      item.wardNumber
    ) {
      navigate({
        to: "/candidates/$municipalitySlug/$wardNumber",
        params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "ward" && item.municipalityId && item.wardNumber) {
      navigate({
        to: "/councillor/$municipalityId/$wardNumber",
        params: { municipalityId: item.municipalityId, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "municipality" && item.municipalitySlug) {
      navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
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
      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors pt-[env(safe-area-inset-top)] ${
          isDark ? "border-white/10 bg-[#0D1422]/90" : "border-[#DFD9CC] bg-white/92"
        }`}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/candidates"
              search={{ m: municipalitySlug }}
              aria-label="Back to Directory"
              title="Back to Directory"
              className={`grid size-10 sm:size-9 place-items-center rounded-xl transition active:scale-95 shrink-0 border ${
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Light / Dark Mode Selector (Light Default) */}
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
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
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
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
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
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-xl min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-bold border transition active:scale-[0.98] ${
                isDark
                  ? "bg-white/5 text-slate-300 hover:text-white border-white/10"
                  : "bg-white text-[#4B5563] hover:text-[#141920] border-[#DFD9CC]"
              }`}
            >
              <Home className="size-3.5" />
              <span>Home</span>
            </Link>

            <Link
              to="/ReportApp"
              className={`inline-flex items-center gap-1.5 rounded-xl min-h-[40px] sm:min-h-0 px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-bold transition active:scale-[0.98] shrink-0 ${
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

      <main className="mx-auto max-w-4xl px-3 sm:px-6 py-5 sm:py-8 space-y-4 sm:space-y-5">
        {/* Predictive Quick-Jump Search Bar */}
        <PredictiveSearchInput
          size="sm"
          value={jumpQuery}
          onChange={setJumpQuery}
          localSuggestions={localJumpSuggestions}
          onSelectSuggestion={handleSelectJump}
          scope="candidates"
          municipalitySlug={municipalitySlug}
          isDark={isDark}
          placeholder="Quick-jump: search candidates in this ward, another ward, suburb, or municipality..."
        />

        {data === "loading" && (
          <div
            className={`rounded-2xl border p-10 text-center ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
              Loading Ward {wardNumber} candidates…
            </p>
          </div>
        )}

        {data === null && (
          <div
            className={`rounded-2xl border p-8 text-center ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <p
              className={`font-display text-base font-bold ${
                isDark ? "text-white" : "text-[#141920]"
              }`}
            >
              We don't have this ward yet
            </p>
            <p className={`text-xs mt-1.5 ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
              Ward {wardNumber} isn't in our 2026 candidate list for that municipality.
            </p>
            <Link
              to="/candidates"
              className={`inline-flex items-center justify-center min-h-[44px] mt-4 rounded-xl px-4 py-2 font-display text-xs font-bold transition active:scale-[0.98] ${
                isDark
                  ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                  : "bg-[#062820] text-white hover:bg-[#065F46]"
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
                isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="min-w-0">
                  <p
                    className={`font-mono text-[11px] font-bold uppercase tracking-[0.14em] ${
                      isDark ? "text-emerald-400" : "text-[#065F46]"
                    }`}
                  >
                    2026 Local Government Elections
                    {data.municipalityName ? ` · ${data.municipalityName}` : ""}
                  </p>
                  <h1
                    className={`mt-1.5 font-display text-xl sm:text-2xl font-extrabold tracking-tight ${
                      isDark ? "text-white" : "text-[#141920]"
                    }`}
                  >
                    Ward {wardNumber} — {data.areas ?? "Candidates"}
                  </h1>
                  <p
                    className={`text-xs sm:text-sm mt-1 tabular-nums ${
                      isDark ? "text-slate-400" : "text-[#4B5563]"
                    }`}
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
                  className={`grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 rounded-xl p-1 border self-start sm:self-center shrink-0 ${
                    isDark ? "border-white/10 bg-[#0B0F17]" : "border-[#DFD9CC] bg-[#F5F2EB]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setCardFormat("short")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] cursor-pointer ${
                      cardFormat === "short"
                        ? isDark
                          ? "bg-[#10B981] text-[#041B15]"
                          : "bg-[#062820] text-white"
                        : isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    <LayoutGrid className="size-3.5" />
                    Short Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardFormat("long")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] cursor-pointer ${
                      cardFormat === "long"
                        ? isDark
                          ? "bg-[#10B981] text-[#041B15]"
                          : "bg-[#062820] text-white"
                        : isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-[#4B5563] hover:text-[#141920]"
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
              <div className="mx-auto max-w-[760px] space-y-5">
                {subjects.map((c) => (
                  <CandidateLongCard
                    key={c.id}
                    candidate={c}
                    municipalitySlug={municipalitySlug}
                    municipalityName={data.municipalityName}
                    claim={claims[c.id] ?? null}
                    isDark={isDark}
                    showWardBallotButton={false}
                    onOpenFullPage={() => setActiveLongCard(c)}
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
