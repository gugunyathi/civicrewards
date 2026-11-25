import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import {
  getClaimByEditToken,
  updateShadowCouncillorClaim,
  type EditableShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";

export const Route = createFileRoute("/candidates/claim/$editToken")({
  head: () => ({
    meta: [{ title: "Edit Your Shadow Councillor Profile — CivicRewards" }],
  }),
  component: EditClaimPage,
});

const ACCENT = "#C6FF3D";
const CARD = "#161b22";
const BORDER = "rgba(255,255,255,0.08)";

type ClaimState = EditableShadowCouncillorClaim | null | "loading";

function EditClaimPage() {
  const { editToken } = Route.useParams();
  const [claim, setClaim] = useState<ClaimState>("loading");
  const [email, setEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getClaimByEditToken({ data: { editToken } })
      .then((row) => {
        setClaim(row);
        if (row) {
          setEmail(row.email ?? "");
          setWhatsappNumber(row.whatsappNumber ?? "");
          setBio(row.bio ?? "");
          setPhotoUrl(row.photoUrl ?? "");
        }
      })
      .catch(() => setClaim(null));
  }, [editToken]);

  const handleSave = () => {
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    setError(null);
    setSaving(true);
    setSaved(false);
    updateShadowCouncillorClaim({
      data: {
        editToken,
        email: email.trim(),
        whatsappNumber: whatsappNumber.trim(),
        bio: bio.trim(),
        photoUrl: photoUrl.trim(),
      },
    })
      .then(() => setSaved(true))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not save your changes.");
      })
      .finally(() => setSaving(false));
  };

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

      <main className="mx-auto max-w-md px-4 sm:px-6 py-10">
        {claim === "loading" && <p className="text-sm text-slate-400">Loading your profile…</p>}

        {claim === null && (
          <div
            className="rounded-2xl p-8 text-center"
            style={{ background: CARD, border: `1px solid ${BORDER}` }}
          >
            <p className="text-sm font-semibold text-slate-200">Edit link not found</p>
            <p className="text-xs text-slate-500 mt-1.5">
              This link may be wrong, or your claim doesn't exist.
            </p>
          </div>
        )}

        {claim && claim !== "loading" && (
          <div
            className="rounded-2xl p-6"
            style={{ background: CARD, border: `1px solid ${BORDER}` }}
          >
            <div
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide"
              style={{ color: ACCENT }}
            >
              <ShieldCheck className="size-3.5" />
              Shadow Councillor Profile
            </div>
            <h1 className="font-extrabold text-xl text-white mt-1">{claim.candidateName}</h1>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  WhatsApp number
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
                  Short pitch to voters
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
                  Photo URL
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-rose-400 mt-3">{error}</p>}

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold transition disabled:opacity-60"
              style={{ background: ACCENT, color: "#0a0a0a" }}
            >
              {saving ? (
                "Saving…"
              ) : saved ? (
                <>
                  <Check className="size-4" /> Saved
                </>
              ) : (
                "Save changes"
              )}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
