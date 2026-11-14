import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Compass,
  Download,
  FileText,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Home,
  Layers,
  MapPin,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  ThumbsUp,
  Ticket,
  Upload,
  User,
  Users,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { type WardReportCategory } from "@/lib/submitWardReport";
import {
  resolveWardForAddress,
  submitCivicReport,
  type ResolvedWard,
} from "@/lib/submitCivicReport";
import { createOtpSession, getOtpSessionStatus, verifyOtpCode } from "@/lib/reportOtp";
import { TOP_MUNICIPALITIES, WARDS_BY_MUNICIPALITY } from "@/lib/wardDirectory";
import {
  requestTelegramSignIn,
  requestWhatsAppSignIn,
  getSignInStatus,
  verifySignInCode,
  getResidentProfile,
  signOutResident,
  recordResidentActivity,
  getResidentActivity,
  redeemMagicLink,
  type ResidentProfile,
} from "@/lib/residentAuth";

// Only set once Thami creates the bot via @BotFather and adds this env var
// (see TELEGRAM_BOT_TOKEN/TELEGRAM_WEBHOOK_SECRET from the community-
// channels feature) — until then this whole step stays invisible and
// submission works exactly as it did before, gated on consent alone. The
// moment it's configured, Telegram verification becomes a real, required
// gate automatically. WhatsApp OTP is parked pending a separate decision
// on which production number to send from and confirming real per-message
// cost — not built here at all.
const TELEGRAM_BOT_USERNAME = import.meta.env["VITE_TELEGRAM_BOT_USERNAME"] as string | undefined;

type OtpStepState =
  | { kind: "idle" }
  | { kind: "waitingForStart"; sessionToken: string }
  | { kind: "codeEntry"; sessionToken: string }
  | { kind: "verified"; sessionToken: string };

function TelegramOtpStep({
  isDark,
  onVerifiedChange,
}: {
  isDark: boolean;
  onVerifiedChange: (verified: boolean) => void;
}) {
  const [state, setState] = useState<OtpStepState>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    onVerifiedChange(state.kind === "verified");
  }, [state.kind, onVerifiedChange]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startVerification = async () => {
    setError(null);
    setBusy(true);
    try {
      const { sessionToken } = await createOtpSession();
      setState({ kind: "waitingForStart", sessionToken });

      pollRef.current = setInterval(async () => {
        try {
          const status = await getOtpSessionStatus({ data: { sessionToken } });
          if (status.otpSent) {
            if (pollRef.current) clearInterval(pollRef.current);
            setState({ kind: "codeEntry", sessionToken });
          }
        } catch {
          // Transient poll failure — just try again next tick.
        }
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start verification");
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async () => {
    if (state.kind !== "codeEntry") return;
    setError(null);
    setBusy(true);
    try {
      await verifyOtpCode({ data: { sessionToken: state.sessionToken, code } });
      setState({ kind: "verified", sessionToken: state.sessionToken });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code");
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setState({ kind: "idle" });
    setCode("");
    setError(null);
  };

  const boxClass = `rounded-xl border px-3.5 py-3 text-xs ${
    isDark
      ? "border-zinc-800 bg-zinc-900/40 text-zinc-300"
      : "border-zinc-300 bg-zinc-50 text-zinc-700"
  }`;

  if (state.kind === "verified") {
    return (
      <div className={`${boxClass} flex items-center gap-2 text-emerald-400`}>
        <ShieldCheck className="size-4 shrink-0" />
        <span>Verified via Telegram — you can submit this report.</span>
      </div>
    );
  }

  return (
    <div className={boxClass}>
      <div className="flex items-center gap-2 font-semibold mb-1.5">
        <ShieldAlert className="size-4 shrink-0" />
        <span>Verify it's really you before submitting</span>
      </div>

      {state.kind === "idle" && (
        <>
          <p className="mb-2">
            We'll send a one-time code to your Telegram to confirm a real person is submitting this,
            not a bot.
          </p>
          <button
            type="button"
            onClick={startVerification}
            disabled={busy}
            className="rounded-lg bg-[#c4f224] px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
          >
            {busy ? "Starting…" : "Verify via Telegram"}
          </button>
        </>
      )}

      {state.kind === "waitingForStart" && (
        <>
          <p className="mb-2">
            Open Telegram and tap Start to receive your code, then come back here.
          </p>
          <a
            href={`https://t.me/${TELEGRAM_BOT_USERNAME}?start=${state.sessionToken}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-[#c4f224] px-3 py-1.5 text-xs font-bold text-black"
          >
            Open Telegram
          </a>
          <p className="mt-2 text-[11px] opacity-70">Waiting for your code to arrive…</p>
        </>
      )}

      {state.kind === "codeEntry" && (
        <>
          <p className="mb-2">Enter the 6-digit code Telegram sent you.</p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={`w-28 rounded-lg border px-2.5 py-1.5 text-sm font-mono tracking-widest ${
                isDark
                  ? "border-zinc-700 bg-zinc-900 text-zinc-100"
                  : "border-zinc-300 bg-white text-zinc-900"
              }`}
            />
            <button
              type="button"
              onClick={submitCode}
              disabled={busy || code.length !== 6}
              className="rounded-lg bg-[#c4f224] px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
            >
              {busy ? "Checking…" : "Verify"}
            </button>
          </div>
        </>
      )}

      {(state.kind === "waitingForStart" || state.kind === "codeEntry") && (
        <button type="button" onClick={startOver} className="mt-2 text-[11px] underline opacity-70">
          Start over
        </button>
      )}

      {error && <p className="mt-2 text-[11px] font-semibold text-red-400">{error}</p>}
    </div>
  );
}

type SignInState =
  | { kind: "choose" }
  | { kind: "whatsappPhone" }
  | { kind: "waitingForTelegramStart"; sessionToken: string }
  | { kind: "codeEntry"; sessionToken: string; channel: "whatsapp" | "telegram" };

// Self-contained WhatsApp/Telegram OTP sign-in — same two-channel pattern
// as the anonymous report-verification OTP above, but resolves to a real,
// persistent civicrewards_users row + session instead of a one-off flag.
function ResidentSignIn({
  isDark,
  onSignedIn,
}: {
  isDark: boolean;
  onSignedIn: (bearerToken: string) => void;
}) {
  const [state, setState] = useState<SignInState>({ kind: "choose" });
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startTelegram = async () => {
    setError(null);
    setBusy(true);
    try {
      const { sessionToken } = await requestTelegramSignIn();
      setState({ kind: "waitingForTelegramStart", sessionToken });
      pollRef.current = setInterval(async () => {
        try {
          const status = await getSignInStatus({ data: { sessionToken } });
          if (status.otpSent) {
            if (pollRef.current) clearInterval(pollRef.current);
            setState({ kind: "codeEntry", sessionToken, channel: "telegram" });
          }
        } catch {
          // Transient poll failure — try again next tick.
        }
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start Telegram sign-in");
    } finally {
      setBusy(false);
    }
  };

  const submitWhatsAppPhone = async () => {
    if (!phone.trim()) {
      setError("Enter your WhatsApp number");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { sessionToken } = await requestWhatsAppSignIn({ data: { phoneNumber: phone.trim() } });
      setState({ kind: "codeEntry", sessionToken, channel: "whatsapp" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send WhatsApp code");
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async () => {
    if (state.kind !== "codeEntry") return;
    setError(null);
    setBusy(true);
    try {
      const result = await verifySignInCode({ data: { sessionToken: state.sessionToken, code } });
      onSignedIn(result.bearerToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code");
    } finally {
      setBusy(false);
    }
  };

  const inputClass = `w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none ${
    isDark
      ? "bg-zinc-950 text-zinc-100 border border-zinc-700 placeholder:text-zinc-500"
      : "bg-zinc-50 text-zinc-900 border border-zinc-300 placeholder:text-zinc-400"
  }`;
  const buttonClass =
    "w-full rounded-xl bg-[#c4f224] px-4 py-2.5 text-sm font-extrabold text-black transition active:scale-95 disabled:opacity-50";

  return (
    <div
      className={`rounded-2xl border p-5 space-y-3 ${isDark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"}`}
    >
      <div>
        <h3 className="text-sm font-bold" style={{ color: isDark ? "#f5f5f5" : "#18181b" }}>
          Sign in to CivicRewards
        </h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          Real points, saved to your account — sign in with WhatsApp or Telegram.
        </p>
      </div>

      {state.kind === "choose" && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setState({ kind: "whatsappPhone" })}
            className="w-full rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-extrabold text-black transition active:scale-95"
          >
            Continue with WhatsApp
          </button>
          <button onClick={startTelegram} disabled={busy} className={buttonClass}>
            {busy ? "Starting…" : "Continue with Telegram"}
          </button>
        </div>
      )}

      {state.kind === "whatsappPhone" && (
        <div className="flex flex-col gap-2">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 082 123 4567"
            className={inputClass}
          />
          <button onClick={submitWhatsAppPhone} disabled={busy} className={buttonClass}>
            {busy ? "Sending…" : "Send WhatsApp code"}
          </button>
          <button
            onClick={() => setState({ kind: "choose" })}
            className="text-[11px] underline opacity-70 self-start"
          >
            Back
          </button>
        </div>
      )}

      {state.kind === "waitingForTelegramStart" && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-zinc-500">
            Open Telegram and message our bot to get your code:
          </p>
          <a
            href={
              TELEGRAM_BOT_USERNAME
                ? `https://t.me/${TELEGRAM_BOT_USERNAME}?start=signin_${state.sessionToken}`
                : "#"
            }
            target="_blank"
            rel="noreferrer"
            className={buttonClass + " text-center inline-block no-underline"}
          >
            Open Telegram
          </a>
          <p className="text-[11px] text-zinc-500">Waiting for your code…</p>
        </div>
      )}

      {state.kind === "codeEntry" && (
        <div className="flex flex-col gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit code"
            className={inputClass}
          />
          <button onClick={submitCode} disabled={busy || code.length !== 6} className={buttonClass}>
            {busy ? "Verifying…" : "Verify & Sign In"}
          </button>
        </div>
      )}

      {error && <p className="text-[11px] font-semibold text-red-400">{error}</p>}
    </div>
  );
}

const ACTIVITY_LABEL: Record<string, string> = {
  sign_in: "Signed in",
  advert_claim: "Claimed an offer",
  reward_redeemed: "Redeemed a reward",
};

// Real activity, not a fabricated "Reports Logged / Repairs Fixed / Ward
// Rank" stat block — those numbers had nothing backing them. This shows
// exactly what's in civicrewards_activity_log for this resident, nothing
// more, nothing invented.
function ResidentActivityFeed({ isDark, bearerToken }: { isDark: boolean; bearerToken: string }) {
  const [activity, setActivity] = useState<Array<{
    id: string;
    activityType: string;
    pointsDelta: number;
    createdAt: string;
  }> | null>(null);

  useEffect(() => {
    getResidentActivity({ data: { bearerToken } })
      .then(setActivity)
      .catch(() => setActivity([]));
  }, [bearerToken]);

  return (
    <div>
      <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">
        Recent Activity
      </h3>
      {activity === null && <p className="text-xs text-zinc-500">Loading…</p>}
      {activity?.length === 0 && (
        <p className="text-xs text-zinc-500">
          No activity yet — claim an offer or redeem a reward to see it here.
        </p>
      )}
      <div className="space-y-2">
        {activity?.map((a) => (
          <div
            key={a.id}
            className={`rounded-xl border p-3 flex items-center justify-between ${
              isDark ? "border-zinc-800 bg-zinc-900/60" : "border-zinc-200 bg-white"
            }`}
          >
            <div>
              <p className="text-xs font-bold text-zinc-200">
                {ACTIVITY_LABEL[a.activityType] ?? a.activityType}
              </p>
              <p className="text-[10px] text-zinc-500 mt-0.5">
                {new Date(a.createdAt).toLocaleString()}
              </p>
            </div>
            <span
              className={`text-sm font-extrabold ${a.pointsDelta >= 0 ? "text-lime-400" : "text-zinc-400"}`}
            >
              {a.pointsDelta >= 0 ? "+" : ""}
              {a.pointsDelta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const Route = createFileRoute("/ReportApp")({
  head: () => ({
    meta: [
      {
        title: "Report a Problem — CivicRewards Resident Reporting App (Ward 115)",
      },
      {
        name: "description",
        content:
          "Report public service outages, water leaks, potholes, and power failures in your ward and earn CivicCredits for verified reports.",
      },
    ],
  }),
  component: ReportAppPage,
});

const DEPARTMENTS: Array<{
  id: string;
  name: string;
  icon: string;
  example: string;
  category: WardReportCategory;
}> = [
  {
    id: "water",
    name: "Water & Sanitation",
    icon: "💧",
    example: "JWAPP-40128554",
    category: "water",
  },
  {
    id: "electricity",
    name: "Electricity & Power Outages",
    icon: "⚡",
    example: "CPWEB5012172",
    category: "electricity",
  },
  {
    id: "roads",
    name: "Roads & Stormwater / Potholes",
    icon: "🛣️",
    example: "JRA-778219",
    category: "roads",
  },
  {
    id: "streetlights",
    name: "Streetlights & Traffic Signals",
    icon: "💡",
    example: "CP-SL99321",
    category: "other",
  },
  {
    id: "waste",
    name: "Waste Management & Illegal Dumping",
    icon: "🗑️",
    example: "PIKIT-10294",
    category: "refuse",
  },
  {
    id: "parks",
    name: "Parks, Fallen Trees & Verges",
    icon: "🌳",
    example: "CPARK-4491",
    category: "other",
  },
  {
    id: "safety",
    name: "Metro Police & Public Safety Hazard",
    icon: "🛡️",
    example: "JMPD-88210",
    category: "safety",
  },
  {
    id: "health",
    name: "Environmental Health & Pollution",
    icon: "🏥",
    example: "EHD-33019",
    category: "other",
  },
];

// The real intake only accepts reports for Ward 115 (City of Johannesburg)
// today — the endpoint hardcodes wardNumber: '115' regardless of what's
// sent, since the councillor-notification/reply-to-resolve pipeline behind
// it only exists for Mark Van Der Merwe's live service. Every other real
// ward from the directory (WARDS_BY_MUNICIPALITY, 599 wards across 9 top
// municipalities) is shown so location detection/selection is meaningful
// everywhere, but flagged "coming soon" for submission — offering a real
// ward without real backend routing would silently misfile the report.
const LIVE_MUNICIPALITY_ID = "coj";
const LIVE_WARD_NUMBER = "115";

interface WardOption {
  wardNumber: string;
  municipalityId: string;
  municipalityName: string;
  regionName: string;
  isLive: boolean;
}

const ALL_WARDS: WardOption[] = TOP_MUNICIPALITIES.flatMap((m) =>
  (WARDS_BY_MUNICIPALITY[m.id] ?? []).map((w) => ({
    wardNumber: w.wardNumber,
    municipalityId: m.id,
    municipalityName: m.abbreviation,
    regionName: w.regionName,
    isLive: m.id === LIVE_MUNICIPALITY_ID && w.wardNumber === LIVE_WARD_NUMBER,
  })),
);

function wardLabel(w: WardOption): string {
  return `Ward ${w.wardNumber} (${w.regionName}) — ${w.municipalityName}`;
}

const DEFAULT_WARD = ALL_WARDS.find((w) => w.isLive) ?? ALL_WARDS[0]!;

interface AdvertSlide {
  id: string;
  scope: "global" | "hyperlocal";
  wardNumber?: string;
  municipalityId?: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href?: string; // internal link — used for every global ad
  onClaimId?: string; // hyperlocal merchant-credit claim, keyed into claimedSpecials/credits state
}

// Same content everywhere, every ward — real CivicRewards self-promotion,
// not third-party deals, so there's nothing to fabricate here.
const GLOBAL_ADVERTS: AdvertSlide[] = [
  {
    id: "global-directory",
    scope: "global",
    title: "Find your councillor",
    subtitle: "599 real wards across 9 metros — search the nationwide directory",
    ctaLabel: "Open Directory",
    href: "/councillor",
  },
  {
    id: "global-claim-profile",
    scope: "global",
    title: "Are you a ward councillor?",
    subtitle: "Claim your profile and connect your community channels",
    ctaLabel: "Claim Profile",
    href: "/councillor",
  },
  {
    id: "global-partner",
    scope: "global",
    title: "Partner with CivicRewards",
    subtitle: "Sponsor real civic engagement in your ward",
    ctaLabel: "Become a Partner",
    href: "/",
  },
];

// Hyperlocal: no real signed local-merchant partnerships exist outside this
// one pre-existing demo entry (kept as-is, not newly invented here) — see
// the Ward115 CivicRewards banner precedent (21 Sep 2026): no fake
// advertiser ever ships alongside a real one. Add real entries per ward
// only once a real merchant actually signs on; until then every other
// ward correctly shows global ads only.
const HYPERLOCAL_ADVERTS: AdvertSlide[] = [
  {
    id: "hyperlocal-115-tuesdays",
    scope: "hyperlocal",
    wardNumber: "115",
    municipalityId: "coj",
    title: "15% off on Tuesdays",
    subtitle: "120 credits · Fourways Mall Cafe",
    ctaLabel: "Claim offer",
    onClaimId: "tuesdays",
  },
];

// Best-effort browser geolocation -> free OpenStreetMap Nominatim reverse
// geocode (no API key, no cost — deliberately not Mapbox, since
// VITE_MAPBOX_TOKEN isn't configured on this deployment) -> match the
// returned suburb/city text against each ward's stored regionName. This is
// a text-match approximation, not real ward-boundary geometry (no ward
// boundary polygons exist in this app), so it's a starting guess for the
// dropdown, never silently trusted — the user can always override it.
async function detectWardFromLocation(): Promise<{
  ward: WardOption | null;
  suburb: string;
} | null> {
  if (!("geolocation" in navigator)) return null;

  const position = await new Promise<GeolocationPosition | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos),
      () => resolve(null),
      { timeout: 8000, maximumAge: 5 * 60 * 1000 },
    );
  });
  if (!position) return null;

  try {
    const { latitude, longitude } = position.coords;
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      address?: Record<string, string>;
    };
    const addr = json.address ?? {};
    const candidates = [
      addr["suburb"],
      addr["neighbourhood"],
      addr["quarter"],
      addr["city_district"],
      addr["town"],
      addr["city"],
    ].filter((v): v is string => !!v);

    for (const candidate of candidates) {
      const needle = candidate.toLowerCase();
      const match = ALL_WARDS.find((w) => w.regionName.toLowerCase().includes(needle));
      if (match) return { ward: match, suburb: candidate };
    }
    // No ward text-matched (regionName has nothing recognisable, or the
    // suburb genuinely isn't covered yet) — still surface the detected
    // suburb name so the free-text suburb field can be pre-filled, but
    // never force-select a ward the user isn't actually shown to be near.
    if (candidates[0]) return { ward: null, suburb: candidates[0] };
    return null;
  } catch {
    return null;
  }
}

export default function ReportAppPage() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  // PWA install prompt — Chrome/Android fire beforeinstallprompt instead of
  // showing their own UI once an app is installable (manifest + registered
  // service worker, see __root.tsx); capturing it lets this page show its
  // own "Install App" button instead of relying on the browser's address-bar
  // icon, which residents on an unfamiliar phone may never notice. Safari/iOS
  // never fires this event (no native install-prompt API) — installButton
  // just never appears there, matching standard PWA behaviour everywhere.
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  const [activeTab, setActiveTab] = useState<
    "report" | "resolved" | "rewards" | "specials" | "profile"
  >("report");
  const [selectedWard, setSelectedWard] = useState<WardOption>(DEFAULT_WARD);
  const [showWardSelect, setShowWardSelect] = useState(false);
  const [wardSearch, setWardSearch] = useState("");
  const [locationStatus, setLocationStatus] = useState<
    "idle" | "detecting" | "detected" | "unavailable"
  >("idle");
  const [locationAutoDetected, setLocationAutoDetected] = useState(false);
  const [adIndex, setAdIndex] = useState(0);

  // Resident sign-in (WhatsApp or Telegram OTP) — replaces the old
  // client-only mock credits balance with a real, persisted one.
  const [residentToken, setResidentToken] = useState<string | null>(null);
  const [residentProfile, setResidentProfile] = useState<ResidentProfile | null>(null);

  // Form State
  const [department, setDepartment] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [reporterPhone, setReporterPhone] = useState("");
  const [reporterSuburb, setReporterSuburb] = useState("");
  const [refNumber, setRefNumber] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);
  const [locationText, setLocationText] = useState("");
  const [description, setDescription] = useState("");
  const [hasPhoto, setHasPhoto] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpStepKey, setOtpStepKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // CivicRewards pilot (Nov 2026, Ward 115 only): resolving the real DA
  // ward/councillor from the typed address before final submission, instead
  // of trusting the static selectedWard.isLive badge. 'form' -> 'confirm' ->
  // actual submit, via submitCivicReport (the legacy submitWardReport path
  // is kept in the file for reference but no longer called).
  const [civicPhase, setCivicPhase] = useState<"form" | "confirm">("form");
  const [civicWard, setCivicWard] = useState<ResolvedWard | null>(null);
  const [civicResolving, setCivicResolving] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<{
    reference: string | null;
    escalated: boolean;
    noReferenceExpected: boolean;
  } | null>(null);

  // User Balances & Stats
  // Real balance once signed in (synced from residentProfile.pointsBalance
  // below); 0 for a signed-out guest — no mock starting balance anymore.
  const [credits, setCredits] = useState(0);
  const [claimedSpecials, setClaimedSpecials] = useState<string[]>([]);

  // Simulated Resolved list
  const [resolvedIssues] = useState([
    {
      id: "RES-9041",
      title: "Burst water main replaced on Leslie Ave & William Nicol",
      dept: "Water & Sanitation",
      reportedAgo: "Resolved 3 hours ago",
      turnaround: "Resolved in 4.5 hrs",
      reporter: "Nomsa M. (Ward 115)",
      creditsAwarded: 120,
      status: "Verified by 8 residents",
      photo:
        "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=600&auto=format&fit=crop&q=60",
    },
    {
      id: "RES-8820",
      title: "Traffic lights repaired at Witkoppen & Cedar Rd intersection",
      dept: "Traffic Signals",
      reportedAgo: "Resolved yesterday",
      turnaround: "Resolved in 6 hrs",
      reporter: "David K. (Ward 115)",
      creditsAwarded: 150,
      status: "Verified by City Power",
      photo:
        "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600&auto=format&fit=crop&q=60",
    },
    {
      id: "RES-8711",
      title: "Deep pothole cluster patched on Campbell Road",
      dept: "Roads & Stormwater",
      reportedAgo: "Resolved 2 days ago",
      turnaround: "Resolved in 24 hrs",
      reporter: "Sipho Z. (Ward 115)",
      creditsAwarded: 120,
      status: "Verified with before/after photos",
      photo:
        "https://images.unsplash.com/photo-1584463699042-3e2b2605e55b?w=600&auto=format&fit=crop&q=60",
    },
  ]);

  // Runs once on mount, only on the report tab where it matters. Never
  // blocks the form — a denied/unavailable/failed lookup just leaves the
  // manual ward dropdown and suburb field exactly as they were.
  useEffect(() => {
    let cancelled = false;
    setLocationStatus("detecting");
    detectWardFromLocation()
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          setLocationStatus("unavailable");
          return;
        }
        if (result.ward) {
          setSelectedWard(result.ward);
          setLocationAutoDetected(true);
        }
        if (result.suburb && !reporterSuburb) {
          setReporterSuburb(result.suburb);
        }
        setLocationStatus("detected");
      })
      .catch(() => {
        if (!cancelled) setLocationStatus("unavailable");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore a saved sign-in session on load. An expired/invalid token is
  // cleared rather than left around to fail silently on every later call.
  useEffect(() => {
    const saved = localStorage.getItem("civicrewards_resident_token");
    if (!saved) return;
    getResidentProfile({ data: { bearerToken: saved } })
      .then((profile) => {
        setResidentToken(saved);
        setResidentProfile(profile);
        setCredits(profile.pointsBalance);
      })
      .catch(() => {
        localStorage.removeItem("civicrewards_resident_token");
      });
  }, []);

  const handleSignedIn = (bearerToken: string) => {
    localStorage.setItem("civicrewards_resident_token", bearerToken);
    setResidentToken(bearerToken);
    getResidentProfile({ data: { bearerToken } })
      .then((profile) => {
        setResidentProfile(profile);
        setCredits(profile.pointsBalance);
      })
      .catch(() => {});
  };

  // Seamless sign-in from Moja's WhatsApp "CivicRewards" menu tap — see
  // src/lib/mojaMagicLinkHandler.ts for how the link is minted server-to-
  // server. Strips the token from the URL immediately after attempting
  // redemption (success or failure) so refreshing or re-sharing the same
  // URL never re-submits an already-used/dead code.
  useEffect(() => {
    const url = new URL(window.location.href);
    const magicToken = url.searchParams.get("magicToken");
    if (!magicToken) return;

    url.searchParams.delete("magicToken");
    window.history.replaceState({}, "", url.toString());

    redeemMagicLink({ data: { magicToken } })
      .then((result) => {
        handleSignedIn(result.bearerToken);
        setActiveTab("profile");
      })
      .catch((err) => {
        alert(err instanceof Error ? err.message : "Could not sign you in from that link");
        setActiveTab("profile");
      });
  }, []);

  const handleSignOut = async () => {
    if (residentToken) {
      try {
        await signOutResident({ data: { bearerToken: residentToken } });
      } catch {
        // Session is being abandoned client-side either way.
      }
    }
    localStorage.removeItem("civicrewards_resident_token");
    setResidentToken(null);
    setResidentProfile(null);
  };

  // Global ads show for every ward; hyperlocal ads only show for the ward
  // they're actually tied to. Combined list drives the carousel below.
  const activeAdverts: AdvertSlide[] = [
    ...GLOBAL_ADVERTS,
    ...HYPERLOCAL_ADVERTS.filter(
      (a) =>
        a.wardNumber === selectedWard.wardNumber &&
        a.municipalityId === selectedWard.municipalityId,
    ),
  ];

  // Reset to the first slide whenever the ward changes (a different ward
  // may have fewer/more hyperlocal slides, so the old index could point
  // past the end of the new list).
  useEffect(() => {
    setAdIndex(0);
  }, [selectedWard.wardNumber, selectedWard.municipalityId]);

  // Auto-advance every 6s, looping back to the start. Paused implicitly by
  // nothing — it's a passive banner, not something that needs to respect
  // user interaction to keep running.
  useEffect(() => {
    if (activeAdverts.length <= 1) return;
    const interval = setInterval(() => {
      setAdIndex((i) => (i + 1) % activeAdverts.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [activeAdverts.length]);

  const currentAd = activeAdverts[adIndex % activeAdverts.length] ?? activeAdverts[0]!;

  // Phase 1: validate, then resolve the real ward/councillor from the typed
  // address before showing anything as final. Phase 2 (handleConfirmSubmit
  // below) is the actual submission, only reachable once civicWard is set.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (isEmergency) {
      setSubmitError(
        "Emergency reports need a photo, and photo upload isn't connected yet — for an emergency right now, please contact your ward channel directly.",
      );
      return;
    }
    const dept = DEPARTMENTS.find((d) => d.name === department);
    if (!dept) {
      alert("Please select a municipal department.");
      return;
    }
    if (
      !reporterName.trim() ||
      !reporterPhone.trim() ||
      !reporterSuburb.trim() ||
      !locationText.trim() ||
      !description.trim() ||
      !refNumber.trim()
    ) {
      alert(
        "Please fill in your name, phone, suburb, address, description, and municipal reference number.",
      );
      return;
    }
    if (!/test/i.test(description)) {
      alert('Pilot stage: please include the word "TEST" in the description.');
      return;
    }
    if (!consentGiven) {
      alert("Please confirm you agree to share your details before submitting.");
      return;
    }
    if (TELEGRAM_BOT_USERNAME && !otpVerified) {
      alert("Please verify via Telegram before submitting.");
      return;
    }

    setCivicResolving(true);
    try {
      const result = await resolveWardForAddress({ data: { address: locationText.trim() } });
      if ("error" in result) {
        setSubmitError(
          result.error === "pilot_limited_to_ward_115"
            ? "This pilot currently only covers Ward 115 (Fourways area) — we'll widen coverage once the DA data partnership is confirmed."
            : result.error === "address_not_found"
              ? "Sorry, we couldn't place that address — please include street number, street name and suburb."
              : result.error === "civic_backend_not_configured"
                ? "The pilot backend isn't configured yet — this report was not sent anywhere."
                : `Could not verify your ward (${result.error}).`,
        );
        return;
      }
      setCivicWard(result.ward);
      setCivicPhase("confirm");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not verify your ward — please try again",
      );
    } finally {
      setCivicResolving(false);
    }
  };

  // Phase 2 — the resident has seen the resolved ward/councillor and
  // confirmed. Actually submits via the real civic pipeline.
  const handleConfirmSubmit = async () => {
    const dept = DEPARTMENTS.find((d) => d.name === department);
    if (!dept) return;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const result = await submitCivicReport({
        data: {
          name: reporterName.trim(),
          phone: reporterPhone.trim(),
          address: locationText.trim(),
          category: dept.category,
          description: description.trim(),
          municipalReference: refNumber.trim(),
        },
      });
      setSubmittedReport({
        reference: refNumber.trim(),
        escalated: result.deliveryStatus === "queued",
        noReferenceExpected: false,
      });
      // reset form
      setDepartment("");
      setReporterName("");
      setReporterPhone("");
      setReporterSuburb("");
      setRefNumber("");
      setLocationText("");
      setDescription("");
      setHasPhoto(false);
      setConsentGiven(false);
      setOtpVerified(false);
      setOtpStepKey((k) => k + 1);
      setCivicPhase("form");
      setCivicWard(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Report submission failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDark = theme === "dark";

  return (
    <div
      className={`min-h-screen transition-colors duration-200 font-sans ${
        isDark ? "bg-[#0c0e12] text-zinc-100" : "bg-[#f4f6f8] text-zinc-900"
      }`}
    >
      {/* Top Prototype Context Bar */}
      <header
        className={`border-b px-4 py-2.5 text-xs ${
          isDark
            ? "border-zinc-800/80 bg-zinc-950/80 text-zinc-400"
            : "border-zinc-200 bg-white/90 text-zinc-600"
        }`}
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                isDark
                  ? "bg-lime-400 text-black hover:bg-lime-300"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Website Home</span>
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                isDark ? "bg-zinc-800 text-lime-400" : "bg-zinc-100 text-emerald-700"
              }`}
            >
              Resident Portal (Ward 115)
            </span>
            <Link to="/councillor" className="text-zinc-400 hover:text-white transition text-xs">
              Councillor Desk ↗
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container Mobile App Frame */}
      <main className="mx-auto max-w-xl px-4 py-6 sm:py-8">
        {/* App Top Bar */}
        <div className="flex items-center justify-between pb-3">
          <div>
            {/* Ward Selector */}
            <div className="relative inline-block">
              <button
                onClick={() => setShowWardSelect(!showWardSelect)}
                className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition ${
                  isDark ? "text-zinc-400 hover:text-zinc-200" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <span>
                  WARD {selectedWard.wardNumber} · {selectedWard.municipalityName}
                </span>
                <ChevronDown className="size-3.5" />
              </button>
              {locationStatus === "detecting" && (
                <p className="mt-0.5 text-[10px] text-zinc-500">Detecting your location…</p>
              )}
              {locationAutoDetected && locationStatus === "detected" && (
                <p className="mt-0.5 text-[10px] text-lime-500">
                  📍 Auto-detected from your location
                </p>
              )}

              {showWardSelect && (
                <div
                  className={`absolute left-0 top-6 z-30 w-80 rounded-xl border p-2 shadow-2xl ${
                    isDark
                      ? "border-zinc-800 bg-zinc-900 text-zinc-200"
                      : "border-zinc-200 bg-white text-zinc-800"
                  }`}
                >
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Switch Municipal Ward ({ALL_WARDS.length} available nationwide)
                  </p>
                  <input
                    autoFocus
                    value={wardSearch}
                    onChange={(e) => setWardSearch(e.target.value)}
                    placeholder="Search ward number, suburb, or metro…"
                    className={`mb-1.5 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${
                      isDark
                        ? "border-zinc-700 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
                        : "border-zinc-300 bg-zinc-50 text-zinc-900 placeholder:text-zinc-400"
                    }`}
                  />
                  <div className="max-h-72 overflow-y-auto">
                    {(() => {
                      const q = wardSearch.trim().toLowerCase();
                      const filtered = q
                        ? ALL_WARDS.filter(
                            (w) =>
                              w.wardNumber.includes(q) ||
                              w.regionName.toLowerCase().includes(q) ||
                              w.municipalityName.toLowerCase().includes(q),
                          )
                        : ALL_WARDS;
                      const live = filtered.filter((w) => w.isLive);
                      const rest = filtered.filter((w) => !w.isLive).slice(0, 40);
                      return (
                        <>
                          {live.map((w) => (
                            <button
                              key={`${w.municipalityId}-${w.wardNumber}`}
                              onClick={() => {
                                setSelectedWard(w);
                                setLocationAutoDetected(false);
                                setShowWardSelect(false);
                              }}
                              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                                selectedWard.wardNumber === w.wardNumber &&
                                selectedWard.municipalityId === w.municipalityId
                                  ? isDark
                                    ? "bg-lime-400/20 text-lime-400 font-bold"
                                    : "bg-emerald-50 text-emerald-800 font-bold"
                                  : isDark
                                    ? "hover:bg-zinc-800"
                                    : "hover:bg-zinc-100"
                              }`}
                            >
                              {wardLabel(w)}
                            </button>
                          ))}
                          {rest.length > 0 && (
                            <p className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                              Coming soon (not yet connected)
                            </p>
                          )}
                          {rest.map((w) => (
                            <button
                              key={`${w.municipalityId}-${w.wardNumber}`}
                              onClick={() => {
                                setSelectedWard(w);
                                setLocationAutoDetected(false);
                                setShowWardSelect(false);
                              }}
                              title="You can select this ward, but real-time report submission only reaches a councillor for Ward 115 right now"
                              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                                selectedWard.wardNumber === w.wardNumber &&
                                selectedWard.municipalityId === w.municipalityId
                                  ? isDark
                                    ? "bg-zinc-800 text-zinc-100 font-bold"
                                    : "bg-zinc-200 text-zinc-900 font-bold"
                                  : "text-zinc-500 hover:bg-zinc-800/40"
                              }`}
                            >
                              {wardLabel(w)}
                            </button>
                          ))}
                          {filtered.length === 0 && (
                            <p className="px-2 py-3 text-center text-xs text-zinc-500">
                              No wards match "{wardSearch}"
                            </p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mt-0.5">
              <Link
                to="/"
                title="Back to CivicRewards Home"
                className={`p-1.5 rounded-lg border transition ${
                  isDark
                    ? "border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800"
                    : "border-zinc-300 bg-white text-zinc-700 hover:text-black hover:bg-zinc-100"
                }`}
              >
                <ArrowLeft className="size-4" />
              </Link>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Report a Problem
              </h1>
            </div>
          </div>

          {installPrompt && (
            <button
              onClick={async () => {
                // @ts-expect-error -- BeforeInstallPromptEvent isn't in lib.dom.d.ts
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
              className="flex items-center gap-1.5 rounded-full border border-lime-500/50 bg-lime-500/10 px-3.5 py-1.5 text-xs font-semibold text-lime-400 hover:bg-lime-500/20 transition mr-2"
            >
              <Download className="size-3.5" />
              <span>Install App</span>
            </button>
          )}

          {/* Light / Dark Mode Switcher matching screenshot */}
          <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
              isDark
                ? "border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:bg-zinc-800 hover:border-zinc-600"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            {isDark ? (
              <>
                <Sun className="size-3.5 text-amber-400" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="size-3.5 text-indigo-500" />
                <span>Dark mode</span>
              </>
            )}
          </button>
        </div>

        {/* Navigation Tabs Bar matching screenshot */}
        <nav
          className={`flex items-center border-b text-sm font-semibold mt-2 ${
            isDark ? "border-zinc-800/80" : "border-zinc-200"
          }`}
        >
          {(
            [
              { id: "report", label: "Report" },
              { id: "resolved", label: "Resolved" },
              { id: "rewards", label: `Rewards (${credits})` },
              { id: "specials", label: "Specials" },
              { id: "profile", label: "Profile" },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-3 pt-2.5 px-3 sm:px-4 text-xs sm:text-sm font-bold transition ${
                  isActive
                    ? isDark
                      ? "text-lime-400 font-extrabold"
                      : "text-emerald-700 font-extrabold"
                    : isDark
                      ? "text-zinc-400 hover:text-zinc-200"
                      : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 rounded-t-full ${
                      isDark ? "bg-[#c4f224]" : "bg-emerald-600"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Tab 1: REPORT (Screenshot Form) */}
        {activeTab === "report" && (
          <div className="mt-5 space-y-4">
            {/* Advert carousel — global (every ward) + hyperlocal (this ward only), looping */}
            <div>
              <div className="flex items-center justify-between">
                <p
                  className={`text-[10px] font-extrabold uppercase tracking-widest ${
                    isDark ? "text-zinc-400" : "text-zinc-500"
                  }`}
                >
                  {currentAd.scope === "hyperlocal" ? "SPONSORED BY" : "CIVICREWARDS"}
                </p>
                {activeAdverts.length > 1 && (
                  <div className="flex items-center gap-1">
                    {activeAdverts.map((ad, i) => (
                      <button
                        key={ad.id}
                        onClick={() => setAdIndex(i)}
                        aria-label={`Show ad ${i + 1} of ${activeAdverts.length}`}
                        className={`h-1.5 rounded-full transition-all ${
                          i === adIndex % activeAdverts.length
                            ? "w-4 bg-lime-400"
                            : `w-1.5 ${isDark ? "bg-zinc-700" : "bg-zinc-300"}`
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div
                key={currentAd.id}
                className={`mt-1.5 flex items-center justify-between rounded-2xl border p-4 sm:p-5 shadow-sm transition ${
                  isDark ? "border-zinc-800/90 bg-zinc-900/60" : "border-zinc-200 bg-white"
                }`}
              >
                <div>
                  <h3 className="text-base sm:text-lg font-bold tracking-tight">
                    {currentAd.title}
                  </h3>
                  <p
                    className={`mt-0.5 text-xs font-semibold ${
                      isDark ? "text-zinc-400" : "text-zinc-500"
                    }`}
                  >
                    {currentAd.subtitle}
                  </p>
                </div>
                {currentAd.onClaimId ? (
                  <button
                    onClick={async () => {
                      const claimId = currentAd.onClaimId!;
                      if (!residentToken) {
                        alert(
                          "Sign in with WhatsApp or Telegram on the Profile tab to claim real rewards.",
                        );
                        return;
                      }
                      if (claimedSpecials.includes(claimId)) {
                        alert("You have already claimed this coupon! Check Rewards tab.");
                        return;
                      }
                      if (credits < 120) {
                        alert(
                          "You need 120 CivicCredits. Report an outage below to earn +120 points!",
                        );
                        return;
                      }
                      try {
                        const { pointsBalance } = await recordResidentActivity({
                          data: {
                            bearerToken: residentToken,
                            activityType: "advert_claim",
                            pointsDelta: -120,
                            metadata: { claimId },
                          },
                        });
                        setCredits(pointsBalance);
                        setClaimedSpecials((prev) => [...prev, claimId]);
                        alert(
                          "🎉 Offer Claimed! 15% discount code CR-TUES-15 saved to your Rewards.",
                        );
                      } catch (err) {
                        alert(err instanceof Error ? err.message : "Could not claim this offer");
                      }
                    }}
                    className={`rounded-full px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-extrabold transition active:scale-95 shadow-sm ${
                      claimedSpecials.includes(currentAd.onClaimId)
                        ? "bg-zinc-700 text-zinc-300"
                        : "bg-[#c4f224] text-black hover:bg-lime-400"
                    }`}
                  >
                    {claimedSpecials.includes(currentAd.onClaimId)
                      ? "Claimed ✓"
                      : currentAd.ctaLabel}
                  </button>
                ) : (
                  <Link
                    to={currentAd.href ?? "/"}
                    className="rounded-full bg-[#c4f224] px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-extrabold text-black transition active:scale-95 shadow-sm hover:bg-lime-400 whitespace-nowrap"
                  >
                    {currentAd.ctaLabel}
                  </Link>
                )}
              </div>
            </div>

            {/* Emergency Alert Box matching screenshot */}
            <div
              onClick={() => setIsEmergency(!isEmergency)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                isEmergency
                  ? "border-red-500 bg-red-950/40 text-red-200 shadow-md ring-1 ring-red-500"
                  : isDark
                    ? "border-red-900/50 bg-[#1e1012] text-red-400 hover:border-red-800/80"
                    : "border-red-200 bg-red-50 text-red-700 hover:border-red-300"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="text-lg">🚨</span>
                <div>
                  <p className="text-xs sm:text-sm font-bold leading-snug">
                    Report an emergency (fallen tree, immediate danger) — no reference number
                    required
                  </p>
                  {isEmergency && (
                    <p className="mt-1 text-[11px] text-red-300">
                      ⚡ Emergency mode activated: Immediate high-priority dispatch to Ward 115
                      emergency services.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Submission Success Notice */}
            {submittedReport && (
              <div
                className={`rounded-2xl border p-4 sm:p-5 animate-in fade-in zoom-in-95 duration-200 ${
                  isDark
                    ? "border-lime-500/50 bg-lime-950/30 text-lime-200"
                    : "border-emerald-300 bg-emerald-50 text-emerald-900"
                }`}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="size-6 text-lime-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-lime-400">Report Logged</h4>
                      <button
                        onClick={() => setSubmittedReport(null)}
                        className="text-xs opacity-60 hover:opacity-100"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed">
                      {submittedReport.reference ? (
                        <>
                          Reference{" "}
                          <strong className="font-mono text-white">
                            {submittedReport.reference}
                          </strong>{" "}
                          has been logged with the Ward 115 councillor.
                        </>
                      ) : submittedReport.noReferenceExpected ? (
                        "Logged and sent directly to the Ward 115 councillor — this category doesn't get a municipal reference number."
                      ) : (
                        "Logged, but not yet escalated — this department issues its own reference number once you've reported it with them directly. Add that reference here to escalate to the councillor."
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {submitError && (
              <div className="rounded-2xl border border-red-500/40 bg-red-950/30 p-4 text-xs font-semibold text-red-300">
                {submitError}
              </div>
            )}

            {/* Report Form */}
            {civicPhase === "confirm" && civicWard ? (
              <div
                className={`rounded-2xl border p-5 space-y-4 ${
                  isDark
                    ? "border-lime-500/50 bg-lime-950/20 text-lime-100"
                    : "border-emerald-300 bg-emerald-50 text-emerald-950"
                }`}
              >
                <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-amber-300 text-xs font-semibold">
                  🧪 TEST — Ward 115 pilot. No reward points, no fabricated impact — this is a proof
                  of concept only.
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide opacity-70">Resolved ward</p>
                  <p className="text-lg font-bold">
                    Ward {civicWard.wardNumber} — {civicWard.municipalityName}
                  </p>
                  <p className="text-sm mt-1">
                    Councillor: <strong>{civicWard.councillorName ?? "unknown"}</strong>
                  </p>
                </div>
                <p className="text-xs opacity-80 leading-relaxed">
                  Category: {department} · Address: {locationText.trim()}
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setCivicPhase("form")}
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl border border-zinc-600 px-4 py-3 text-sm font-bold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSubmit}
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl bg-lime-500 px-4 py-3 text-sm font-bold text-black disabled:opacity-60"
                  >
                    {isSubmitting ? "Submitting…" : "Submit TEST Report"}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                {/* Department Selector */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Department <span className="text-lime-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      required={!isEmergency}
                      className={`w-full appearance-none rounded-xl border px-4 py-3 text-sm font-medium transition focus:outline-none focus:ring-2 ${
                        isDark
                          ? "border-zinc-800 bg-zinc-900 text-zinc-100 focus:ring-lime-400 focus:border-lime-400"
                          : "border-zinc-300 bg-white text-zinc-900 focus:ring-emerald-500 focus:border-emerald-500"
                      }`}
                    >
                      <option value="">Select a department</option>
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept.id} value={dept.name}>
                          {dept.icon} {dept.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-3.5 size-4 text-zinc-400" />
                  </div>
                </div>

                {/* Reporter Name + Suburb */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                      Your Name <span className="text-lime-400">*</span>
                    </label>
                    <input
                      type="text"
                      required={!isEmergency}
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="e.g. Sipho Ndlovu"
                      className={`w-full rounded-xl border px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                        isDark
                          ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                          : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                      Suburb <span className="text-lime-400">*</span>
                    </label>
                    <input
                      type="text"
                      required={!isEmergency}
                      value={reporterSuburb}
                      onChange={(e) => setReporterSuburb(e.target.value)}
                      placeholder="e.g. Douglasdale"
                      className={`w-full rounded-xl border px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                        isDark
                          ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                          : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                      }`}
                    />
                  </div>
                </div>

                {/* Phone — required by the real civic pipeline so the
                  councillor and any confirmation can actually reach the
                  reporter; the legacy path never asked for this. */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Your Phone (WhatsApp) <span className="text-lime-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="+27821234567"
                    className={`w-full rounded-xl border px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                        : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                    }`}
                  />
                </div>

                {/* Municipal Reference Number — required by the real civic
                  pipeline (never fabricated/invented), unlike the legacy
                  path where this was optional. */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Municipal Reference Number <span className="text-lime-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={refNumber}
                    onChange={(e) => setRefNumber(e.target.value)}
                    placeholder="Enter your ref number"
                    className={`w-full rounded-xl border px-4 py-3 text-sm transition focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                        : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                    }`}
                  />
                  <p
                    className={`mt-1.5 text-[11px] sm:text-xs leading-relaxed ${
                      isDark ? "text-zinc-500" : "text-zinc-500"
                    }`}
                  >
                    Required — log it with the relevant department first if you don't have one yet.
                    Looks like CPWEB5012172 or JWAPP-40128554.
                  </p>
                </div>

                {/* Location */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Street Address / Intersection / Landmark
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={locationText}
                      onChange={(e) => setLocationText(e.target.value)}
                      placeholder="e.g. Corner of Witkoppen Rd & Leslie Ave"
                      className={`flex-1 rounded-xl border px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                        isDark
                          ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                          : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLocationText(
                          "Corner of William Nicol Dr & Witkoppen Rd, Fourways (GPS: -26.0192, 28.0054)",
                        );
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-1 shrink-0 transition ${
                        isDark
                          ? "border-zinc-700 bg-zinc-800 text-lime-400 hover:bg-zinc-700"
                          : "border-zinc-300 bg-zinc-100 text-emerald-700 hover:bg-zinc-200"
                      }`}
                    >
                      <MapPin className="size-3.5" />
                      <span className="hidden sm:inline">Use GPS</span>
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Problem Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the issue (e.g. Water gushing across left lane, active for 6 hours, hazard to vehicles)"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                      isDark
                        ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:ring-lime-400"
                        : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:ring-emerald-500"
                    }`}
                  />
                </div>

                {/* Photo Upload simulation */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-zinc-300 mb-1.5">
                    Photo Evidence (Earns +50 Bonus Credits)
                  </label>
                  <div
                    onClick={() => setHasPhoto(!hasPhoto)}
                    className={`cursor-pointer rounded-2xl border-2 border-dashed p-4 text-center transition ${
                      hasPhoto
                        ? isDark
                          ? "border-lime-500 bg-lime-950/20 text-lime-300"
                          : "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : isDark
                          ? "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 text-zinc-400"
                          : "border-zinc-300 bg-zinc-50 hover:border-zinc-400 text-zinc-600"
                    }`}
                  >
                    {hasPhoto ? (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold">
                        <CheckCircle2 className="size-4 text-lime-400" />
                        <span>Photo Attached (IMG_2026_OUTAGE.JPG) · Click to remove</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <Camera className="size-5 text-zinc-400" />
                        <p className="text-xs font-semibold">
                          Tap to attach photo or capture live fault
                        </p>
                        <p className="text-[10px] text-zinc-500">JPG, PNG up to 15MB</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* POPIA consent — required before this personal information
                  (name, address, suburb, description) can be sent on to the
                  ward councillor and municipal department via the real
                  submit-report endpoint. */}
                <label
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs cursor-pointer ${
                    isDark
                      ? "border-zinc-800 bg-zinc-900/40 text-zinc-300"
                      : "border-zinc-300 bg-zinc-50 text-zinc-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-lime-400"
                  />
                  <span>
                    I agree that my name, address, suburb and this report's details will be shared
                    with my ward councillor and the relevant municipal department, so the issue can
                    be followed up. CivicRewards does not sell or use this information for anything
                    else.
                  </span>
                </label>

                {/* Telegram OTP — invisible and non-blocking until Thami sets
                  VITE_TELEGRAM_BOT_USERNAME (bot not created yet as of this
                  pass), so this can never accidentally break the live
                  report flow. Becomes a real required gate the moment
                  that's configured. */}
                {TELEGRAM_BOT_USERNAME && (
                  <TelegramOtpStep
                    key={otpStepKey}
                    isDark={isDark}
                    onVerifiedChange={setOtpVerified}
                  />
                )}

                {/* Submit CTA — resolves the real ward/councillor first (phase
                  'confirm' above), doesn't submit directly. */}
                <button
                  type="submit"
                  disabled={
                    civicResolving || !consentGiven || (!!TELEGRAM_BOT_USERNAME && !otpVerified)
                  }
                  className="w-full rounded-2xl bg-[#c4f224] py-3.5 sm:py-4 font-display text-base font-extrabold text-black shadow-md transition hover:bg-lime-400 active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {civicResolving ? (
                    <>
                      <RefreshCw className="size-5 animate-spin" />
                      <span>Checking your ward…</span>
                    </>
                  ) : (
                    <>
                      <Send className="size-5" />
                      <span>Check Ward &amp; Continue</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: RESOLVED (Community Feed) */}
        {activeTab === "resolved" && (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                Recently Resolved in Ward {selectedWard.wardNumber}
              </h2>
              <span className="text-xs text-lime-400 font-semibold">48 repairs this week</span>
            </div>

            {resolvedIssues.map((item) => (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl border p-4 sm:p-5 transition ${
                  isDark ? "border-zinc-800 bg-zinc-900/70" : "border-zinc-200 bg-white shadow-sm"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-md bg-lime-400/20 px-2 py-0.5 text-[10px] font-bold text-lime-400 uppercase tracking-wide">
                      {item.dept}
                    </span>
                    <h3 className="mt-1.5 text-sm sm:text-base font-bold text-white">
                      {item.title}
                    </h3>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-400 shrink-0">
                    Resolved ✓
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5 text-zinc-500" />
                    {item.turnaround}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="size-3.5 text-zinc-500" />
                    Reported by {item.reporter}
                  </span>
                  <span className="font-semibold text-lime-400">
                    +{item.creditsAwarded} credits paid
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs text-zinc-400">
                  <span>{item.status}</span>
                  <button className="flex items-center gap-1 text-zinc-300 hover:text-white">
                    <ThumbsUp className="size-3.5" />
                    Verify Quality (Confirm)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: REWARDS (Wallet & Redemption) */}
        {activeTab === "rewards" && (
          <div className="mt-5 space-y-5">
            {/* Balance Card */}
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900/60 to-zinc-900 border border-lime-500/30 p-5 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-lime-300">
                Your CivicCredits Balance
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-extrabold text-[#c4f224]">
                  {credits}
                </span>
                <span className="text-sm font-semibold text-zinc-300">
                  Credits ≈ R {(credits * 0.75).toFixed(2)} Value
                </span>
              </div>
              <p className="mt-2 text-xs text-zinc-300">
                Earned by reporting municipal outages, verifying community fixes, and rating
                contractor work.
              </p>
            </div>

            {/* Redeem Options */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">
                Redeem at Partner Stores
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { name: "Pick n Pay R50 Grocery Voucher", cost: 150, brand: "Groceries" },
                  { name: "Checkers R100 Fresh Food Pass", cost: 280, brand: "Groceries" },
                  { name: "Vodacom / MTN 2GB Data Token", cost: 100, brand: "Connectivity" },
                  { name: "Eskom / City Power R100 Units", cost: 250, brand: "Electricity" },
                  { name: "Ward 115 Community Fund Donation", cost: 50, brand: "Civic Impact" },
                  { name: "Uber / Bolt R50 Ride Voucher", cost: 140, brand: "Transport" },
                ].map((rew) => {
                  const canAfford = credits >= rew.cost;
                  return (
                    <div
                      key={rew.name}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between ${
                        isDark ? "border-zinc-800 bg-zinc-900/80" : "border-zinc-200 bg-white"
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-bold text-zinc-500 uppercase">
                          {rew.brand}
                        </span>
                        <h4 className="text-sm font-bold text-zinc-100 mt-0.5">{rew.name}</h4>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#c4f224]">
                          {rew.cost} Credits
                        </span>
                        <button
                          disabled={!canAfford}
                          onClick={async () => {
                            if (!residentToken) {
                              alert(
                                "Sign in with WhatsApp or Telegram on the Profile tab to redeem real rewards.",
                              );
                              return;
                            }
                            try {
                              const { pointsBalance } = await recordResidentActivity({
                                data: {
                                  bearerToken: residentToken,
                                  activityType: "reward_redeemed",
                                  pointsDelta: -rew.cost,
                                  metadata: { reward: rew.name },
                                },
                              });
                              setCredits(pointsBalance);
                              alert(`🎉 Redeemed ${rew.name}! Token code sent via SMS.`);
                            } catch (err) {
                              alert(
                                err instanceof Error ? err.message : "Could not redeem this reward",
                              );
                            }
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            canAfford
                              ? "bg-lime-400 text-black hover:bg-lime-300"
                              : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                          }`}
                        >
                          {canAfford ? "Redeem" : "Need Credits"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: SPECIALS (Local Merchant Deals) */}
        {activeTab === "specials" && (
          <div className="mt-5 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
              Ward 115 Merchant Partner Deals
            </h3>
            {[
              {
                title: "15% off on Tuesdays",
                store: "Fourways Mall Cafe",
                cost: 120,
                desc: "Valid on all breakfast and lunch menus every Tuesday for active reporters.",
              },
              {
                title: "Free Filter Coffee with Bakery Item",
                store: "Pineslopes Bakery",
                cost: 80,
                desc: "Show your CivicRewards app QR code to redeem.",
              },
              {
                title: "20% off Hardware & Plumbing Supplies",
                store: "Mica Hardware Douglasdale",
                cost: 160,
                desc: "For local community members fixing neighborhood infrastructure.",
              },
            ].map((deal) => (
              <div
                key={deal.title}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isDark ? "border-zinc-800 bg-zinc-900/80" : "border-zinc-200 bg-white"
                }`}
              >
                <div>
                  <h4 className="text-base font-bold text-white">{deal.title}</h4>
                  <p className="text-xs font-semibold text-lime-400 mt-0.5">{deal.store}</p>
                  <p className="text-xs text-zinc-400 mt-1">{deal.desc}</p>
                </div>
                <button
                  onClick={() => alert(`🎉 Claimed deal at ${deal.store}!`)}
                  className="rounded-full bg-[#c4f224] px-5 py-2 text-xs font-bold text-black hover:bg-lime-400 shrink-0"
                >
                  Claim ({deal.cost} pts)
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tab 5: PROFILE (Citizen Badge & Stats) */}
        {activeTab === "profile" && (
          <div className="mt-5 space-y-5">
            {!residentToken || !residentProfile ? (
              <ResidentSignIn isDark={isDark} onSignedIn={handleSignedIn} />
            ) : (
              <>
                <div
                  className={`rounded-2xl border p-5 flex items-center gap-4 ${
                    isDark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"
                  }`}
                >
                  <div className="grid size-14 place-items-center rounded-full bg-lime-400 font-extrabold text-xl text-black">
                    {(residentProfile.displayName ?? "Resident").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-extrabold text-white">
                      {residentProfile.displayName ?? "Resident"}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {residentProfile.wardNumber
                        ? `Ward ${residentProfile.wardNumber}${residentProfile.municipalityId ? ` · ${residentProfile.municipalityId.toUpperCase()}` : ""}`
                        : "Signed in resident"}
                    </p>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="text-[11px] font-bold underline opacity-70 hover:opacity-100 shrink-0"
                  >
                    Sign Out
                  </button>
                </div>

                <div
                  className={`rounded-2xl border p-5 ${
                    isDark ? "border-zinc-800 bg-zinc-900/60" : "border-zinc-200 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    CivicCredits Balance
                  </p>
                  <p className="text-3xl font-black text-lime-400 mt-1">{credits}</p>
                </div>

                <ResidentActivityFeed isDark={isDark} bearerToken={residentToken} />
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
