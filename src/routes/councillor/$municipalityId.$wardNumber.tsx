import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import QRCode from "qrcode";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  ExternalLink,
  Facebook,
  FileCheck2,
  Globe,
  Home,
  Instagram,
  Linkedin,
  MapPin,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Twitter,
  User,
} from "lucide-react";
import {
  TOP_MUNICIPALITIES,
  WARDS_BY_MUNICIPALITY,
  getPublicWardSummary,
  getWardCommunityChannels,
  type PublicWardSummary,
  type WardCommunityChannel,
} from "@/lib/wardDirectory";
import type { PredictiveSuggestion } from "@/lib/predictiveSearch";
import { PredictiveSearchInput } from "@/components/PredictiveSearchInput";
import {
  buildSampleWardActivity,
  getLocalWardReports,
  getPublicWardActivity,
  mergeLocalReportsIntoActivity,
  type PublicWardActivityPayload,
} from "@/lib/publicWardActivity";
import {
  DEFAULT_THEME,
  MUNICIPALITY_BADGES,
  PartyEmblem,
  getCouncillorInitials as getInitials,
  getPartyEditorialStyle,
  getPartyTheme,
} from "@/components/councillor/partyTheme";
import { useDirectoryTheme } from "@/components/councillor/useDirectoryTheme";
import { WardTabPanel } from "@/components/councillor/WardTabPanel";
import { ProofOfAddressTabPanel } from "@/components/councillor/ProofOfAddressTabPanel";

import type { Ward115ViewId } from "@/components/councillor/ward115/Experience";

const ChartsTabPanel = lazy(() =>
  import("@/components/councillor/ChartsTabPanel").then((m) => ({ default: m.ChartsTabPanel })),
);

const Ward115PersonalPage = lazy(() => import("@/components/councillor/ward115/Experience"));

type CouncillorCardTab = "councillor" | "ward" | "charts" | "poa";

export const Route = createFileRoute("/councillor/$municipalityId/$wardNumber")({
  head: () => ({
    meta: [
      { title: "Ward Councillor — CivicRewards" },
      {
        name: "description",
        content:
          "Find your ward's councillor, live report activity, and community channels on CivicRewards.",
      },
    ],
  }),
  component: WardProfilePage,
});

const MUNICIPAL_CONNECT_NAMES: Record<string, string> = {
  coj: "Joburg Connect",
  coct: "City of Cape Town C3",
  ethekwini: "eThekwini Faults",
  tshwane: "Tshwane Connect",
  ekurhuleni: "My CoE App",
  "nelson-mandela-bay": "NMBM Service Desk",
  "buffalo-city": "BCMM Service Desk",
  mangaung: "Mangaung Call Centre",
  msunduzi: "Msunduzi Service Desk",
};

interface ChannelButton {
  label: string;
  href: string;
  external: boolean;
}

const WARD_115_CHANNELS: ChannelButton[] = [
  { label: "✈️ 115FOURWAYS", href: "https://t.me", external: true },
  { label: "✈️ 115CRAIGAVON", href: "https://t.me", external: true },
  {
    label: "✈️ 115JUKSKEI",
    href: "https://wa.me/27733554191?text=Hi%20Councillor%20Mark,%20please%20add%20me%20to%20115JUKSKEI",
    external: true,
  },
  {
    label: "✈️ 115BLOUBOS",
    href: "https://wa.me/27733554191?text=Hi%20Councillor%20Mark,%20please%20add%20me%20to%20115BLOUBOS",
    external: true,
  },
  {
    label: "✈️ 115CEDAR",
    href: "https://wa.me/27733554191?text=Hi%20Councillor%20Mark,%20please%20add%20me%20to%20115CEDAR",
    external: true,
  },
  {
    label: "✈️ 115USEFUL",
    href: "https://wa.me/27733554191?text=Hi%20Councillor%20Mark,%20JOIN115",
    external: true,
  },
];

function formatWaHref(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/27${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

function buildWardGroupButtons(
  summary: PublicWardSummary,
  dbChannels: WardCommunityChannel[],
): ChannelButton[] {
  const buttons: ChannelButton[] = dbChannels.map((c) => ({
    label: `✈️ ${c.label ?? c.platform.toUpperCase()}`,
    href: c.url,
    external: true,
  }));

  const seen = new Set(buttons.map((b) => b.label.toUpperCase()));

  const cleanRegions = summary.regionName
    .replace(/\(\+\d+\s*more\)/g, "")
    .split("/")
    .map((s) => s.trim())
    .filter((s) => s && s !== "Area not yet listed");

  for (const area of cleanRegions) {
    if (buttons.length >= 6) break;
    const tag = area
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 10)
      .toUpperCase();
    if (!tag) continue;
    const label = `✈️ ${summary.wardNumber}${tag}`;
    if (!seen.has(label)) {
      seen.add(label);
      buttons.push({ label, href: "/ReportApp", external: false });
    }
  }

  const fallbackSuffixes = ["GENERAL", "WATER", "POWER", "ROADS", "WASTE", "USEFUL"];
  for (const suffix of fallbackSuffixes) {
    if (buttons.length >= 6) break;
    const label = `✈️ ${summary.wardNumber}${suffix}`;
    if (!seen.has(label)) {
      seen.add(label);
      buttons.push({ label, href: "/ReportApp", external: false });
    }
  }

  return buttons.slice(0, 6);
}

function WardProfilePage() {
  const navigate = useNavigate();
  const { municipalityId, wardNumber } = Route.useParams();
  const { theme, setTheme, isDark } = useDirectoryTheme();
  const [summary, setSummary] = useState<PublicWardSummary | null | "loading">("loading");
  const [channels, setChannels] = useState<WardCommunityChannel[]>([]);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [markView, setMarkView] = useState<Ward115ViewId>("overview");
  const [activity, setActivity] = useState<PublicWardActivityPayload | null>(null);
  const [showSamplePreview, setShowSamplePreview] = useState(false);
  const [jumpQuery, setJumpQuery] = useState("");

  useEffect(() => {
    setSummary("loading");
    setAvatarFailed(false);
    setMarkView("overview");
    setShowSamplePreview(false);
    setActivity(null);
    setJumpQuery("");

    getPublicWardSummary({ data: { municipalityId, wardNumber } })
      .then((res) => {
        setSummary(res);
        if (res) {
          getPublicWardActivity({
            data: { municipalityId, wardNumber, regionName: res.regionName },
          })
            .then(setActivity)
            .catch(() => setActivity(null));
        }
      })
      .catch(() => setSummary(null));
    getWardCommunityChannels({ data: { wardNumber } })
      .then(setChannels)
      .catch(() => setChannels([]));
  }, [municipalityId, wardNumber]);

  const effectiveActivity = useMemo<PublicWardActivityPayload | null>(() => {
    if (!activity) return null;
    const base =
      !activity.hasLiveFeed && showSamplePreview ? buildSampleWardActivity(activity) : activity;
    const localReports = getLocalWardReports(municipalityId, wardNumber);
    return mergeLocalReportsIntoActivity(base, localReports);
  }, [activity, showSamplePreview, municipalityId, wardNumber]);

  const isWard115Coj =
    summary !== null &&
    summary !== "loading" &&
    summary.municipalityId === "coj" &&
    summary.wardNumber === "115";

  const partyTheme = useMemo(() => {
    if (!summary || summary === "loading") return DEFAULT_THEME;
    return getPartyTheme(summary.party);
  }, [summary]);

  const qrTargetUrl = useMemo(() => {
    if (!summary || summary === "loading") return "https://t.me";
    const tgChannel = channels.find((c) => c.platform === "telegram");
    if (tgChannel?.url) return tgChannel.url;
    if (isWard115Coj) return "https://t.me";
    if (typeof window !== "undefined") return window.location.href;
    return `https://civicrewards.co.za/councillor/${summary.municipalityId}/${summary.wardNumber}`;
  }, [summary, channels, isWard115Coj]);

  useEffect(() => {
    if (isWard115Coj) {
      setQrDataUrl("/assets/aistudio/mark_qr_code_bf777717.jpeg");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(qrTargetUrl, {
      width: 260,
      margin: 1,
      color: { dark: partyTheme.accent, light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrTargetUrl, isWard115Coj, partyTheme.accent]);

  const wardBadge = useMemo(() => {
    if (!summary || summary === "loading") return "";
    const prefix =
      MUNICIPALITY_BADGES[summary.municipalityId] ?? summary.municipalityId.toUpperCase();
    return `${prefix} WARD ${summary.wardNumber}`;
  }, [summary]);

  const displayName = useMemo(() => {
    if (!summary || summary === "loading") return "";
    if (isWard115Coj) return "Councillor Mark Van der Merwe";
    return summary.councillorName
      ? `Councillor ${summary.councillorName}`
      : `Ward ${summary.wardNumber} Councillor`;
  }, [summary, isWard115Coj]);

  const subtitle = useMemo(() => {
    if (!summary || summary === "loading") return "";
    if (isWard115Coj) return "Working for Ward 115 • Better Services & Safer Communities";
    const area =
      summary.regionName && summary.regionName !== "Area not yet listed"
        ? summary.regionName
        : `${summary.municipalityName} • Better Services & Safer Communities`;
    return `Working for Ward ${summary.wardNumber} • ${area}`;
  }, [summary, isWard115Coj]);

  const whatsappDisplay = useMemo(() => {
    if (!summary || summary === "loading") return null;
    if (summary.whatsappNumber) return summary.whatsappNumber;
    return isWard115Coj ? "073 355 4191" : null;
  }, [summary, isWard115Coj]);

  const emailDisplay = useMemo(() => {
    if (!summary || summary === "loading") return null;
    if (summary.email) return summary.email;
    return isWard115Coj ? "mark.fourways@gmail.com" : null;
  }, [summary, isWard115Coj]);

  const avatarSrc = useMemo(() => {
    if (!summary || summary === "loading") return null;
    if (summary.photoUrl) return summary.photoUrl;
    if (isWard115Coj) return "/assets/aistudio/image_739836aa_82c30e0e.jpg";
    return null;
  }, [summary, isWard115Coj]);

  const groupButtons = useMemo(() => {
    if (!summary || summary === "loading") return [];
    if (isWard115Coj) {
      const extraDb = channels
        .filter((c) => !["115FOURWAYS", "115CRAIGAVON"].includes((c.label ?? "").toUpperCase()))
        .map((c) => ({
          label: `✈️ ${c.label ?? c.platform.toUpperCase()}`,
          href: c.url,
          external: true,
        }));
      return [...WARD_115_CHANNELS, ...extraDb].slice(0, 6);
    }
    return buildWardGroupButtons(summary, channels);
  }, [summary, isWard115Coj, channels]);

  const connectDeskName =
    summary && summary !== "loading"
      ? (MUNICIPAL_CONNECT_NAMES[summary.municipalityId] ?? summary.municipalityName)
      : "your municipality";

  const localJumpSuggestions = useMemo<PredictiveSuggestion[]>(() => {
    const q = jumpQuery.trim().toLowerCase();
    if (!q) return [];
    const list = WARDS_BY_MUNICIPALITY[municipalityId] ?? [];
    const abbr =
      TOP_MUNICIPALITIES.find((m) => m.id === municipalityId)?.abbreviation ?? municipalityId;
    const out: PredictiveSuggestion[] = [];
    for (const w of list) {
      if (out.length >= 6) break;
      const cllr =
        w.municipalityId === "coj" && w.wardNumber === "115"
          ? "Mark Van der Merwe"
          : (w.councillorName ?? `Ward ${w.wardNumber}`);
      if (
        w.wardNumber.toLowerCase().includes(q) ||
        `ward ${w.wardNumber}`.includes(q) ||
        cllr.toLowerCase().includes(q) ||
        w.regionName.toLowerCase().includes(q)
      ) {
        out.push({
          id: `jump-${w.municipalityId}-${w.wardNumber}`,
          kind: "ward",
          title: `Ward ${w.wardNumber} · ${cllr}`,
          subtitle: `${abbr}${w.regionName !== "Area not yet listed" ? ` · ${w.regionName.slice(0, 50)}` : ""}`,
          badge: `Ward ${w.wardNumber}`,
          source: "site",
          municipalityId: w.municipalityId,
          wardNumber: w.wardNumber,
          claimed: w.approved,
        });
      }
    }
    return out;
  }, [jumpQuery, municipalityId]);

  const handleSelectJump = (item: PredictiveSuggestion) => {
    setJumpQuery("");
    if (item.kind === "ward" && item.municipalityId && item.wardNumber) {
      navigate({
        to: "/councillor/$municipalityId/$wardNumber",
        params: { municipalityId: item.municipalityId, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "candidate" && item.municipalitySlug && item.wardNumber) {
      navigate({
        to: "/candidates/$municipalitySlug/$wardNumber",
        params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "area" && item.municipalityId && item.wardNumber) {
      navigate({
        to: "/councillor/$municipalityId/$wardNumber",
        params: { municipalityId: item.municipalityId, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "area" && item.municipalitySlug && item.wardNumber) {
      navigate({
        to: "/candidates/$municipalitySlug/$wardNumber",
        params: { municipalitySlug: item.municipalitySlug, wardNumber: item.wardNumber },
      });
    } else if (item.kind === "municipality" && item.municipalitySlug) {
      navigate({ to: "/candidates", search: { m: item.municipalitySlug } });
    } else if (item.kind === "municipality") {
      navigate({ to: "/councillor" });
    }
  };

  const openSection = (tab: CouncillorCardTab) => {
    setMarkView(tab);
  };

  return (
    <div
      style={getPartyEditorialStyle(partyTheme)}
      className={`min-h-screen font-body transition-colors duration-200 overflow-x-clip ${
        isDark
          ? "bg-[#0B0F17] text-white selection:bg-[var(--ward-sky)] selection:text-[var(--ward-navy)]"
          : "bg-[#F5F2EB] text-[#141920] selection:bg-[var(--ward-royal)] selection:text-white"
      }`}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark ? "border-white/10 bg-[#0D1422]/90" : "border-[#DFD9CC] bg-white/92"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/councillor"
              aria-label="Back to Directory"
              title="Back to Directory"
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold border transition ${
                isDark
                  ? "bg-white/5 text-slate-300 hover:text-white border-white/10"
                  : "bg-white text-[#4B5563] hover:text-[#141920] border-[#DFD9CC]"
              }`}
            >
              <Home className="size-3.5" />
              <span className="hidden sm:inline">Home</span>
              <span className="sm:hidden">Home</span>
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

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 sm:pb-14">
        {/* Predictive Quick-Jump Search Bar (section navigation lives in the editorial top navbar) */}
        <div className="mb-5 flex flex-col gap-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-12">
              <PredictiveSearchInput
                size="sm"
                value={jumpQuery}
                onChange={setJumpQuery}
                localSuggestions={localJumpSuggestions}
                onSelectSuggestion={handleSelectJump}
                scope="all"
                municipalityId={municipalityId}
                isDark={isDark}
                placeholder="Quick-jump: search another ward, councillor, suburb, or 2026 candidate..."
              />
            </div>
          </div>
        </div>

        {summary === "loading" && (
          <div
            className={`rounded-2xl border p-12 text-center ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
              Loading ward councillor card…
            </p>
          </div>
        )}

        {summary === null && (
          <div
            className={`rounded-2xl border p-10 text-center ${
              isDark ? "border-white/10 bg-[#0D1422]" : "border-[#DFD9CC] bg-white"
            }`}
          >
            <p
              className={`font-display text-base font-bold ${isDark ? "text-white" : "text-[#141920]"}`}
            >
              We don't have this ward yet
            </p>
            <p className={`text-xs mt-1.5 ${isDark ? "text-slate-400" : "text-[#4B5563]"}`}>
              Ward {wardNumber} isn't in our directory for that municipality.
            </p>
            <Link
              to="/councillor"
              className={`inline-block mt-4 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                isDark
                  ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                  : "bg-[#062820] text-white hover:bg-[#065F46]"
              }`}
            >
              Back to Directory
            </Link>
          </div>
        )}

        {(() => {
          if (!summary || summary === "loading") return null;

          const w115Card = isDark
            ? "rounded-[3px] border border-[var(--ward-sapphire)]/35 bg-[var(--ward-pager-bg)] text-[var(--ward-ivory)]"
            : "rounded-[3px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)]";

          const w115InnerTile = isDark
            ? "rounded-[2px] border border-[var(--ward-sapphire)]/30 bg-[var(--ward-navy)]"
            : "rounded-[2px] border border-[var(--ward-border)] bg-[var(--ward-ivory)]/75";

          const councillorWorkspaceContent = (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Primary Left Column: Councillor Card & Ward Suburbs */}
              <div className="lg:col-span-7 space-y-5">
                {/* Ward Councillor Card */}
                <div
                  className={`overflow-hidden border transition-colors ${
                    isDark
                      ? "rounded-[3px] bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)]"
                      : "rounded-[3px] bg-white border-[var(--ward-border)] text-[var(--ward-navy)]"
                  }`}
                >
                  {/* Top Banner */}
                  <div
                    className="text-white px-3.5 sm:px-5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3"
                    style={{ background: partyTheme.bannerBg }}
                  >
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                      {partyTheme.logoImg ? (
                        <img
                          src={partyTheme.logoImg}
                          alt={`${partyTheme.abbrev} Logo`}
                          className="h-6 sm:h-8 w-auto object-contain shrink-0"
                        />
                      ) : (
                        <PartyEmblem theme={partyTheme} />
                      )}

                      <span className="h-5 w-px bg-white/35 shrink-0" />

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 leading-tight">
                        <span className="text-[10px] sm:text-xs font-extrabold tracking-[0.04em] text-white uppercase">
                          {partyTheme.slogan}
                        </span>
                        <span className="text-white/45 hidden sm:inline">•</span>
                        <span className="ward-badge text-[11px] sm:text-[0.82rem] font-bold tracking-[0.05em] text-white/95 ward115-font-mono">
                          {wardBadge}
                        </span>
                      </div>
                    </div>

                    <span
                      className="bg-white px-2 sm:px-2.5 py-0.5 sm:py-1 -skew-x-12 rounded-[2px] text-[10px] sm:text-xs font-black tracking-tight shadow-sm shrink-0 whitespace-nowrap"
                      style={{ color: partyTheme.badgeText }}
                    >
                      LGE 2026
                    </span>
                  </div>

                  {/* Profile Section */}
                  <div
                    className={`flex flex-col sm:flex-row items-center text-center sm:text-left gap-[18px] p-4 sm:p-5 border-b transition-colors ${
                      isDark
                        ? "bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/30"
                        : "bg-white border-[var(--ward-border)]"
                    }`}
                  >
                    {avatarSrc && !avatarFailed ? (
                      <img
                        src={avatarSrc}
                        alt={displayName}
                        onError={() => setAvatarFailed(true)}
                        className="size-24 rounded-full object-cover object-top border-[3px] shrink-0"
                        style={{
                          borderColor: isDark ? partyTheme.darkAccent : partyTheme.accent,
                        }}
                      />
                    ) : (
                      <div
                        aria-label={`${displayName} portrait placeholder`}
                        className="size-24 rounded-full border-[3px] text-white flex flex-col items-center justify-center shrink-0 shadow-inner relative overflow-hidden"
                        style={{
                          borderColor: isDark ? partyTheme.darkAccent : partyTheme.accent,
                          background: partyTheme.bannerBg,
                        }}
                      >
                        <User className="size-7 text-white/80" />
                        <span className="text-[11px] font-extrabold tracking-wider text-white/95 mt-0.5">
                          {getInitials(summary.councillorName, summary.wardNumber)}
                        </span>
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h2
                        className={`m-0 mb-1 leading-snug ward115-font-serif text-2xl sm:text-[1.9rem] ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        {displayName}
                      </h2>
                      <p
                        className={`m-0 mb-3 text-[0.88rem] leading-snug ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        {subtitle}
                      </p>

                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                        {whatsappDisplay ? (
                          <a
                            href={formatWaHref(whatsappDisplay)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`max-w-full break-words no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/30"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            WhatsApp: {whatsappDisplay}
                          </a>
                        ) : (
                          <Link
                            to="/councillor/dashboard"
                            search={{
                              ward: summary.wardNumber,
                              municipality: summary.municipalityId,
                            }}
                            className={`max-w-full no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/30"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            WhatsApp: Not yet listed
                          </Link>
                        )}

                        {emailDisplay ? (
                          <a
                            href={`mailto:${emailDisplay}`}
                            className={`max-w-full break-all sm:break-normal no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-ivory)] border-[var(--ward-sapphire)]/45 hover:bg-[var(--ward-sapphire)]/30"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-navy)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            {emailDisplay}
                          </a>
                        ) : (
                          <Link
                            to="/councillor/dashboard"
                            search={{
                              ward: summary.wardNumber,
                              municipality: summary.municipalityId,
                            }}
                            className={`max-w-full no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-mist)] border-[var(--ward-sapphire)]/35 hover:bg-[var(--ward-sapphire)]/25"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-secondary)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            Email: Not yet listed
                          </Link>
                        )}

                        {summary.twitterHandle && (
                          <a
                            href={`https://x.com/${summary.twitterHandle}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-ivory)] border-[var(--ward-sapphire)]/35 hover:bg-[var(--ward-sapphire)]/25"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-navy)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            <Twitter className="size-3.5" /> X
                          </a>
                        )}
                        {summary.facebookUrl && (
                          <a
                            href={summary.facebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/25"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            <Facebook className="size-3.5" /> Facebook
                          </a>
                        )}
                        {summary.instagramHandle && (
                          <a
                            href={`https://instagram.com/${summary.instagramHandle}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-ivory)] border-[var(--ward-sapphire)]/35 hover:bg-[var(--ward-sapphire)]/25"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-navy)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            <Instagram className="size-3.5" /> Instagram
                          </a>
                        )}
                        {summary.linkedinUrl && (
                          <a
                            href={summary.linkedinUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 no-underline text-xs font-semibold px-3 py-1.5 rounded-[2px] border transition ${
                              isDark
                                ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/25"
                                : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                            }`}
                          >
                            <Linkedin className="size-3.5" /> LinkedIn
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* QR & Telegram Channels Grid */}
                  <div
                    className={`grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 sm:gap-5 p-4 sm:p-5 transition-colors ${
                      isDark ? "bg-[var(--ward-navy)]" : "bg-[var(--ward-ivory)]"
                    }`}
                  >
                    <div
                      className={`p-3 text-center border flex flex-col items-center justify-center max-w-[220px] sm:max-w-none w-full mx-auto transition-colors ${
                        isDark
                          ? "rounded-[2px] bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/35"
                          : "rounded-[2px] bg-white border-[var(--ward-border)]"
                      }`}
                    >
                      <span
                        className="block w-full text-white font-extrabold text-[0.72rem] py-1 px-2 mb-2 tracking-wide rounded-[2px] ward115-font-mono"
                        style={{ backgroundColor: partyTheme.editorial.royal }}
                      >
                        SCAN TO JOIN
                      </span>
                      <div className={isDark ? "bg-white p-1.5 rounded-[2px]" : ""}>
                        {isWard115Coj ? (
                          <img
                            src="/assets/aistudio/mark_qr_code_bf777717.jpeg"
                            alt="Scan to join Ward 115 Telegram"
                            className="size-[130px] object-contain mx-auto"
                          />
                        ) : qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt={`Scan to join Ward ${summary.wardNumber} Telegram`}
                            className="size-[130px] object-contain mx-auto"
                          />
                        ) : (
                          <div className="size-[130px] mx-auto rounded-[2px] bg-[#f1f5f9] flex items-center justify-center text-xs font-semibold text-[#64748b]">
                            QR Loading…
                          </div>
                        )}
                      </div>
                      <p
                        className={`text-[0.72rem] mt-1.5 mb-0 leading-snug ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Point your phone camera to open Telegram
                      </p>
                    </div>

                    <div className="min-w-0">
                      <h3
                        className={`m-0 mb-1.5 ward115-font-serif text-xl sm:text-2xl leading-tight ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        Ward {summary.wardNumber} Telegram Groups
                      </h3>
                      <p
                        className={`text-[0.8rem] m-0 mb-3 leading-[1.45] ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        1. Log issue with {connectDeskName} for a Ref #.
                        <br />
                        2. Join your area channel below or WhatsApp{" "}
                        <strong
                          className={`ward115-font-mono ${
                            isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-royal)]"
                          }`}
                        >
                          JOIN{summary.wardNumber}
                        </strong>
                        :
                      </p>

                      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
                        {groupButtons.map((btn) =>
                          btn.external ? (
                            <a
                              key={btn.label}
                              href={btn.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-white no-underline font-semibold text-[0.78rem] py-2 px-2.5 text-center transition-colors block truncate rounded-[2px] bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] ward115-font-mono"
                            >
                              {btn.label}
                            </a>
                          ) : (
                            <Link
                              key={btn.label}
                              to={btn.href}
                              className="text-white no-underline font-semibold text-[0.78rem] py-2 px-2.5 text-center transition-colors block truncate rounded-[2px] bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] ward115-font-mono"
                            >
                              {btn.label}
                            </Link>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Covered Areas & Municipal Channels Strip */}
                <div className={`p-4 sm:p-5 transition-colors ${w115Card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <MapPin
                        className={`size-4 ${
                          isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-royal)]"
                        }`}
                      />
                      <h3
                        className={`ward115-font-serif text-xl leading-none ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        Covered Suburbs &amp; Ward Scope
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openSection("ward")}
                      className={`inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition ${
                        isDark
                          ? "text-[var(--ward-sky)] hover:text-white"
                          : "text-[var(--ward-royal)] hover:text-[var(--ward-sapphire)]"
                      }`}
                    >
                      Interactive Ward Map <ArrowRight className="size-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(effectiveActivity?.suburbs && effectiveActivity.suburbs.length > 0
                      ? effectiveActivity.suburbs
                      : summary.regionName
                          .replace(/\(\+\d+\s*more\)/g, "")
                          .split("/")
                          .map((s) => s.trim())
                          .filter(Boolean)
                    ).map((suburb) => (
                      <span
                        key={suburb}
                        className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold border rounded-[2px] ${
                          isDark
                            ? "bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/35 text-[var(--ward-ivory)]"
                            : "bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)]"
                        }`}
                      >
                        {suburb}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Workspace Column: Live Ward Metrics, Quick Actions, Activity & Councillor Access */}
              <div className="lg:col-span-5 space-y-5">
                {/* Ward Pulse KPI Grid */}
                <div className={`p-4 sm:p-5 transition-colors ${w115Card}`}>
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <div>
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-[0.06em] ward115-font-mono ${
                          isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        {summary.municipalityName}
                      </p>
                      <h3
                        className={`ward115-font-serif text-2xl leading-tight mt-0.5 ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        Ward {summary.wardNumber} Activity Snapshot
                      </h3>
                    </div>
                    <Activity
                      className={`size-5 ${
                        isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-royal)]"
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className={`p-3 ${w115InnerTile}`}>
                      <p
                        className={`text-[11px] font-semibold ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Active Reports
                      </p>
                      <p
                        className={`tabular-nums mt-0.5 ward115-font-serif text-3xl leading-none ${
                          isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-royal)]"
                        }`}
                      >
                        {effectiveActivity
                          ? effectiveActivity.openCount
                          : (summary.openReportCount ?? 0)}
                      </p>
                    </div>

                    <div className={`p-3 ${w115InnerTile}`}>
                      <p
                        className={`text-[11px] font-semibold ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Resolved Issues
                      </p>
                      <p
                        className={`tabular-nums mt-0.5 ward115-font-serif text-3xl leading-none ${
                          isDark ? "text-white" : "text-[var(--ward-sapphire)]"
                        }`}
                      >
                        {effectiveActivity ? effectiveActivity.resolvedCount : "—"}
                      </p>
                    </div>

                    <div className={`p-3 ${w115InnerTile}`}>
                      <p
                        className={`text-[11px] font-semibold ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Total Logged
                      </p>
                      <p
                        className={`tabular-nums mt-0.5 ward115-font-serif text-3xl leading-none ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        {effectiveActivity ? effectiveActivity.totalReports : "—"}
                      </p>
                    </div>

                    <div className={`p-3 ${w115InnerTile}`}>
                      <p
                        className={`text-[11px] font-semibold ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Avg Resolution
                      </p>
                      <p
                        className={`tabular-nums mt-0.5 ward115-font-serif text-3xl leading-none ${
                          isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        {effectiveActivity?.avgResolutionHours != null
                          ? `${Math.round(effectiveActivity.avgResolutionHours)}h`
                          : "< 48h"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Citizen Actions Card */}
                <div className={`p-4 sm:p-5 space-y-2.5 transition-colors ${w115Card}`}>
                  <h3
                    className={`ward115-font-serif text-xl mb-2 ${
                      isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                    }`}
                  >
                    Ward {summary.wardNumber} Resident Actions
                  </h3>

                  <Link
                    to="/ReportApp"
                    className={`w-full inline-flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-[2px] transition ${
                      isDark
                        ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                        : "bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Smartphone className="size-4" />
                      Log a Ward {summary.wardNumber} Report
                    </span>
                    <ArrowRight className="size-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMarkView("overview")}
                    className={`w-full inline-flex items-center justify-between rounded-[2px] px-4 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      isDark
                        ? "bg-[var(--ward-sapphire)] text-white hover:opacity-90"
                        : "bg-[var(--ward-navy)] text-white hover:bg-[var(--ward-royal)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="size-4" />
                      Ward {summary.wardNumber} Overview &amp; Hub
                    </span>
                    <ArrowRight className="size-4" />
                  </button>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => openSection("charts")}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-[2px] transition cursor-pointer ${
                        isDark
                          ? "bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25"
                          : "bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-border)]/40"
                      }`}
                    >
                      <BarChart3 className="size-3.5" />
                      Ward Charts
                    </button>
                    <button
                      type="button"
                      onClick={() => openSection("poa")}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-[2px] transition cursor-pointer ${
                        isDark
                          ? "bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25"
                          : "bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)] hover:bg-[var(--ward-border)]/40"
                      }`}
                    >
                      <FileCheck2 className="size-3.5" />
                      Proof of Address
                    </button>
                  </div>
                </div>

                {/* Recent Ward Timeline Preview OR How Triage Works + Councillor Portal */}
                <div className={`p-4 sm:p-5 space-y-3 transition-colors ${w115Card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`ward115-font-serif text-xl ${
                        isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                      }`}
                    >
                      Recent Service Updates
                    </h3>
                    <button
                      type="button"
                      onClick={() => openSection("ward")}
                      className={`text-xs font-bold cursor-pointer ${
                        isDark
                          ? "text-[var(--ward-sky)] hover:text-white"
                          : "text-[var(--ward-royal)] hover:text-[var(--ward-sapphire)]"
                      }`}
                    >
                      Full timeline →
                    </button>
                  </div>

                  {effectiveActivity && effectiveActivity.timeline.length > 0 ? (
                    <div className="space-y-2">
                      {effectiveActivity.timeline.slice(0, 3).map((item) => (
                        <div key={item.id} className={`p-2.5 text-xs ${w115InnerTile}`}>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold truncate">
                              {item.suburb || `Ward ${summary.wardNumber}`}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-[2px] ${
                                item.bucket === "resolved"
                                  ? isDark
                                    ? "bg-[var(--ward-sky)]/20 text-[var(--ward-sky)]"
                                    : "bg-[var(--ward-navy)] text-[var(--ward-ivory)]"
                                  : isDark
                                    ? "bg-[var(--ward-sapphire)]/30 text-[var(--ward-ivory)]"
                                    : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border border-[var(--ward-border)]"
                              }`}
                            >
                              {item.bucket === "resolved" ? (
                                <CheckCircle2 className="size-3" />
                              ) : (
                                <Clock className="size-3" />
                              )}
                              {item.statusLabel}
                            </span>
                          </div>
                          <p
                            className={`line-clamp-1 ${
                              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                            }`}
                          >
                            {item.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p
                      className={`text-xs leading-relaxed ${
                        isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                      }`}
                    >
                      Log municipal issues with {connectDeskName} first, keep your reference number,
                      then post into the matching Ward {summary.wardNumber} channel for councillor
                      escalation.
                    </p>
                  )}

                  <div
                    className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
                      isDark ? "border-[var(--ward-sapphire)]/30" : "border-[var(--ward-border)]"
                    }`}
                  >
                    <span
                      className={`text-[11px] font-medium ${
                        isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                      }`}
                    >
                      {summary.approved ? "Verified Councillor Portal" : "Manage this ward profile"}
                    </span>
                    {summary.approved ? (
                      <Link
                        to="/councillor/dashboard"
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[2px] transition ${
                          isDark
                            ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                            : "bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)]"
                        }`}
                      >
                        <ShieldCheck className="size-3.5" />
                        Sign In to Dashboard
                      </Link>
                    ) : (
                      <Link
                        to="/councillor/dashboard"
                        search={{
                          ward: summary.wardNumber,
                          municipality: summary.municipalityId,
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-2 text-xs font-bold transition ${
                          isDark
                            ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                            : "bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)]"
                        }`}
                      >
                        Claim This Profile
                        <ExternalLink className="size-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );

          const wardTabContent = (
            <div className="w-full">
              {effectiveActivity ? (
                <WardTabPanel
                  activity={effectiveActivity}
                  municipalityName={summary.municipalityName}
                  wardNumber={summary.wardNumber}
                  isDark={isDark}
                  showSamplePreview={showSamplePreview}
                  onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
                  variant="ward115"
                  partyTheme={partyTheme}
                />
              ) : (
                <div className="rounded-[3px] border border-dashed border-[var(--ward-border)] p-10 text-center">
                  <p
                    className={`text-sm font-semibold ${
                      isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                    }`}
                  >
                    Loading Ward {summary.wardNumber} map, suburbs &amp; report timeline…
                  </p>
                </div>
              )}
            </div>
          );

          const chartsTabContent = (
            <div className="w-full">
              {effectiveActivity ? (
                <Suspense
                  fallback={
                    <div className="rounded-[3px] border border-dashed border-[var(--ward-border)] p-10 text-center">
                      <p
                        className={`text-sm font-semibold ${
                          isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                        }`}
                      >
                        Loading analytics charts…
                      </p>
                    </div>
                  }
                >
                  <ChartsTabPanel
                    activity={effectiveActivity}
                    wardNumber={summary.wardNumber}
                    isDark={isDark}
                    showSamplePreview={showSamplePreview}
                    onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
                    variant="ward115"
                    partyTheme={partyTheme}
                  />
                </Suspense>
              ) : (
                <div className="rounded-[3px] border border-dashed border-[var(--ward-border)] p-10 text-center">
                  <p
                    className={`text-sm font-semibold ${
                      isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-secondary)]"
                    }`}
                  >
                    Loading Ward {summary.wardNumber} activity analytics…
                  </p>
                </div>
              )}
            </div>
          );

          const poaTabContent = (
            <div className="w-full">
              <ProofOfAddressTabPanel
                councillorName={displayName}
                municipalityName={summary.municipalityName}
                municipalityId={summary.municipalityId}
                wardNumber={summary.wardNumber}
                suburbs={effectiveActivity?.suburbs ?? []}
                whatsappNumber={whatsappDisplay}
                email={emailDisplay}
                isDark={isDark}
                variant="ward115"
                partyTheme={partyTheme}
              />
            </div>
          );

          return (
            <div className="w-full">
              <Suspense
                fallback={
                  <div
                    className="rounded-[3px] border p-12 text-center"
                    style={{
                      backgroundColor: isDark
                        ? partyTheme.editorial.navy
                        : partyTheme.editorial.ivory,
                      borderColor: partyTheme.editorial.border,
                      color: isDark ? partyTheme.editorial.ivory : partyTheme.editorial.navy,
                    }}
                  >
                    <p className="text-sm font-semibold">
                      Loading {displayName}’s Ward {summary.wardNumber} page…
                    </p>
                  </div>
                }
              >
                <Ward115PersonalPage
                  wardNumber={summary.wardNumber}
                  municipalityId={summary.municipalityId}
                  municipalityName={summary.municipalityName}
                  personName={displayName}
                  roleKind="councillor"
                  partyName={summary.party}
                  partyTheme={partyTheme}
                  suburbs={effectiveActivity?.suburbs}
                  regionName={summary.regionName}
                  mapCenter={effectiveActivity?.mapCenter}
                  whatsappNumber={whatsappDisplay}
                  email={emailDisplay}
                  portraitUrl={avatarSrc ?? undefined}
                  activeView={markView}
                  onSelectView={setMarkView}
                  isDark={isDark}
                  councillorPanel={councillorWorkspaceContent}
                  wardPanel={wardTabContent}
                  chartsPanel={chartsTabContent}
                  poaPanel={poaTabContent}
                />
              </Suspense>
            </div>
          );
        })()}
      </main>
    </div>
  );
}
