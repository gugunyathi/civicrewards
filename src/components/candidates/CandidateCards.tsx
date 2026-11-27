import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import QRCode from "qrcode";
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FileCheck2,
  Mail,
  Map as MapIcon,
  Phone,
  Share2,
  ShieldCheck,
  User,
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
  getPartyTheme,
} from "@/components/councillor/partyTheme";
import {
  buildSampleWardActivity,
  getLocalWardReports,
  getPublicWardActivity,
  mergeLocalReportsIntoActivity,
  type PublicWardActivityPayload,
} from "@/lib/publicWardActivity";
import { WardTabPanel } from "@/components/councillor/WardTabPanel";
import { ProofOfAddressTabPanel } from "@/components/councillor/ProofOfAddressTabPanel";

const ChartsTabPanel = lazy(() =>
  import("@/components/councillor/ChartsTabPanel").then((m) => ({ default: m.ChartsTabPanel })),
);

type ModalCardTab = "councillor" | "ward" | "charts" | "poa";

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
      className={`group text-left flex flex-col h-full w-full rounded-2xl overflow-hidden border transition duration-200 hover:-translate-y-0.5 cursor-pointer ${
        isDark
          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_8px_22px_rgba(0,0,0,0.45)] hover:border-slate-500/80 hover:shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
          : "bg-white border-ink/10 text-[#0f172a] shadow-[0_8px_22px_-10px_rgba(42,50,56,0.22)] hover:shadow-[0_16px_30px_-10px_rgba(42,50,56,0.3)]"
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
          <span className="font-display text-[11px] font-extrabold tracking-[0.04em] uppercase whitespace-nowrap">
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
          isDark ? "bg-[#161b22]" : "bg-white"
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
          <div
            className="size-14 rounded-full border-2 text-white flex flex-col items-center justify-center shrink-0 shadow-inner"
            style={{
              borderColor: isDark ? theme.darkAccent : theme.accent,
              background: theme.bannerBg,
            }}
          >
            <User className="size-4 text-white/85" />
            <span className="text-[9px] font-extrabold tracking-wider text-white/95 leading-none mt-0.5">
              {getCouncillorInitials(candidate.name, candidate.wardNumber)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p
            className={`font-display text-[15px] font-bold leading-snug line-clamp-2 ${
              isDark ? "text-white" : "text-[#0f172a]"
            }`}
          >
            {candidate.name}
          </p>
          <p
            className={`font-body text-[11px] mt-0.5 truncate ${
              isDark ? "text-slate-300" : "text-[#334155]"
            }`}
          >
            {candidate.party}
          </p>
          <p
            className={`font-body text-[10px] mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#64748b]"
            }`}
          >
            {areaSummary}
          </p>
        </div>
      </div>

      {/* Compact Footer */}
      <div
        className={`px-3.5 py-2 border-t w-full flex items-center justify-between gap-2 text-[10px] transition-colors ${
          isDark ? "bg-[#0f1723] border-slate-800" : "bg-[#f8fafc] border-[#f1f5f9]"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {claim ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full font-semibold px-2 py-0.5 whitespace-nowrap ${
                isDark
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                  : "bg-[#dcfce7] text-[#166534]"
              }`}
            >
              <ShieldCheck className="size-3 shrink-0" />
              Claimed
            </span>
          ) : (
            <span
              className={`rounded-full font-semibold px-2 py-0.5 whitespace-nowrap truncate max-w-[110px] ${
                isDark
                  ? "bg-slate-800 text-sky-300 border border-slate-700"
                  : "bg-[#eff6ff] text-[#1d4ed8]"
              }`}
            >
              {theme.abbrev}
            </span>
          )}
          {candidate.age != null && (
            <span
              className={`rounded-full font-semibold px-2 py-0.5 whitespace-nowrap ${
                isDark ? "bg-slate-800/80 text-slate-300" : "bg-slate-100 text-slate-700"
              }`}
            >
              Age {candidate.age}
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
      className={`group text-left w-full flex items-center justify-between gap-3 sm:gap-4 rounded-2xl border overflow-hidden transition hover:-translate-y-0.5 cursor-pointer ${
        isDark
          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-md hover:border-slate-500/80 hover:shadow-lg"
          : "bg-white border-ink/10 text-[#0f172a] shadow-[0_6px_16px_-10px_rgba(42,50,56,0.2)] hover:shadow-[0_12px_24px_-10px_rgba(42,50,56,0.28)]"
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
          <div
            className="size-11 sm:size-12 rounded-full border-2 text-white flex flex-col items-center justify-center shrink-0"
            style={{
              borderColor: isDark ? theme.darkAccent : theme.accent,
              background: theme.bannerBg,
            }}
          >
            <User className="size-3.5 text-white/85" />
            <span className="text-[9px] font-extrabold leading-none mt-0.5">
              {getCouncillorInitials(candidate.name, candidate.wardNumber)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span
              className="rounded px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white shrink-0"
              style={{ background: theme.bannerBg }}
            >
              WARD {candidate.wardNumber}
            </span>
            <p
              className={`font-display text-sm sm:text-[15px] font-bold truncate ${
                isDark ? "text-white" : "text-[#0f172a]"
              }`}
            >
              {candidate.name}
            </p>
            <span
              className="hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-black border shrink-0"
              style={{
                color: isDark ? theme.darkAccent : theme.accent,
                borderColor: `${isDark ? theme.darkAccent : theme.accent}44`,
                background: isDark ? "#0f1723" : "#f8fafc",
              }}
            >
              {theme.abbrev}
            </span>
          </div>
          <p
            className={`font-body text-xs mt-0.5 truncate ${
              isDark ? "text-slate-400" : "text-[#475569]"
            }`}
          >
            {candidate.party}
            {candidate.areas
              ? ` • ${candidate.areas}`
              : municipalityName
                ? ` • ${municipalityName}`
                : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 pr-3 sm:pr-4 shrink-0">
        {claim ? (
          <span
            className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
              isDark
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                : "bg-[#dcfce7] text-[#166534]"
            }`}
          >
            <ShieldCheck className="size-3" /> Claimed
          </span>
        ) : candidate.age != null ? (
          <span
            className={`hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
              isDark ? "bg-slate-800 text-slate-300" : "bg-[#f1f5f9] text-[#475569]"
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
}: {
  candidate: CandidateCardSubject;
  municipalitySlug: string;
  municipalityName?: string | null | undefined;
  claim: ShadowCouncillorClaim | null;
  isDark: boolean;
  onClaim: () => void;
  onReport: () => void;
  showWardBallotButton?: boolean;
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
      className={`rounded-2xl overflow-hidden border transition-colors ${
        isDark
          ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
          : "bg-white border-[#e2e8f0] text-[#0f172a] shadow-[0_10px_25px_rgba(13,43,86,0.12)]"
      }`}
    >
      {/* Top Banner (Exact Match to Councillor Card Template) */}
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
            <span className="font-display text-[11px] sm:text-[0.82rem] font-bold tracking-[0.05em] text-white/95">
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
          isDark ? "bg-[#161b22] border-slate-800" : "bg-white border-[#f1f5f9]"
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
          <div
            aria-label={`${candidate.name} portrait placeholder`}
            className="size-24 rounded-full border-[3px] text-white flex flex-col items-center justify-center shrink-0 shadow-inner relative overflow-hidden"
            style={{
              borderColor: isDark ? partyTheme.darkAccent : partyTheme.accent,
              background: partyTheme.bannerBg,
            }}
          >
            <User className="size-7 text-white/80" />
            <span className="text-[11px] font-extrabold tracking-wider text-white/95 mt-0.5">
              {getCouncillorInitials(candidate.name, candidate.wardNumber)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <h2
              className={`font-display m-0 text-[1.25rem] sm:text-[1.45rem] font-extrabold leading-snug ${
                isDark ? "text-white" : "text-[#0f172a]"
              }`}
            >
              {candidate.name}
            </h2>
            {claim && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                  isDark
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-[#dcfce7] text-[#166534]"
                }`}
              >
                <ShieldCheck className="size-3" /> Claimed
              </span>
            )}
          </div>

          <p
            className={`m-0 mb-1.5 text-[0.88rem] leading-snug font-semibold ${
              isDark ? "text-slate-200" : "text-[#334155]"
            }`}
          >
            2026 Ward {candidate.wardNumber} Candidate • {candidate.party}
            {candidate.age != null ? ` • Age ${candidate.age}` : ""}
          </p>
          <p
            className={`m-0 mb-3 text-[0.8rem] leading-snug ${
              isDark ? "text-slate-400" : "text-[#64748b]"
            }`}
          >
            {areaLabel}
          </p>

          {claim?.bio && (
            <p
              className={`m-0 mb-3 rounded-xl px-3 py-2 text-xs leading-relaxed border text-left ${
                isDark
                  ? "bg-[#0f1723] border-slate-800 text-slate-200"
                  : "bg-[#f8fafc] border-[#e2e8f0] text-[#334155]"
              }`}
            >
              “{claim.bio}”
            </p>
          )}

          {/* Contact & Claim Pills */}
          <div className="flex flex-wrap justify-center sm:justify-start gap-2">
            {claim?.whatsappNumber ? (
              <a
                href={formatWaHref(claim.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className={`max-w-full break-words no-underline text-xs sm:text-[0.8rem] font-semibold px-3 py-1.5 rounded-full transition inline-flex items-center gap-1.5 ${
                  isDark
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                    : "bg-[#dcfce7] text-[#166534] hover:bg-[#bbf7d0]"
                }`}
              >
                <Phone className="size-3.5 shrink-0" />
                WhatsApp: {claim.whatsappNumber}
              </a>
            ) : !claim ? (
              <button
                type="button"
                onClick={onClaim}
                className={`max-w-full text-xs sm:text-[0.8rem] font-semibold px-3 py-1.5 rounded-full transition cursor-pointer ${
                  isDark
                    ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/20"
                    : "bg-[#dcfce7]/75 text-[#166534] hover:bg-[#dcfce7]"
                }`}
              >
                WhatsApp: Claim to add
              </button>
            ) : null}

            {claim?.email ? (
              <a
                href={`mailto:${claim.email}`}
                className={`max-w-full break-all sm:break-normal no-underline text-xs sm:text-[0.8rem] font-semibold px-3 py-1.5 rounded-full transition inline-flex items-center gap-1.5 ${
                  isDark
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25"
                    : "bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe]"
                }`}
              >
                <Mail className="size-3.5 shrink-0" />
                {claim.email}
              </a>
            ) : !claim ? (
              <button
                type="button"
                onClick={onClaim}
                className={`max-w-full text-xs sm:text-[0.8rem] font-semibold px-3 py-1.5 rounded-full transition cursor-pointer ${
                  isDark
                    ? "bg-sky-500/10 text-sky-300 border border-sky-500/25 hover:bg-sky-500/20"
                    : "bg-[#eff6ff]/80 text-[#1d4ed8] hover:bg-[#eff6ff]"
                }`}
              >
                Email: Claim to add
              </button>
            ) : null}

            {claim ? (
              <button
                type="button"
                onClick={onReport}
                className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full transition cursor-pointer ${
                  isDark
                    ? "bg-rose-500/10 text-rose-300 border border-rose-500/25 hover:bg-rose-500/20"
                    : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <AlertTriangle className="size-3" /> Not them?
              </button>
            ) : (
              <button
                type="button"
                onClick={onClaim}
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                  isDark
                    ? "bg-[#C6FF3D] text-[#0a0a0a] hover:brightness-95"
                    : "bg-gold text-ink hover:brightness-105 shadow-xs"
                }`}
              >
                <ShieldCheck className="size-3.5" />
                Claim Profile — R{CLAIM_PRICE_ZAR}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom QR & Ward Channels / Candidate Actions Grid */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 sm:gap-5 p-4 sm:p-5 transition-colors ${
          isDark ? "bg-[#0f1723]" : "bg-[#f8fafc]"
        }`}
      >
        <div
          className={`p-3 rounded-[12px] text-center border flex flex-col items-center justify-center max-w-[220px] sm:max-w-none w-full mx-auto transition-colors ${
            isDark ? "bg-[#161b22] border-slate-700/80" : "bg-white border-[#e2e8f0]"
          }`}
        >
          <span className="block w-full bg-[#e11d48] text-white font-extrabold text-[0.75rem] py-1 px-2 rounded-[6px] mb-2 tracking-wide">
            SCAN TO SHARE
          </span>
          <div className={isDark ? "bg-white p-1.5 rounded-lg" : ""}>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Scan to open Ward ${candidate.wardNumber} Candidates`}
                className="size-[130px] object-contain mx-auto"
              />
            ) : (
              <div className="size-[130px] mx-auto rounded-lg bg-[#f1f5f9] flex items-center justify-center text-xs font-semibold text-[#64748b]">
                QR Loading…
              </div>
            )}
          </div>
          <p
            className={`text-[0.72rem] mt-1.5 mb-0 leading-snug ${
              isDark ? "text-slate-300" : "text-[#64748b]"
            }`}
          >
            Point camera to open Ward {candidate.wardNumber} Ballot
          </p>
        </div>

        <div className="min-w-0">
          <h3
            className="font-display m-0 mb-1.5 text-[1.05rem] sm:text-[1.1rem] font-extrabold"
            style={{ color: isDark ? partyTheme.darkAccent : partyTheme.accent }}
          >
            Ward {candidate.wardNumber} Candidate Card
          </h3>
          <p
            className={`text-[0.8rem] m-0 mb-3 leading-[1.4] ${
              isDark ? "text-slate-300" : "text-[#475569]"
            }`}
          >
            1. Certified IEC 2026 Local Government candidate for{" "}
            <strong className={isDark ? "text-white" : "text-ink"}>
              {municipalityName ?? municipalitySlug}
            </strong>
            .
            <br />
            2. Open your ward service channels, report outages, or claim this profile below:
          </p>

          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
            {showWardBallotButton && (
              <Link
                to="/candidates/$municipalitySlug/$wardNumber"
                params={{ municipalitySlug, wardNumber: candidate.wardNumber }}
                className="bg-[#0088cc] hover:bg-[#006699] text-white no-underline font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors inline-flex items-center justify-center gap-1.5 truncate"
              >
                <ExternalLink className="size-3.5 shrink-0" />
                Ward {candidate.wardNumber} Ballot
              </Link>
            )}

            <Link
              to="/ReportApp"
              className="bg-[#0088cc] hover:bg-[#006699] text-white no-underline font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors block truncate"
            >
              📱 Report Ward {candidate.wardNumber}
            </Link>

            {channelTags.slice(0, showWardBallotButton ? 2 : 3).map((tag) => (
              <Link
                key={tag}
                to="/ReportApp"
                className="bg-[#0088cc] hover:bg-[#006699] text-white no-underline font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors block truncate"
              >
                ✈️ {tag}
              </Link>
            ))}

            <button
              type="button"
              onClick={handleCopyShare}
              className="bg-[#0088cc] hover:bg-[#006699] text-white font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors inline-flex items-center justify-center gap-1.5 truncate cursor-pointer"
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
                className="bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors inline-flex items-center justify-center gap-1.5 truncate cursor-pointer"
              >
                <ShieldCheck className="size-3.5 shrink-0" />
                Claim Profile (R{CLAIM_PRICE_ZAR})
              </button>
            ) : (
              <Link
                to="/councillor"
                className="bg-[#0088cc] hover:bg-[#006699] text-white no-underline font-semibold text-[0.8rem] py-2 px-2.5 rounded-[8px] text-center transition-colors block truncate"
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
  const [activeTab, setActiveTab] = useState<ModalCardTab>("councillor");
  const [activity, setActivity] = useState<PublicWardActivityPayload | null>(null);
  const [showSamplePreview, setShowSamplePreview] = useState(false);

  useEffect(() => {
    setActiveTab("councillor");
    setShowSamplePreview(false);
    setActivity(null);
    getPublicWardActivity({
      data: {
        municipalityId: municipalitySlug,
        municipalitySlug,
        wardNumber: candidate.wardNumber,
        ...(candidate.areas ? { regionName: candidate.areas } : {}),
      },
    })
      .then(setActivity)
      .catch(() => setActivity(null));
  }, [municipalitySlug, candidate.wardNumber, candidate.areas]);

  const effectiveActivity = useMemo<PublicWardActivityPayload | null>(() => {
    if (!activity) return null;
    const base =
      !activity.hasLiveFeed && showSamplePreview ? buildSampleWardActivity(activity) : activity;
    const localReports = getLocalWardReports(activity.municipalityId, candidate.wardNumber);
    return mergeLocalReportsIntoActivity(base, localReports);
  }, [activity, showSamplePreview, candidate.wardNumber]);

  const modalMaxWidth = activeTab === "councillor" ? "max-w-[700px]" : "max-w-4xl";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full ${modalMaxWidth} max-h-[92dvh] overflow-y-auto rounded-2xl space-y-3 transition-all`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <Link
            to="/candidates/$municipalitySlug/$wardNumber"
            params={{ municipalitySlug, wardNumber: candidate.wardNumber }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 text-slate-900 px-3 py-1.5 text-xs font-bold shadow-md hover:bg-white transition min-w-0 max-w-full"
          >
            <ExternalLink className="size-3.5 shrink-0" />
            <span className="truncate">All Ward {candidate.wardNumber} Candidates</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate card"
            className="inline-flex items-center gap-1 rounded-xl bg-white/95 text-slate-900 px-3 py-1.5 text-xs font-bold shadow-md hover:bg-white transition cursor-pointer shrink-0"
          >
            <X className="size-4" />
            Close
          </button>
        </div>

        {/* 4-Tab Bar Above Card */}
        <nav
          aria-label="Candidate Card Sections"
          className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl p-1.5 border ${
            isDark
              ? "bg-[#161b22] border-slate-800"
              : "bg-white border-ink/10 shadow-[0_8px_22px_-12px_rgba(42,50,56,0.25)]"
          }`}
        >
          {(
            [
              { id: "councillor", label: "Councillor", icon: User },
              { id: "ward", label: "Ward", icon: MapIcon },
              { id: "charts", label: "Charts", icon: BarChart3 },
              { id: "poa", label: "Proof Of Address", icon: FileCheck2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl px-1.5 sm:px-2.5 py-2 font-display text-[11px] sm:text-[13px] font-bold transition min-w-0 cursor-pointer ${
                  active
                    ? isDark
                      ? "bg-emerald-500 text-slate-950 shadow-xs"
                      : "bg-brand text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)]"
                    : isDark
                      ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                      : "text-ink/75 hover:bg-mint/60 hover:text-brand-deep"
                }`}
              >
                <Icon className="size-3.5 sm:size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === "councillor" && (
          <CandidateLongCard
            candidate={candidate}
            municipalitySlug={municipalitySlug}
            municipalityName={municipalityName}
            claim={claim}
            isDark={isDark}
            onClaim={onClaim}
            onReport={onReport}
          />
        )}

        {activeTab === "ward" && (
          <div
            className={`rounded-2xl p-3 sm:p-4 border ${
              isDark ? "bg-[#0d1117] border-slate-800" : "bg-cream border-ink/10"
            }`}
          >
            {effectiveActivity ? (
              <WardTabPanel
                activity={effectiveActivity}
                municipalityName={municipalityName ?? municipalitySlug}
                wardNumber={candidate.wardNumber}
                isDark={isDark}
                showSamplePreview={showSamplePreview}
                onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
              />
            ) : (
              <p className="py-8 text-center text-xs font-semibold text-slate-400">
                Loading Ward {candidate.wardNumber} map, suburbs &amp; timeline…
              </p>
            )}
          </div>
        )}

        {activeTab === "charts" && (
          <div
            className={`rounded-2xl p-3 sm:p-4 border ${
              isDark ? "bg-[#0d1117] border-slate-800" : "bg-cream border-ink/10"
            }`}
          >
            {effectiveActivity ? (
              <Suspense
                fallback={
                  <p className="py-8 text-center text-xs font-semibold text-slate-400">
                    Loading Ward {candidate.wardNumber} charts…
                  </p>
                }
              >
                <ChartsTabPanel
                  activity={effectiveActivity}
                  wardNumber={candidate.wardNumber}
                  isDark={isDark}
                  showSamplePreview={showSamplePreview}
                  onToggleSamplePreview={() => setShowSamplePreview((v) => !v)}
                />
              </Suspense>
            ) : (
              <p className="py-8 text-center text-xs font-semibold text-slate-400">
                Loading Ward {candidate.wardNumber} charts…
              </p>
            )}
          </div>
        )}

        {activeTab === "poa" && (
          <div
            className={`rounded-2xl p-3 sm:p-4 border ${
              isDark ? "bg-[#0d1117] border-slate-800" : "bg-cream border-ink/10"
            }`}
          >
            <ProofOfAddressTabPanel
              councillorName={candidate.name}
              municipalityName={municipalityName ?? municipalitySlug}
              municipalityId={effectiveActivity?.municipalityId ?? municipalitySlug}
              wardNumber={candidate.wardNumber}
              suburbs={effectiveActivity?.suburbs ?? []}
              whatsappNumber={claim?.whatsappNumber ?? null}
              email={claim?.email ?? null}
              isDark={isDark}
            />
          </div>
        )}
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
    ? "bg-[#161b22] border-slate-700 text-slate-100"
    : "bg-white border-ink/15 text-ink shadow-2xl";
  const labelClass = isDark ? "text-slate-400" : "text-ink/70";
  const inputClass = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
    : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand";

  if (editToken) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/65 backdrop-blur-sm p-3 sm:p-4">
        <div
          className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 sm:p-6 text-center ${modalShellClass}`}
        >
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
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 ${
              isDark ? "bg-[#0d1117] border-slate-800" : "bg-cream border-ink/15"
            }`}
          >
            <code
              className={`min-w-0 flex-1 text-left text-[11px] truncate ${
                isDark ? "text-slate-300" : "text-ink"
              }`}
            >
              {editUrl}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(editUrl);
                setCopied(true);
              }}
              className={`shrink-0 transition cursor-pointer ${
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
            className={`w-full mt-5 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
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
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/65 backdrop-blur-sm p-3 sm:p-4">
      <div
        className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 sm:p-6 ${modalShellClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-4 right-4 transition cursor-pointer ${
            isDark ? "text-slate-400 hover:text-white" : "text-ink/50 hover:text-ink"
          }`}
        >
          <X className="size-5" />
        </button>

        <h2
          className={`font-display font-extrabold text-lg pr-6 ${isDark ? "text-white" : "text-ink"}`}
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
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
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
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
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
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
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
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
            />
          </div>

          <label className="flex items-start gap-2.5 mt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={attestationConfirmed}
              onChange={(e) => setAttestationConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-emerald-500"
            />
            <span
              className={`text-[11px] leading-snug ${isDark ? "text-slate-400" : "text-ink/70"}`}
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
          className={`w-full mt-5 rounded-xl px-5 py-2.5 font-display text-sm font-bold transition disabled:opacity-40 cursor-pointer ${
            isDark
              ? "bg-[#C6FF3D] text-[#0a0a0a] hover:brightness-95"
              : "bg-brand text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)] hover:bg-brand-deep"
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
    ? "bg-[#161b22] border-slate-700 text-slate-100"
    : "bg-white border-ink/15 text-ink shadow-2xl";
  const labelClass = isDark ? "text-slate-400" : "text-ink/70";
  const inputClass = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:ring-emerald-400"
    : "border-ink/15 bg-cream/60 text-ink placeholder:text-ink/45 focus:ring-brand";

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/65 backdrop-blur-sm p-3 sm:p-4">
      <div
        className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 sm:p-6 ${modalShellClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-4 right-4 transition cursor-pointer ${
            isDark ? "text-slate-400 hover:text-white" : "text-ink/50 hover:text-ink"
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
              className={`w-full mt-5 rounded-xl px-5 py-2.5 font-display text-sm font-bold transition cursor-pointer ${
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
              className={`font-display font-extrabold text-lg pr-6 ${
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
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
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
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputClass}`}
                />
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-rose-500 mt-3">{error}</p>}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full mt-5 rounded-xl px-5 py-2.5 font-display text-sm font-bold text-white transition disabled:opacity-60 bg-rose-600 hover:bg-rose-500 cursor-pointer"
            >
              {submitting ? "Sending…" : "Send report"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
