import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Mail,
  Phone,
  ShieldCheck,
  Vote,
  X,
} from "lucide-react";
import { getCandidatesForWard, type CandidateListItem } from "@/lib/electionCandidateDirectory";
import {
  getShadowClaimsForCandidates,
  submitShadowCouncillorClaim,
  submitShadowCouncillorReport,
  CLAIM_PRICE_ZAR,
  type ShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";
import { generatePaystackReference, openPaystackCheckout } from "@/lib/paystackClient";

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
  const [claims, setClaims] = useState<Record<number, ShadowCouncillorClaim>>({});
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

  const refreshClaims = () => {
    if (candidateIds.length === 0) return;
    getShadowClaimsForCandidates({ data: { candidateIds } })
      .then((rows) => {
        const map: Record<number, ShadowCouncillorClaim> = {};
        for (const row of rows) map[row.candidateId] = row;
        setClaims(map);
      })
      .catch(() => setClaims({}));
  };

  useEffect(refreshClaims, [candidateIds]);

  return (
    <div className="min-h-screen bg-[#0d1117] text-slate-100 font-sans overflow-x-hidden">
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
              {data.candidates.map((c) => (
                <CandidateRow
                  key={c.id}
                  candidate={c}
                  claim={claims[c.id] ?? null}
                  onClaim={() => setClaimingCandidate(c)}
                  onReport={() => setReportingCandidate(c)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {claimingCandidate && (
        <ClaimModal
          candidate={claimingCandidate}
          onClose={() => setClaimingCandidate(null)}
          onClaimed={refreshClaims}
        />
      )}

      {reportingCandidate && (
        <ReportModal candidate={reportingCandidate} onClose={() => setReportingCandidate(null)} />
      )}
    </div>
  );
}

function CandidateRow({
  candidate,
  claim,
  onClaim,
  onReport,
}: {
  candidate: CandidateListItem;
  claim: ShadowCouncillorClaim | null;
  onClaim: () => void;
  onReport: () => void;
}) {
  return (
    <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex items-center gap-3">
          {claim?.photoUrl ? (
            <img
              src={claim.photoUrl}
              alt={candidate.name}
              className="size-10 rounded-xl object-cover shrink-0"
              style={{ border: `1px solid ${BORDER}` }}
            />
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{candidate.name}</p>
            <p className="text-xs text-slate-400 mt-0.5">{candidate.party}</p>
          </div>
        </div>
        {candidate.age != null && (
          <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            {candidate.age} years old
          </span>
        )}
      </div>

      <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${BORDER}` }}>
        {claim ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide"
                style={{ color: ACCENT }}
              >
                <ShieldCheck className="size-3.5" />
                Shadow Councillor — claimed
              </div>
              <button
                onClick={onReport}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-rose-400 transition"
              >
                <AlertTriangle className="size-3" /> Not them?
              </button>
            </div>
            {claim.bio && <p className="text-xs text-slate-300 mt-1.5">{claim.bio}</p>}
            <div className="flex flex-wrap gap-2 mt-2">
              {claim.email && (
                <a
                  href={`mailto:${claim.email}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
                >
                  <Mail className="size-3.5" /> Email
                </a>
              )}
              {claim.whatsappNumber && (
                <a
                  href={`https://wa.me/${claim.whatsappNumber.replace(/[^\d]/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
                >
                  <Phone className="size-3.5" /> WhatsApp
                </a>
              )}
            </div>
          </div>
        ) : (
          <button
            onClick={onClaim}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-center whitespace-normal transition"
            style={{ background: ACCENT, color: "#0a0a0a" }}
          >
            Claim your Shadow Councillor profile — R{CLAIM_PRICE_ZAR}
          </button>
        )}
      </div>
    </div>
  );
}

function ClaimModal({
  candidate,
  onClose,
  onClaimed,
}: {
  candidate: CandidateListItem;
  onClose: () => void;
  onClaimed: () => void;
}) {
  const [email, setEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [attestationConfirmed, setAttestationConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editToken, setEditToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const editUrl = editToken ? `${window.location.origin}/candidates/claim/${editToken}` : "";

  const handlePay = () => {
    if (!email.trim()) {
      setError("Email is required for your payment receipt.");
      return;
    }
    if (!attestationConfirmed) {
      setError("You must confirm the statement above to claim this profile.");
      return;
    }
    setError(null);
    setSubmitting(true);

    openPaystackCheckout({
      email: email.trim(),
      amountZar: CLAIM_PRICE_ZAR,
      reference: generatePaystackReference(),
      metadata: {
        candidateId: candidate.id,
        candidateName: candidate.name,
        purpose: "shadow_councillor_claim",
      },
      onSuccess: (reference) => {
        submitShadowCouncillorClaim({
          data: {
            candidateId: candidate.id,
            paymentReference: reference,
            email: email.trim(),
            whatsappNumber: whatsappNumber.trim(),
            bio: bio.trim(),
            photoUrl: photoUrl.trim(),
            attestationConfirmed: true,
          },
        })
          .then((result) => {
            setEditToken(result.editToken);
            onClaimed();
          })
          .catch((err: unknown) => {
            setError(
              err instanceof Error ? err.message : "Could not finish claiming this profile.",
            );
          })
          .finally(() => setSubmitting(false));
      },
      onCancel: () => setSubmitting(false),
    }).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not open the payment window.");
      setSubmitting(false);
    });
  };

  if (editToken) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4">
        <div
          className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6 text-center"
          style={{ background: CARD, border: `1px solid ${BORDER}` }}
        >
          <ShieldCheck className="size-8 mx-auto mb-3" style={{ color: ACCENT }} />
          <h2 className="font-extrabold text-lg text-white">You're claimed!</h2>
          <p className="text-xs text-slate-400 mt-1.5">
            Your Shadow Councillor profile is live on this ward's page.
          </p>
          <p className="text-xs text-slate-500 mt-4">
            Save this link — it's the only way to edit your profile later. We can't recover it if
            you lose it.
          </p>
          <div
            className="mt-3 flex items-center gap-2 rounded-xl px-3.5 py-2.5"
            style={{ background: "#0d1117", border: `1px solid ${BORDER}` }}
          >
            <code className="flex-1 text-left text-[11px] text-slate-300 truncate">{editUrl}</code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(editUrl);
                setCopied(true);
              }}
              className="shrink-0 text-slate-400 hover:text-white transition"
            >
              {copied ? (
                <Check className="size-4" style={{ color: ACCENT }} />
              ) : (
                <Copy className="size-4" />
              )}
            </button>
          </div>
          <button
            onClick={onClose}
            className="w-full mt-5 rounded-xl px-5 py-2.5 text-sm font-bold transition"
            style={{ background: ACCENT, color: "#0a0a0a" }}
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4">
      <div
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{ background: CARD, border: `1px solid ${BORDER}` }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition"
        >
          <X className="size-5" />
        </button>

        <h2 className="font-extrabold text-lg text-white">Claim your Shadow Councillor profile</h2>
        <p className="text-xs text-slate-400 mt-1">
          {candidate.name} · {candidate.party}
        </p>
        <p className="text-xs text-slate-500 mt-3">
          R{CLAIM_PRICE_ZAR} once-off. Your profile goes live on your ward's candidate page right
          after payment. Only one person can claim a profile — first paid claim wins.
        </p>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              Email (for your receipt)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              WhatsApp number (optional, shown publicly)
            </label>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="082 123 4567"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              Short pitch to voters (optional)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What will you do for this ward?"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
              Photo URL (optional)
            </label>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>

          <label className="flex items-start gap-2.5 mt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={attestationConfirmed}
              onChange={(e) => setAttestationConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-emerald-400"
            />
            <span className="text-[11px] text-slate-400 leading-snug">
              I confirm I am {candidate.name}, or their authorized agent, standing in this ward's
              2026 election. I understand a false claim is fraud, will be removed on report, and
              won't be refunded.
            </span>
          </label>
        </div>

        {error && <p className="text-xs font-semibold text-rose-400 mt-3">{error}</p>}

        <button
          onClick={handlePay}
          disabled={submitting || !attestationConfirmed}
          className="w-full mt-5 rounded-xl px-5 py-2.5 text-sm font-bold transition disabled:opacity-40"
          style={{ background: ACCENT, color: "#0a0a0a" }}
        >
          {submitting ? "Processing…" : `Pay R${CLAIM_PRICE_ZAR} with card`}
        </button>
      </div>
    </div>
  );
}

function ReportModal({
  candidate,
  onClose,
}: {
  candidate: CandidateListItem;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError("Please describe why this profile looks wrong.");
      return;
    }
    setError(null);
    setSubmitting(true);
    submitShadowCouncillorReport({
      data: {
        candidateId: candidate.id,
        reason: reason.trim(),
        reporterEmail: reporterEmail.trim(),
      },
    })
      .then(() => setSent(true))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not send this report.");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4">
      <div
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{ background: CARD, border: `1px solid ${BORDER}` }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition"
        >
          <X className="size-5" />
        </button>

        {sent ? (
          <>
            <Check className="size-8 mx-auto mb-3" style={{ color: ACCENT }} />
            <h2 className="font-extrabold text-lg text-white text-center">Report sent</h2>
            <p className="text-xs text-slate-400 mt-1.5 text-center">
              Thanks — this will be reviewed.
            </p>
            <button
              onClick={onClose}
              className="w-full mt-5 rounded-xl px-5 py-2.5 text-sm font-bold transition"
              style={{ background: ACCENT, color: "#0a0a0a" }}
            >
              Close
            </button>
          </>
        ) : (
          <>
            <h2 className="font-extrabold text-lg text-white">Report this profile</h2>
            <p className="text-xs text-slate-400 mt-1">
              {candidate.name} · {candidate.party}
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  What's wrong with this profile?
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. I am the real candidate and didn't claim this"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Your email (optional, so we can follow up)
                </label>
                <input
                  type="email"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-rose-400 mt-3">{error}</p>}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full mt-5 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition disabled:opacity-60 bg-rose-600 hover:bg-rose-500"
            >
              {submitting ? "Sending…" : "Send report"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
