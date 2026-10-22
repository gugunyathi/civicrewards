import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Vote } from "lucide-react";
import { getCandidatesForWard, type CandidateListItem } from "@/lib/electionCandidateDirectory";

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

const ACCENT = "#C6FF3D";
const CARD = "#161b22";
const BORDER = "rgba(255,255,255,0.08)";

type WardData = { areas: string | null; candidates: CandidateListItem[] } | null | "loading";

function WardCandidatesPage() {
  const { municipalitySlug, wardNumber } = Route.useParams();
  const [data, setData] = useState<WardData>("loading");

  useEffect(() => {
    setData("loading");
    getCandidatesForWard({ data: { municipalitySlug, wardNumber } })
      .then(setData)
      .catch(() => setData(null));
  }, [municipalitySlug, wardNumber]);

  return (
    <div className="min-h-screen bg-[#0d1117] text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-[#161b22] px-4 sm:px-6 py-3 sticky top-0 z-40">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <Link
            to="/candidates"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-slate-700 hover:text-emerald-300 border border-slate-700 transition shadow-sm"
          >
            <ArrowLeft className="size-3.5" />
            Directory
          </Link>
          <p className="font-extrabold text-sm sm:text-base text-white">CivicRewards</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        {data === "loading" && <p className="text-sm text-slate-400">Loading candidates…</p>}

        {data === null && (
          <div
            className="rounded-2xl p-8 text-center"
            style={{ background: CARD, border: `1px solid ${BORDER}` }}
          >
            <p className="text-sm font-semibold text-slate-200">We don't have this ward yet</p>
            <p className="text-xs text-slate-500 mt-1.5">
              Ward {wardNumber} isn't in our 2026 candidate list for that municipality.
            </p>
            <Link
              to="/candidates"
              className="inline-block mt-4 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
            >
              Back to Directory
            </Link>
          </div>
        )}

        {data && data !== "loading" && (
          <>
            <div
              className="rounded-2xl p-6"
              style={{ background: CARD, border: `1px solid ${BORDER}` }}
            >
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Vote className="size-3.5" style={{ color: ACCENT }} />
                2026 Local Government Elections
              </div>
              <h1 className="font-extrabold text-xl sm:text-2xl text-white mt-1">
                Ward {wardNumber} — {data.areas ?? "Candidates"}
              </h1>
              <p className="text-xs text-slate-500 mt-2">
                {data.candidates.length} candidate{data.candidates.length === 1 ? "" : "s"}{" "}
                standing, from the IEC's certified 16 September 2026 list. Listed alphabetically by
                party.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {data.candidates.map((c, i) => (
                <div
                  key={`${c.name}-${i}`}
                  className="flex items-center justify-between gap-4 rounded-2xl p-4"
                  style={{ background: CARD, border: `1px solid ${BORDER}` }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{c.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{c.party}</p>
                  </div>
                  {c.age != null && (
                    <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                      {c.age} years old
                    </span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
