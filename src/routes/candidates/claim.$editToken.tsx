import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Home, Moon, ShieldCheck, Sun } from "lucide-react";
import {
  getClaimByEditToken,
  updateShadowCouncillorClaim,
  type EditableShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";
import { useDirectoryTheme } from "@/components/councillor/useDirectoryTheme";

export const Route = createFileRoute("/candidates/claim/$editToken")({
  head: () => ({
    meta: [{ title: "Edit Your Shadow Councillor Profile — CivicRewards" }],
  }),
  component: EditClaimPage,
});

type ClaimState = EditableShadowCouncillorClaim | null | "loading";

function EditClaimPage() {
  const { editToken } = Route.useParams();
  const { theme, setTheme, isDark } = useDirectoryTheme();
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

  const labelClass = isDark ? "text-slate-400" : "text-ink/70";
  const inputClass = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
    : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand";

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-200 overflow-x-clip ${
        isDark ? "bg-[#0d1117] text-slate-100" : "bg-cream text-ink"
      }`}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark
            ? "border-slate-800 bg-[#161b22]/90"
            : "border-ink/10 bg-white/90 shadow-[0_8px_24px_-14px_rgba(42,50,56,0.22)]"
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/candidates"
              className={`inline-flex items-center gap-1.5 rounded-xl min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-bold transition active:scale-[0.98] shrink-0 ${
                isDark
                  ? "bg-slate-800 text-emerald-400 hover:bg-slate-700 border border-slate-700"
                  : "bg-mint text-brand-deep hover:bg-brand hover:text-white border border-brand/20"
              }`}
            >
              <ArrowLeft className="size-3.5" />
              Directory
            </Link>
            <Link to="/" className="flex items-center gap-2 min-w-0">
              <div
                className={`grid size-9 sm:size-8 place-items-center rounded-xl font-display text-base font-extrabold text-white shrink-0 ${
                  isDark ? "bg-emerald-500 text-slate-950" : "bg-brand"
                }`}
              >
                C
              </div>
              <p
                className={`hidden min-[420px]:block font-display text-sm sm:text-base font-extrabold truncate ${
                  isDark ? "text-white" : "text-brand-deep"
                }`}
              >
                CivicRewards
              </p>
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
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
                className={`inline-flex items-center justify-center gap-1 rounded-lg min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                  isDark ? "bg-slate-800 text-emerald-400 shadow-xs" : "text-ink/60 hover:text-ink"
                }`}
              >
                <Moon className="size-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            <Link
              to="/"
              className={`inline-flex items-center gap-1 rounded-xl min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-bold border transition active:scale-[0.98] ${
                isDark
                  ? "bg-slate-800/80 text-slate-300 hover:text-white border-slate-700"
                  : "bg-white text-ink/80 hover:text-brand-deep border-ink/15"
              }`}
            >
              <Home className="size-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 sm:px-6 py-10">
        {claim === "loading" && (
          <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-ink/60"}`}>
            Loading your profile…
          </p>
        )}

        {claim === null && (
          <div
            className={`rounded-2xl border p-8 text-center ${
              isDark ? "bg-[#161b22] border-slate-800" : "bg-white border-ink/10 shadow-sm"
            }`}
          >
            <p
              className={`font-display text-sm font-bold ${isDark ? "text-slate-200" : "text-ink"}`}
            >
              Edit link not found
            </p>
            <p className={`text-xs mt-1.5 ${isDark ? "text-slate-500" : "text-ink/65"}`}>
              This link may be wrong, or your claim doesn't exist.
            </p>
          </div>
        )}

        {claim && claim !== "loading" && (
          <div
            className={`rounded-2xl border p-6 ${
              isDark
                ? "bg-[#161b22] border-slate-800"
                : "bg-white border-ink/10 shadow-[0_12px_28px_-14px_rgba(42,50,56,0.22)]"
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${
                isDark ? "text-[#C6FF3D]" : "text-brand-deep"
              }`}
            >
              <ShieldCheck className="size-3.5" />
              Shadow Councillor Profile
            </div>
            <h1
              className={`font-display font-extrabold text-xl mt-1 ${
                isDark ? "text-white" : "text-ink"
              }`}
            >
              {claim.candidateName}
            </h1>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  WhatsApp number
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="082 123 4567"
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  Short pitch to voters
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="What will you do for this ward?"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  Photo URL
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-rose-500 mt-3">{error}</p>}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`w-full mt-5 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-sm font-bold transition active:scale-[0.98] disabled:opacity-60 cursor-pointer ${
                isDark
                  ? "bg-[#C6FF3D] text-[#0a0a0a] hover:brightness-95"
                  : "bg-brand text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)] hover:bg-brand-deep"
              }`}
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
