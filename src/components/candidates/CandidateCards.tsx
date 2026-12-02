import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  Phone,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import type { CandidateListItem } from "@/lib/electionCandidateDirectory";
import {
  CLAIM_PRICE_ZAR,
  submitShadowCouncillorClaim,
  submitShadowCouncillorReport,
  type ShadowCouncillorClaim,
} from "@/lib/shadowCouncillorClaims";
import { generatePaystackReference, openPaystackCheckout } from "@/lib/paystackClient";
import {
  PartyEmblem,
  getCouncillorInitials,
  getMunicipalityBadge,
  getPartyEditorialStyle,
  getPartyTheme,
} from "@/components/councillor/partyTheme";
import {
  buildOptimisticWardActivity,
  buildSampleWardActivity,
  getLocalWardReports,
  mergeLocalReportsIntoActivity,
  type PublicWardActivityPayload,
} from "@/lib/publicWardActivity";
import {
  preloadChartsPanel,
  preloadWardMapChunk,
  wardActivityQueryOptions,
} from "@/lib/councillorPrefetch";
import { WardTabPanel } from "@/components/councillor/WardTabPanel";
import { ProofOfAddressTabPanel } from "@/components/councillor/ProofOfAddressTabPanel";
import { MunicipalBannerAvatar } from "@/components/councillor/MunicipalBannerPortrait";
import Ward115PersonalPage, {
  type Ward115ViewId,
} from "@/components/councillor/ward115/Experience";
import { useBottomSheetDismiss } from "@/lib/useTouchGestures";
import "@/components/councillor/ward115/ward115.css";

const ChartsTabPanel = lazy(() =>
  import("@/components/councillor/ChartsTabPanel").then((m) => ({ default: m.ChartsTabPanel })),
);

export interface CandidateCardSubject extends CandidateListItem {
  wardNumber: string;
  areas: string | null;
}

function splitCandidateAreas(areas: string | null): { names: string[]; more: number } {
  if (!areas) return { names: [], more: 0 };
  const match = areas.match(/^(.*?)\s*\(\+(\d+)\s*more\)$/);
  const base = match?.[1] ?? areas;
  const more = match?.[2] ? parseInt(match[2], 10) : 0;
  const names = base
    .split(/[/,;•]/)
    .map((s) => s.trim())
    .filter((s) => s && s !== "Area not yet listed");
  return { names, more };
}

function formatWaHref(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/27${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

export function CandidateShortCard({
  candidate,
  municipalityName,
  claim,
  isDark,
  onOpenLongCard,
}: {
  candidate: CandidateCardSubject;
  municipalityName?: string | null | undefined;
  claim: ShadowCouncillorClaim | null;
  isDark: boolean;
  onOpenLongCard: () => void;
}) {
  const theme = getPartyTheme(candidate.party);
  const { names, more } = splitCandidateAreas(candidate.areas);
  const [imgFailed, setImgFailed] = useState(false);

  const areaSummary =
    names.length > 0
      ? `${names.slice(0, 2).join(" • ")}${
          more > 0 || names.length > 2 ? ` (+${more || names.length - 2})` : ""
        }`
      : municipalityName
        ? `${municipalityName} • Ward ${candidate.wardNumber}`
        : `Ward ${candidate.wardNumber} Candidate`;

  const avatarSrc = claim?.photoUrl && !imgFailed ? claim.photoUrl : null;

  return (
    <button
      type="button"
      onClick={onOpenLongCard}
      className={`group text-left flex flex-col h-full w-full rounded-2xl overflow-hidden border transition duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer ${
        isDark
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/50"
          : "bg-white border-[#DFD9CC] text-[#141920] hover:border-[#062820]/40 hover:shadow-md"
      }`}
    >
      {/* Compact Party Banner (same layout as Councillor WardCard) */}
      <div
        className="text-white px-3.5 py-2 flex items-center justify-between gap-2 w-full"
        style={{ background: theme.bannerBg }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {theme.logoImg ? (
            <img
              src={theme.logoImg}
              alt={`${theme.abbrev} Logo`}
              className="h-5 w-auto object-contain shrink-0"
            />
          ) : (
            <PartyEmblem theme={theme} compact />
          )}
          <span className="h-3.5 w-px bg-white/35 shrink-0" />
          <span className="font-display text-[11px] font-extrabold tracking-[0.04em] uppercase whitespace-nowrap tabular-nums">
            WARD {candidate.wardNumber}
          </span>
        </div>
        <span
          className="bg-white px-1.5 py-0.5 -skew-x-12 rounded-[2px] text-[10px] font-black tracking-tight shadow-sm shrink-0 whitespace-nowrap"
          style={{ color: theme.badgeText }}
        >
          LGE 2026
        </span>
      </div>

      {/* Compact Profile Section */}
      <div
        className={`p-3.5 flex items-center gap-3 flex-1 w-full transition-colors ${
          isDark ? "bg-[#0D1422]" : "bg-white"
        }`}
      >
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={candidate.name}
            onError={() => setImgFailed(true)}
            className="size-14 rounded-full object-cover object-top border-2 shrink-0"
            style={{ borderColor: isDark ? theme.darkAccent : theme.accent }}
          />
        ) : (
          <MunicipalBannerAvatar
            municipalityName={municipalityName}
            wardNumber={candidate.wardNumber}
            initials={getCouncillorInitials(candidate.name, candidate.wardNumber)}
            theme={theme}
            sizeClass="size-14"
            borderColor={isDark ? theme.darkAccent : theme.accent}
          />
        )}

        <div className="min-w-0 flex-1">
          <p
            className={`font-display text-[15px] font-bold leading-snug line-clamp-2 ${
              isDark ? "text-white" : "text-[#141920]"
            }`}
          >
            {candidate.name}
          </p>
          <p
            className={`font-body text-[11px] mt-0.5 truncate ${
              isDark ? "text-slate-300" : "text-[#374151]"
            }`}
          >
            {candidate.party}
          </p>
          <p
            className={`font-body text-[10px] mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#6B7280]"
            }`}
          >
            {areaSummary}
          </p>
        </div>
      </div>

      {/* Compact Footer (Clean unboxed metadata + action) */}
      <div
        className={`px-3.5 py-2 border-t w-full flex items-center justify-between gap-2 text-[11px] transition-colors ${
          isDark ? "bg-[#0B0F17]/75 border-white/10" : "bg-[#FAF8F4] border-[#ECE6D9]"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate tabular-nums">
          {claim ? (
            <span
              className={`inline-flex items-center gap-1 font-bold whitespace-nowrap ${
                isDark ? "text-emerald-400" : "text-[#065F46]"
              }`}
            >
              <ShieldCheck className="size-3.5 shrink-0" />
              Claimed
            </span>
          ) : (
            <span
              className={`font-mono font-bold uppercase tracking-wider text-[10px] whitespace-nowrap truncate max-w-[110px] ${
                isDark ? "text-sky-300" : "text-[#062820]"
              }`}
            >
              {theme.abbrev}
            </span>
          )}
          {candidate.age != null && (
            <span className={isDark ? "text-slate-400" : "text-[#6B7280]"}>
              · Age {candidate.age}
            </span>
          )}
        </div>
        <span
          className="font-display text-[11px] font-extrabold whitespace-nowrap group-hover:translate-x-0.5 transition-transform shrink-0"
          style={{ color: isDark ? theme.darkAccent : theme.accent }}
        >
          View Card →
        </span>
      </div>
    </button>
  );
}

export function CandidateListRow({
  candidate,
  municipalityName,
  claim,
  isDark,
  onOpenLongCard,
}: {
  candidate: CandidateCardSubject;
  municipalityName?: string | null | undefined;
  claim: ShadowCouncillorClaim | null;
  isDark: boolean;
  onOpenLongCard: () => void;
}) {
  const theme = getPartyTheme(candidate.party);
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = claim?.photoUrl && !imgFailed ? claim.photoUrl : null;

  return (
    <button
      type="button"
      onClick={onOpenLongCard}
      className={`group text-left w-full min-h-[64px] flex items-center justify-between gap-3 sm:gap-4 rounded-2xl border overflow-hidden transition hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer ${
        isDark
          ? "bg-[#0D1422] border-white/10 text-white hover:border-emerald-400/50"
          : "bg-white border-[#DFD9CC] text-[#141920] hover:border-[#062820]/40 hover:shadow-md"
      }`}
    >
      <div className="min-w-0 flex items-center gap-3 p-3 sm:p-3.5 flex-1">
        <div
          className="w-1.5 self-stretch rounded-full shrink-0"
          style={{ background: theme.bannerBg }}
        />
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={candidate.name}
            onError={() => setImgFailed(true)}
            className="size-11 sm:size-12 rounded-full object-cover object-top border-2 shrink-0"
            style={{ borderColor: isDark ? theme.darkAccent : theme.accent }}
          />
        ) : (
          <MunicipalBannerAvatar
            municipalityName={municipalityName}
            wardNumber={candidate.wardNumber}
            initials={getCouncillorInitials(candidate.name, candidate.wardNumber)}
            theme={theme}
            sizeClass="size-11 sm:size-12"
            borderColor={isDark ? theme.darkAccent : theme.accent}
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span
              className="rounded px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white shrink-0 tabular-nums"
              style={{ background: theme.bannerBg }}
            >
              WARD {candidate.wardNumber}
            </span>
            <p
              className={`font-display text-sm sm:text-[15px] font-bold truncate ${
                isDark ? "text-white" : "text-[#141920]"
              }`}
            >
              {candidate.name}
            </p>
            <span
              className="hidden sm:inline font-mono text-[10px] font-bold uppercase tracking-wider shrink-0"
              style={{ color: isDark ? theme.darkAccent : theme.accent }}
            >
              {theme.abbrev}
            </span>
          </div>
          <p
            className={`font-body text-xs mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#4B5563]"
            }`}
          >
            {candidate.party}
            {candidate.areas
              ? ` · ${candidate.areas}`
              : municipalityName
                ? ` · ${municipalityName}`
                : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-0.5 pr-3 sm:pr-4 shrink-0 tabular-nums">
        {claim ? (
          <span
            className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
              isDark ? "text-emerald-400" : "text-[#065F46]"
            }`}
          >
            <ShieldCheck className="size-3.5" /> Claimed
          </span>
        ) : candidate.age != null ? (
          <span
            className={`hidden sm:inline text-[11px] font-semibold whitespace-nowrap ${
              isDark ? "text-slate-400" : "text-[#6B7280]"
            }`}
          >
            Age {candidate.age}
          </span>
        ) : null}
        <span
          className="font-display text-xs font-extrabold whitespace-nowrap group-hover:translate-x-0.5 transition-transform"
          style={{ color: isDark ? theme.darkAccent : theme.accent }}
        >
          View Card →
        </span>
      </div>
    </button>
  );
}

export function CandidateLongCard({
  candidate,
  municipalitySlug,
  municipalityName,
  claim,
  isDark,
  onClaim,
  onReport,
  showWardBallotButton = true,
  onOpenFullPage,
}: {
  candidate: CandidateCardSubject;
  municipalitySlug: string;
  municipalityName?: string | null | undefined;
  claim: ShadowCouncillorClaim | null;
  isDark: boolean;
  onClaim: () => void;
  onReport: () => void;
  showWardBallotButton?: boolean;
  onOpenFullPage?: (() => void) | undefined;
}) {
  const partyTheme = useMemo(() => getPartyTheme(candidate.party), [candidate.party]);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const wardUrl = useMemo(() => {
    const path = `/candidates/${municipalitySlug}/${candidate.wardNumber}`;
    if (typeof window !== "undefined") return `${window.location.origin}${path}`;
    return `https://civicrewards.co.za${path}`;
  }, [municipalitySlug, candidate.wardNumber]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(wardUrl, {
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
  }, [wardUrl, partyTheme.accent]);

  const wardBadge = `${getMunicipalityBadge(municipalitySlug, municipalityName)} WARD ${candidate.wardNumber}`;
  const { names } = splitCandidateAreas(candidate.areas);
  const areaLabel =
    names.length > 0
      ? names.join(" • ")
      : `${municipalityName ?? municipalitySlug} • 2026 Certified Ballot`;

  const avatarSrc = claim?.photoUrl && !avatarFailed ? claim.photoUrl : null;

  const channelTags = useMemo(() => {
    const tags: string[] = [];
    const seen = new Set<string>();
    for (const area of names) {
      if (tags.length >= 4) break;
      const clean = area
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 10)
        .toUpperCase();
      if (!clean) continue;
      const label = `${candidate.wardNumber}${clean}`;
      if (!seen.has(label)) {
        seen.add(label);
        tags.push(label);
      }
    }
    const defaults = ["GENERAL", "WATER", "POWER", "ROADS"];
    for (const d of defaults) {
      if (tags.length >= 4) break;
      const label = `${candidate.wardNumber}${d}`;
      if (!seen.has(label)) {
        seen.add(label);
        tags.push(label);
      }
    }
    return tags;
  }, [names, candidate.wardNumber]);

  const handleCopyShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(wardUrl).catch(() => {});
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div
      style={getPartyEditorialStyle(partyTheme)}
      className={`rounded-[3px] overflow-hidden border transition-colors ${
        isDark
          ? "bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)] shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
          : "bg-white border-[var(--ward-border)] text-[var(--ward-navy)] shadow-sm"
      }`}
    >
      {/* Top Banner (Party-themed Editorial Header) */}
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
            <span className="ward115-font-mono text-[11px] sm:text-[0.82rem] font-bold tracking-[0.05em] text-white/95">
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
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={candidate.name}
            onError={() => setAvatarFailed(true)}
            className="size-24 rounded-full object-cover object-top border-[3px] shrink-0"
            style={{ borderColor: isDark ? partyTheme.darkAccent : partyTheme.accent }}
          />
        ) : (
          <MunicipalBannerAvatar
            municipalityId={municipalitySlug}
            municipalityName={municipalityName}
            wardNumber={candidate.wardNumber}
            initials={getCouncillorInitials(candidate.name, candidate.wardNumber)}
            theme={partyTheme}
            sizeClass="size-24"
            borderColor={isDark ? partyTheme.darkAccent : partyTheme.accent}
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <h2
              className={`m-0 leading-snug ward115-font-serif text-2xl sm:text-[1.75rem] ${
                isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
              }`}
            >
              {candidate.name}
            </h2>
            {claim && (
              <span
                className={`inline-flex items-center gap-1 rounded-[2px] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide border ${
                  isDark
                    ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35"
                    : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)]"
                }`}
              >
                <ShieldCheck className="size-3" /> Claimed
              </span>
            )}
          </div>

          <p
            className={`m-0 mb-1 text-[0.88rem] leading-snug font-semibold tabular-nums ${
              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-muted)]"
            }`}
          >
            2026 Ward {candidate.wardNumber} Candidate · {candidate.party}
            {candidate.age != null ? ` · Age ${candidate.age}` : ""}
          </p>
          <p
            className={`m-0 mb-3 text-[0.8rem] leading-snug ${
              isDark ? "text-[var(--ward-mist)]/85" : "text-[var(--ward-muted)]"
            }`}
          >
            {areaLabel}
          </p>

          {claim?.bio && (
            <p
              className={`m-0 mb-3 rounded-[2px] px-3 py-2 text-xs leading-relaxed border text-left ${
                isDark
                  ? "bg-[var(--ward-navy)] border-[var(--ward-sapphire)]/35 text-[var(--ward-ivory)]"
                  : "bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)]"
              }`}
            >
              “{claim.bio}”
            </p>
          )}

          {/* Contact & Claim Actions */}
          <div className="flex flex-wrap justify-center sm:justify-start gap-2">
            {claim?.whatsappNumber ? (
              <a
                href={formatWaHref(claim.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className={`max-w-full min-h-[42px] break-words no-underline text-xs font-semibold px-3 py-2 rounded-[2px] border transition active:scale-[0.98] inline-flex items-center gap-1.5 ${
                  isDark
                    ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/30"
                    : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                }`}
              >
                <Phone className="size-3.5 shrink-0" />
                WhatsApp: {claim.whatsappNumber}
              </a>
            ) : !claim ? (
              <button
                type="button"
                onClick={onClaim}
                className={`max-w-full min-h-[42px] text-xs font-semibold px-3 py-2 rounded-[2px] border transition active:scale-[0.98] cursor-pointer inline-flex items-center ${
                  isDark
                    ? "bg-[var(--ward-navy)] text-[var(--ward-sky)] border-[var(--ward-sky)]/35 hover:bg-[var(--ward-sapphire)]/30"
                    : "bg-[var(--ward-ivory)] text-[var(--ward-royal)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                }`}
              >
                WhatsApp: Claim to add
              </button>
            ) : null}

            {claim?.email ? (
              <a
                href={`mailto:${claim.email}`}
                className={`max-w-full min-h-[42px] break-all sm:break-normal no-underline text-xs font-semibold px-3 py-2 rounded-[2px] border transition active:scale-[0.98] inline-flex items-center gap-1.5 ${
                  isDark
                    ? "bg-[var(--ward-navy)] text-[var(--ward-ivory)] border-[var(--ward-sapphire)]/45 hover:bg-[var(--ward-sapphire)]/30"
                    : "bg-[var(--ward-ivory)] text-[var(--ward-navy)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                }`}
              >
                <Mail className="size-3.5 shrink-0" />
                {claim.email}
              </a>
            ) : !claim ? (
              <button
                type="button"
                onClick={onClaim}
                className={`max-w-full min-h-[42px] text-xs font-semibold px-3 py-2 rounded-[2px] border transition active:scale-[0.98] cursor-pointer inline-flex items-center ${
                  isDark
                    ? "bg-[var(--ward-navy)] text-[var(--ward-mist)] border-[var(--ward-sapphire)]/35 hover:bg-[var(--ward-sapphire)]/25"
                    : "bg-[var(--ward-ivory)] text-[var(--ward-muted)] border-[var(--ward-border)] hover:bg-[var(--ward-border)]/45"
                }`}
              >
                Email: Claim to add
              </button>
            ) : null}

            {claim ? (
              <button
                type="button"
                onClick={onReport}
                className={`inline-flex items-center gap-1 min-h-[42px] text-xs font-semibold px-3 py-2 rounded-[2px] border transition active:scale-[0.98] cursor-pointer ${
                  isDark
                    ? "bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20"
                    : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                }`}
              >
                <AlertTriangle className="size-3 shrink-0" /> Not them?
              </button>
            ) : (
              <button
                type="button"
                onClick={onClaim}
                className={`inline-flex items-center gap-1.5 min-h-[42px] text-xs font-extrabold px-3.5 py-2 rounded-[2px] transition active:scale-[0.98] cursor-pointer ${
                  isDark
                    ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                    : "bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)]"
                }`}
              >
                <ShieldCheck className="size-3.5 shrink-0" />
                Claim Profile — R{CLAIM_PRICE_ZAR}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom QR & Ward Channels / Candidate Actions Grid */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 sm:gap-5 p-4 sm:p-5 transition-colors ${
          isDark ? "bg-[var(--ward-navy)]" : "bg-[var(--ward-ivory)]"
        }`}
      >
        <div
          className={`p-3 text-center border flex flex-col items-center justify-center max-w-[220px] sm:max-w-none w-full mx-auto transition-colors rounded-[2px] ${
            isDark
              ? "bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/35"
              : "bg-white border-[var(--ward-border)]"
          }`}
        >
          <span
            className="block w-full text-white font-extrabold text-[0.72rem] py-1 px-2 rounded-[2px] mb-2 tracking-wide ward115-font-mono"
            style={{ backgroundColor: partyTheme.editorial.royal }}
          >
            SCAN TO SHARE
          </span>
          <div className={isDark ? "bg-white p-1.5 rounded-[2px]" : ""}>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Scan to open Ward ${candidate.wardNumber} Candidates`}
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
              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-muted)]"
            }`}
          >
            Point camera to open Ward {candidate.wardNumber} Ballot
          </p>
        </div>

        <div className="min-w-0">
          <h3
            className={`m-0 mb-1.5 ward115-font-serif text-xl sm:text-2xl leading-tight ${
              isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
            }`}
          >
            Ward {candidate.wardNumber} Candidate Card
          </h3>
          <p
            className={`text-[0.8rem] m-0 mb-3 leading-[1.45] ${
              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-muted)]"
            }`}
          >
            1. Certified IEC 2026 Local Government candidate for{" "}
            <strong className={isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"}>
              {municipalityName ?? municipalitySlug}
            </strong>
            .
            <br />
            2. Open your ward service channels, report outages, or claim this profile below:
          </p>

          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
            {onOpenFullPage && (
              <button
                type="button"
                onClick={onOpenFullPage}
                className={`min-[400px]:col-span-2 min-h-[44px] font-semibold text-[0.8rem] py-2.5 px-3 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center gap-1.5 cursor-pointer ward115-font-mono ${
                  isDark
                    ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                    : "bg-[var(--ward-navy)] text-white hover:bg-[var(--ward-royal)]"
                }`}
              >
                <Globe className="size-3.5 shrink-0" />
                <span className="truncate">Open {partyTheme.abbrev} Candidate Site →</span>
              </button>
            )}

            {showWardBallotButton && (
              <Link
                to="/candidates/$municipalitySlug/$wardNumber"
                params={{ municipalitySlug, wardNumber: candidate.wardNumber }}
                className="bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white no-underline font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center gap-1.5 truncate ward115-font-mono"
              >
                <ExternalLink className="size-3.5 shrink-0" />
                <span className="truncate">Ward {candidate.wardNumber} Ballot</span>
              </Link>
            )}

            <Link
              to="/ReportApp"
              className="bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white no-underline font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center truncate ward115-font-mono"
            >
              📱 Report Ward {candidate.wardNumber}
            </Link>

            {channelTags.slice(0, showWardBallotButton ? 2 : 3).map((tag) => (
              <Link
                key={tag}
                to="/ReportApp"
                className="bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white no-underline font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center truncate ward115-font-mono"
              >
                ✈️ {tag}
              </Link>
            ))}

            <button
              type="button"
              onClick={handleCopyShare}
              className="bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center gap-1.5 truncate cursor-pointer ward115-font-mono"
            >
              {copiedLink ? (
                <>
                  <Check className="size-3.5 shrink-0" /> Copied Link
                </>
              ) : (
                <>
                  <Share2 className="size-3.5 shrink-0" /> Share Ward Link
                </>
              )}
            </button>

            {!claim ? (
              <button
                type="button"
                onClick={onClaim}
                className={`font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center gap-1.5 truncate cursor-pointer ward115-font-mono ${
                  isDark
                    ? "bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white"
                    : "bg-[var(--ward-navy)] text-white hover:bg-[var(--ward-royal)]"
                }`}
              >
                <ShieldCheck className="size-3.5 shrink-0" />
                <span className="truncate">Claim Profile (R{CLAIM_PRICE_ZAR})</span>
              </button>
            ) : (
              <Link
                to="/councillor"
                className="bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white no-underline font-semibold text-[0.78rem] min-h-[42px] py-2 px-2.5 rounded-[2px] text-center transition-colors active:scale-[0.98] inline-flex items-center justify-center truncate ward115-font-mono"
              >
                🏛️ Sitting Councillors
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CandidateLongCardModal({
  candidate,
  municipalitySlug,
  municipalityName,
  claim,
  isDark,
  onClose,
  onClaim,
  onReport,
}: {
  candidate: CandidateCardSubject;
  municipalitySlug: string;
  municipalityName?: string | null | undefined;
  claim: ShadowCouncillorClaim | null;
  isDark: boolean;
  onClose: () => void;
  onClaim: () => void;
  onReport: () => void;
}) {
  const [activeView, setActiveView] = useState<Ward115ViewId>("overview");
  const [showSamplePreview, setShowSamplePreview] = useState(false);
  const { sheetStyle, handleProps } = useBottomSheetDismiss({ onClose });

  const partyTheme = useMemo(() => getPartyTheme(candidate.party), [candidate.party]);
  const fallbackSuburbs = useMemo(
    () => splitCandidateAreas(candidate.areas).names,
    [candidate.areas],
  );
  const optimisticActivity = useMemo(
    () =>
      buildOptimisticWardActivity(
        municipalitySlug,
        candidate.wardNumber,
        candidate.areas ?? undefined,
      ),
    [municipalitySlug, candidate.wardNumber, candidate.areas],
  );

  useEffect(() => {
    setActiveView("overview");
    setShowSamplePreview(false);
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      preloadChartsPanel();
      preloadWardMapChunk();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [municipalitySlug, candidate.wardNumber, candidate.id]);

  const activityQuery = useQuery(
    wardActivityQueryOptions(
      municipalitySlug,
      candidate.wardNumber,
      candidate.areas ?? undefined,
      municipalitySlug,
    ),
  );

  const baseActivity = activityQuery.data ?? optimisticActivity;

  const effectiveActivity = useMemo<PublicWardActivityPayload>(() => {
    const base =
      !baseActivity.hasLiveFeed && showSamplePreview
        ? buildSampleWardActivity(baseActivity)
        : baseActivity;
    const localReports = getLocalWardReports(base.municipalityId, candidate.wardNumber);
    return mergeLocalReportsIntoActivity(base, localReports);
  }, [baseActivity, showSamplePreview, candidate.wardNumber]);

  const candidateCardPanel = (
    <CandidateLongCard
      candidate={candidate}
      municipalitySlug={municipalitySlug}
      municipalityName={municipalityName}
      claim={claim}
      isDark={isDark}
      onClaim={onClaim}
      onReport={onReport}
      showWardBallotButton={true}
    />
  );

  const wardTabPanel = (
    <WardTabPanel
      activity={effectiveActivity}
      municipalityName={municipalityName ?? municipalitySlug}
      wardNumber={candidate.wardNumber}
      isDark={isDark}
      showSamplePreview={showSamplePreview}
      onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
      variant="ward115"
      partyTheme={partyTheme}
    />
  );

  const chartsTabPanel = (
    <Suspense
      fallback={
        <div className="rounded-[3px] border border-dashed border-[var(--ward-border)] p-10 text-center">
          <p
            className={`text-sm font-semibold ${
              isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-muted)]"
            }`}
          >
            Loading Ward {candidate.wardNumber} charts…
          </p>
        </div>
      }
    >
      <ChartsTabPanel
        activity={effectiveActivity}
        wardNumber={candidate.wardNumber}
        isDark={isDark}
        showSamplePreview={showSamplePreview}
        onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
        variant="ward115"
        partyTheme={partyTheme}
      />
    </Suspense>
  );

  const poaTabPanel = (
    <ProofOfAddressTabPanel
      councillorName={candidate.name}
      municipalityName={municipalityName ?? municipalitySlug}
      municipalityId={effectiveActivity?.municipalityId ?? municipalitySlug}
      wardNumber={candidate.wardNumber}
      suburbs={effectiveActivity?.suburbs ?? fallbackSuburbs}
      whatsappNumber={claim?.whatsappNumber ?? null}
      email={claim?.email ?? null}
      isDark={isDark}
      variant="ward115"
      partyTheme={partyTheme}
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center overflow-hidden bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{ ...getPartyEditorialStyle(partyTheme), ...sheetStyle }}
        className="relative w-full max-w-6xl max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-[4px] space-y-2.5 pt-2 sm:pt-0 px-2 sm:px-0 safe-bottom-pb mobile-sheet-enter"
      >
        <div
          {...handleProps}
          className="sm:hidden flex justify-center py-2 touch-none"
          aria-hidden="true"
        >
          <span className="h-1.5 w-12 rounded-full bg-white/45" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Link
              to="/candidates/$municipalitySlug/$wardNumber"
              params={{ municipalitySlug, wardNumber: candidate.wardNumber }}
              className="inline-flex items-center gap-1.5 rounded-[2px] bg-white/95 text-slate-900 min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-bold shadow-md hover:bg-white transition active:scale-[0.98] min-w-0 max-w-full"
            >
              <ExternalLink className="size-3.5 shrink-0" />
              <span className="truncate">All Ward {candidate.wardNumber} Candidates</span>
            </Link>
            <span
              className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-2 sm:py-1.5 text-[11px] font-extrabold text-white shadow-md ward115-font-mono"
              style={{ background: partyTheme.bannerBg }}
            >
              {partyTheme.abbrev} · {claim ? "CLAIMED SHADOW COUNCILLOR" : "2026 CANDIDATE"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!claim && (
              <button
                type="button"
                onClick={onClaim}
                className="inline-flex items-center gap-1.5 rounded-[2px] bg-[var(--ward-royal)] hover:bg-[var(--ward-sapphire)] text-white min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-bold shadow-md transition active:scale-[0.98] cursor-pointer"
              >
                <ShieldCheck className="size-3.5" />
                Claim Profile
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close candidate page"
              className="inline-flex items-center gap-1 rounded-[2px] bg-white/95 text-slate-900 min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-bold shadow-md hover:bg-white transition active:scale-[0.98] cursor-pointer shrink-0"
            >
              <X className="size-4" />
              Close
            </button>
          </div>
        </div>

        <Ward115PersonalPage
          wardNumber={candidate.wardNumber}
          municipalityId={effectiveActivity.municipalityId}
          municipalityName={municipalityName ?? municipalitySlug}
          personName={candidate.name}
          roleKind="candidate"
          partyName={candidate.party}
          partyTheme={partyTheme}
          suburbs={
            effectiveActivity.suburbs.length > 0 ? effectiveActivity.suburbs : fallbackSuburbs
          }
          regionName={candidate.areas}
          mapCenter={effectiveActivity.mapCenter}
          whatsappNumber={claim?.whatsappNumber ?? null}
          email={claim?.email ?? null}
          bio={claim?.bio ?? null}
          claimed={Boolean(claim)}
          portraitUrl={claim?.photoUrl ?? undefined}
          activeView={activeView}
          onSelectView={setActiveView}
          isDark={isDark}
          onClaim={onClaim}
          councillorPanel={candidateCardPanel}
          wardPanel={wardTabPanel}
          chartsPanel={chartsTabPanel}
          poaPanel={poaTabPanel}
        />
      </div>
    </div>
  );
}

export function ClaimModal({
  candidate,
  isDark,
  onClose,
  onClaimed,
}: {
  candidate: CandidateListItem;
  isDark: boolean;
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
  const { sheetStyle, handleProps } = useBottomSheetDismiss({ onClose });

  const editUrl =
    editToken && typeof window !== "undefined"
      ? `${window.location.origin}/candidates/claim/${editToken}`
      : "";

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

  const modalShellClass = isDark
    ? "bg-[#0D1422] border-white/15 text-white shadow-2xl"
    : "bg-white border-[#DFD9CC] text-[#141920] shadow-2xl";
  const labelClass = isDark ? "text-slate-400" : "text-[#4B5563]";
  const inputClass = isDark
    ? "border-white/15 bg-[#0B0F17] text-white placeholder:text-slate-500 focus:ring-emerald-400"
    : "border-[#DFD9CC] bg-[#FAF8F4] text-[#141920] placeholder:text-[#6B7280] focus:ring-[#065F46]";

  if (editToken) {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center overflow-hidden bg-black/65 backdrop-blur-sm p-0 sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          style={sheetStyle}
          className={`relative w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl border p-5 sm:p-6 safe-bottom-pb mobile-sheet-enter text-center ${modalShellClass}`}
        >
          <div
            {...handleProps}
            className="sm:hidden flex justify-center -mt-2 mb-3 py-2 touch-none"
            aria-hidden="true"
          >
            <span className="h-1.5 w-11 rounded-full bg-current/25" />
          </div>
          <ShieldCheck
            className={`size-8 mx-auto mb-3 ${isDark ? "text-[#C6FF3D]" : "text-brand"}`}
          />
          <h2
            className={`font-display font-extrabold text-lg ${isDark ? "text-white" : "text-ink"}`}
          >
            You're claimed!
          </h2>
          <p className={`text-xs mt-1.5 ${isDark ? "text-slate-300" : "text-ink/70"}`}>
            Your Shadow Councillor profile is live on this ward's page.
          </p>
          <p className={`text-xs mt-4 ${isDark ? "text-slate-400" : "text-ink/60"}`}>
            Save this link — it's the only way to edit your profile later. We can't recover it if
            you lose it.
          </p>
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2 ${
              isDark ? "bg-[#0d1117] border-slate-800" : "bg-cream border-ink/15"
            }`}
          >
            <code
              className={`min-w-0 flex-1 text-left text-xs truncate ${
                isDark ? "text-slate-300" : "text-ink"
              }`}
            >
              {editUrl}
            </code>
            <button
              type="button"
              aria-label="Copy edit link"
              onClick={() => {
                navigator.clipboard.writeText(editUrl);
                setCopied(true);
              }}
              className={`shrink-0 grid size-10 place-items-center rounded-lg transition active:scale-95 cursor-pointer ${
                isDark ? "text-slate-400 hover:text-white" : "text-ink/60 hover:text-ink"
              }`}
            >
              {copied ? (
                <Check className={`size-4 ${isDark ? "text-[#C6FF3D]" : "text-brand"}`} />
              ) : (
                <Copy className="size-4" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-full mt-5 min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-bold transition active:scale-[0.98] cursor-pointer ${
              isDark
                ? "bg-[#C6FF3D] text-[#0a0a0a] hover:brightness-95"
                : "bg-brand text-white hover:bg-brand-deep"
            }`}
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center overflow-hidden bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={sheetStyle}
        className={`relative w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl border p-5 sm:p-6 safe-bottom-pb mobile-sheet-enter ${modalShellClass}`}
      >
        <div
          {...handleProps}
          className="sm:hidden flex justify-center -mt-2 mb-2 py-2 touch-none"
          aria-hidden="true"
        >
          <span className="h-1.5 w-11 rounded-full bg-current/25" />
        </div>
        <button
          type="button"
          aria-label="Close claim dialog"
          onClick={onClose}
          className={`absolute top-3 right-3 grid size-10 place-items-center rounded-xl transition active:scale-95 cursor-pointer ${
            isDark
              ? "text-slate-400 hover:text-white hover:bg-white/5"
              : "text-ink/50 hover:text-ink hover:bg-black/5"
          }`}
        >
          <X className="size-5" />
        </button>

        <h2
          className={`font-display font-extrabold text-lg pr-8 ${isDark ? "text-white" : "text-ink"}`}
        >
          Claim your Shadow Councillor profile
        </h2>
        <p className={`text-xs mt-1 font-semibold ${isDark ? "text-slate-300" : "text-ink/75"}`}>
          {candidate.name} · {candidate.party}
        </p>
        <p
          className={`text-xs mt-2.5 leading-relaxed ${isDark ? "text-slate-400" : "text-ink/65"}`}
        >
          R{CLAIM_PRICE_ZAR} once-off. Your profile goes live on your ward's candidate page right
          after payment. Only one person can claim a profile — first paid claim wins.
        </p>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label
              className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
            >
              Email (for your receipt)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
            />
          </div>
          <div>
            <label
              className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
            >
              WhatsApp number (optional, shown publicly)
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
              Short pitch to voters (optional)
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
              Photo URL (optional)
            </label>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
              className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
            />
          </div>

          <label className="flex items-start gap-2.5 mt-1 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={attestationConfirmed}
              onChange={(e) => setAttestationConfirmed(e.target.checked)}
              className="mt-0.5 size-5 sm:size-4 shrink-0 accent-emerald-500"
            />
            <span
              className={`text-xs sm:text-[11px] leading-snug ${isDark ? "text-slate-400" : "text-ink/70"}`}
            >
              I confirm I am {candidate.name}, or their authorized agent, standing in this ward's
              2026 election. I understand a false claim is fraud, will be removed on report, and
              won't be refunded.
            </span>
          </label>
        </div>

        {error && <p className="text-xs font-semibold text-rose-500 mt-3">{error}</p>}

        <button
          type="button"
          onClick={handlePay}
          disabled={submitting || !attestationConfirmed}
          className={`w-full mt-5 min-h-[46px] rounded-xl px-5 py-2.5 font-display text-sm font-bold transition active:scale-[0.98] disabled:opacity-40 cursor-pointer tabular-nums ${
            isDark
              ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
              : "bg-[#062820] text-white hover:bg-[#065F46]"
          }`}
        >
          {submitting ? "Processing…" : `Pay R${CLAIM_PRICE_ZAR} with card`}
        </button>
      </div>
    </div>
  );
}

export function ReportModal({
  candidate,
  isDark,
  onClose,
}: {
  candidate: CandidateListItem;
  isDark: boolean;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { sheetStyle, handleProps } = useBottomSheetDismiss({ onClose });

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

  const modalShellClass = isDark
    ? "bg-[#0D1422] border-white/15 text-white shadow-2xl"
    : "bg-white border-[#DFD9CC] text-[#141920] shadow-2xl";
  const labelClass = isDark ? "text-slate-400" : "text-[#4B5563]";
  const inputClass = isDark
    ? "border-white/15 bg-[#0B0F17] text-white placeholder:text-slate-500 focus:ring-emerald-400"
    : "border-[#DFD9CC] bg-[#FAF8F4] text-[#141920] placeholder:text-[#6B7280] focus:ring-[#065F46]";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center overflow-hidden bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={sheetStyle}
        className={`relative w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl border p-5 sm:p-6 safe-bottom-pb mobile-sheet-enter ${modalShellClass}`}
      >
        <div
          {...handleProps}
          className="sm:hidden flex justify-center -mt-2 mb-2 py-2 touch-none"
          aria-hidden="true"
        >
          <span className="h-1.5 w-11 rounded-full bg-current/25" />
        </div>
        <button
          type="button"
          aria-label="Close report dialog"
          onClick={onClose}
          className={`absolute top-3 right-3 grid size-10 place-items-center rounded-xl transition active:scale-95 cursor-pointer ${
            isDark
              ? "text-slate-400 hover:text-white hover:bg-white/5"
              : "text-ink/50 hover:text-ink hover:bg-black/5"
          }`}
        >
          <X className="size-5" />
        </button>

        {sent ? (
          <>
            <Check className={`size-8 mx-auto mb-3 ${isDark ? "text-[#C6FF3D]" : "text-brand"}`} />
            <h2
              className={`font-display font-extrabold text-lg text-center ${
                isDark ? "text-white" : "text-ink"
              }`}
            >
              Report sent
            </h2>
            <p
              className={`text-xs mt-1.5 text-center ${isDark ? "text-slate-400" : "text-ink/70"}`}
            >
              Thanks — this will be reviewed.
            </p>
            <button
              type="button"
              onClick={onClose}
              className={`w-full mt-5 min-h-[46px] rounded-xl px-5 py-2.5 font-display text-sm font-bold transition active:scale-[0.98] cursor-pointer ${
                isDark
                  ? "bg-[#C6FF3D] text-[#0a0a0a] hover:brightness-95"
                  : "bg-brand text-white hover:bg-brand-deep"
              }`}
            >
              Close
            </button>
          </>
        ) : (
          <>
            <h2
              className={`font-display font-extrabold text-lg pr-8 ${
                isDark ? "text-white" : "text-ink"
              }`}
            >
              Report this profile
            </h2>
            <p
              className={`text-xs mt-1 font-semibold ${isDark ? "text-slate-300" : "text-ink/75"}`}
            >
              {candidate.name} · {candidate.party}
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  What's wrong with this profile?
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. I am the real candidate and didn't claim this"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
              <div>
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wide mb-1 ${labelClass}`}
                >
                  Your email (optional, so we can follow up)
                </label>
                <input
                  type="email"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-rose-500 mt-3">{error}</p>}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full mt-5 min-h-[46px] rounded-xl px-5 py-2.5 font-display text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-60 bg-rose-600 hover:bg-rose-500 cursor-pointer"
            >
              {submitting ? "Sending…" : "Send report"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
