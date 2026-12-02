import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CreditCard,
  HardHat,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useHorizontalSwipe } from "@/lib/useTouchGestures";

import suburbCitizenReportPhoto from "@/assets/images/suburb_citizen_report_1795767716305.jpg";
import wardCouncillorVerifyPhoto from "@/assets/images/ward_councillor_verify_1795767715358.jpg";
import stakeholderInsurersPhoto from "@/assets/images/stakeholder_insurers_1795772560557.jpg";
import municipalRepairPhoto from "@/assets/images/story_municipal_repair_1795685832831.jpg";
import wardMerchantPhoto from "@/assets/images/story_ward_merchant_1795685833529.jpg";
import stakeholderFinancialPhoto from "@/assets/images/stakeholder_financial_1795772560683.jpg";

interface StakeholderProfile {
  id: string;
  num: string;
  label: string;
  headline: string;
  valueReceived: string;
  proofMetric: string;
  outcome: string;
  ctaLabel: string;
  ctaType: "link" | "partner";
  ctaHref?: string;
  image: string;
  imageAlt: string;
  icon: typeof Users;
}

const STAKEHOLDER_PROFILES: StakeholderProfile[] = [
  {
    id: "residents",
    num: "01",
    label: "Residents",
    headline: "Turn neighborhood reporting into real household value",
    valueReceived:
      "Log potholes, burst pipes, or signal outages in 30 seconds, track SLA progress by ward, and earn CivicPoints redeemable locally.",
    proofMetric: "5.4 Days Avg Fix · +50–250 Pts / Closure",
    outcome: "Protect property values and convert civic vigilance into groceries, fuel, or yields.",
    ctaLabel: "Open Resident App",
    ctaType: "link",
    ctaHref: "/app",
    image: suburbCitizenReportPhoto,
    imageAlt: "Resident reporting neighborhood street faults in a leafy South African suburb",
    icon: Users,
  },
  {
    id: "municipalities",
    num: "02",
    label: "Municipalities",
    headline: "Geo-verified demand and ward-level SLA accountability",
    valueReceived:
      "Eliminate duplicate tickets with GPS-deduplicated citizen alerts, contractor before/after evidence, and real-time ward resolution heatmaps.",
    proofMetric: "Backlog -42% · 98.4% Verified Closure Audit",
    outcome: "Direct maintenance budgets to verified high-impact faults and restore public trust.",
    ctaLabel: "Explore Ward Directory",
    ctaType: "link",
    ctaHref: "/councillor",
    image: wardCouncillorVerifyPhoto,
    imageAlt: "Ward councillor verifying a municipal water leak on a mobile telemetry app",
    icon: Building2,
  },
  {
    id: "insurers",
    num: "03",
    label: "Insurers",
    headline: "Early infrastructure risk telemetry across insured suburbs",
    valueReceived:
      "Receive hyper-local fault escalation alerts for storm drainage, substation instability, and intersection outages before claims spike.",
    proofMetric: "14-Day Earlier Risk Signal · Claims Mitigation",
    outcome: "Fund targeted preventative repairs in key postal codes and reduce loss ratios.",
    ctaLabel: "Request Telemetry Brief",
    ctaType: "partner",
    image: stakeholderInsurersPhoto,
    imageAlt:
      "Insurance risk engineer and municipal assessor reviewing suburban drainage telemetry",
    icon: ShieldCheck,
  },
  {
    id: "contractors",
    num: "04",
    label: "Contractors",
    headline: "Structured work queues and tamper-proof proof of repair",
    valueReceived:
      "Receive clean GPS-pinned dispatches, log timestamped restoration proof, and build verifiable SLA performance scorecards.",
    proofMetric: "Zero Rework Disputes · Tender Scorecard Ready",
    outcome: "Qualify for Service Provider Excellence ratings and unlock B-BBEE SED/ESD points.",
    ctaLabel: "Register as Supplier",
    ctaType: "partner",
    image: municipalRepairPhoto,
    imageAlt:
      "Municipal engineering contractor crew completing asphalt resurfacing in South Africa",
    icon: HardHat,
  },
  {
    id: "merchants",
    num: "05",
    label: "Merchants",
    headline: "Attributed footfall from verified residents in your exact ward",
    valueReceived:
      "Publish zero-upfront offers for groceries, hardware, coffee, or services exclusively to active CivicPoints holders nearby.",
    proofMetric: "Ward-Locked Attribution · 3.4x Repeat Visit Lift",
    outcome:
      "Acquire high-intent neighborhood customers and pay only on verified point redemption.",
    ctaLabel: "List Business Free",
    ctaType: "partner",
    image: wardMerchantPhoto,
    imageAlt: "Local neighborhood merchant scanning a resident CivicPoints QR reward voucher",
    icon: Sparkles,
  },
  {
    id: "financial",
    num: "06",
    label: "Financial Partners",
    headline: "Compliant retail origination into municipal & clean-energy assets",
    valueReceived:
      "Enable citizens to fractionalize accumulated CivicPoints into Jozibonds, sovereign utility notes, and solar IPP micro-assets.",
    proofMetric: "KYC Wallets · Micro-Bond & IPP Origination",
    outcome: "Connect everyday civic participation directly to domestic capital formation.",
    ctaLabel: "Explore Capital Track",
    ctaType: "partner",
    image: stakeholderFinancialPhoto,
    imageAlt:
      "South African financial analysts reviewing municipal bond and solar yield origination in Sandton",
    icon: CreditCard,
  },
];

interface MultiStakeholderSectionProps {
  onOpenPartnerModal: (title: string, track: string) => void;
}

export function MultiStakeholderSection({ onOpenPartnerModal }: MultiStakeholderSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeProfile = STAKEHOLDER_PROFILES[activeIdx] ?? STAKEHOLDER_PROFILES[0]!;
  const ActiveIcon = activeProfile.icon;
  const mobileSwipe = useHorizontalSwipe({
    onSwipeLeft: () => setActiveIdx((prev) => (prev + 1) % STAKEHOLDER_PROFILES.length),
    onSwipeRight: () =>
      setActiveIdx(
        (prev) => (prev - 1 + STAKEHOLDER_PROFILES.length) % STAKEHOLDER_PROFILES.length,
      ),
  });

  return (
    <section id="stakeholders" className="border-t border-[#E5E7EB] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-sm font-bold text-[#059669]">Multi-Stakeholder Network</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] text-balance">
              Aligned Incentives Across Every Layer of the Ward Economy
            </h2>
          </div>
          <p className="text-sm text-[#6B7280] max-w-md leading-relaxed">
            Select a participant profile to inspect verified value flows, proof metrics, and
            onboarding paths.
          </p>
        </div>

        {/* Lookbook-Style Expanding Image Strip + Details Below Images */}
        <div className="mt-10 rounded-2xl border border-[#E5E7EB] bg-[#070B12] p-3 sm:p-4">
          {/* Desktop / Tablet: Clean Horizontal Expanding Image Strip */}
          <div className="hidden md:flex gap-2.5 h-[300px] lg:h-[385px]">
            {STAKEHOLDER_PROFILES.map((profile, idx) => {
              const isActive = activeIdx === idx;
              return (
                <button
                  key={profile.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className={`group relative overflow-hidden text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus:outline-none ${
                    isActive
                      ? "flex-[5.6] border border-[#3B82F6] bg-[#0B0F17]"
                      : "flex-[1] min-w-[54px] lg:min-w-[74px] border border-white/10 bg-[#0B0F17] hover:border-white/30"
                  }`}
                >
                  <img
                    src={profile.image}
                    alt={profile.imageAlt}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition duration-500 ${
                      isActive ? "brightness-100" : "brightness-70 group-hover:brightness-90"
                    }`}
                  />

                  {!isActive && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/90 via-[#070B12]/20 to-transparent"
                    />
                  )}

                  {/* Selection Corner Handles on Active Frame */}
                  {isActive && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1 top-1 size-1.5 border border-[#3B82F6] bg-white"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1 top-1 size-1.5 border border-[#3B82F6] bg-white"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 left-1 size-1.5 border border-[#3B82F6] bg-white"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 right-1 size-1.5 border border-[#3B82F6] bg-white"
                      />
                    </>
                  )}

                  {isActive ? (
                    <div className="pointer-events-none absolute left-4 top-4">
                      <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/92 px-3.5 py-1.5 shadow-lg backdrop-blur-md">
                        <span className="font-mono text-xs font-bold text-white">
                          {profile.label}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col items-start gap-1">
                      <span className="font-mono text-[11px] font-bold text-[#34D399] tabular-nums">
                        {profile.num}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-white/95 line-clamp-2">
                        {profile.label}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile: Clean Active Image (Swipeable) + 6-Tile Thumbnail Selector */}
          <div className="md:hidden space-y-2.5">
            <div
              {...mobileSwipe}
              className="relative aspect-[16/10] w-full overflow-hidden border border-[#3B82F6] bg-[#0B0F17] touch-pan-y select-none"
            >
              <img
                src={activeProfile.image}
                alt={activeProfile.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute left-3 top-3">
                <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/92 px-3 py-1 shadow-lg backdrop-blur-md">
                  <span className="font-mono text-xs font-bold text-white">
                    {activeProfile.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STAKEHOLDER_PROFILES.map((profile, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveIdx(idx)}
                    className={`relative h-16 overflow-hidden border active:scale-[0.97] transition cursor-pointer ${
                      isActive ? "border-[#3B82F6]" : "border-white/15 opacity-75"
                    }`}
                  >
                    <img
                      src={profile.image}
                      alt={profile.imageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/92 via-[#070B12]/25 to-transparent"
                    />
                    <span className="absolute bottom-1.5 left-1.5 right-1.5 text-left font-mono text-[10px] font-bold text-[#34D399] truncate">
                      {profile.num} · {profile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stakeholder Details & Action Panel BELOW the Images */}
          <div className="mt-3 rounded-xl border border-white/10 bg-[#0B0F17] p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#34D399] tabular-nums">
                    {activeProfile.num}
                  </span>
                  <span className="grid size-7 place-items-center rounded-lg bg-[#059669]/20 border border-[#34D399]/35 text-[#34D399]">
                    <ActiveIcon className="size-3.5" />
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#34D399]">
                    {activeProfile.label} Value Architecture
                  </span>
                </div>

                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {activeProfile.headline}
                </h3>

                <p className="text-xs sm:text-sm text-[#D1D5DB] leading-relaxed">
                  {activeProfile.valueReceived}
                </p>
              </div>

              <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                      Verified Proof Metric
                    </p>
                    <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                      {activeProfile.proofMetric}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                      Target Outcome
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm text-[#E5E7EB] leading-snug">
                      {activeProfile.outcome}
                    </p>
                  </div>
                </div>

                <div>
                  {activeProfile.ctaType === "link" && activeProfile.ctaHref ? (
                    // "/app" is a vercel.json rewrite to a separate deployment
                    // (CivicRewardsApp), not a route this app's own router
                    // knows about — needs a plain anchor, not Link's typed
                    // internal `to`. Other ctaHref values (e.g. "/councillor")
                    // are real internal routes and keep using Link.
                    activeProfile.ctaHref.startsWith("/app") ? (
                      <a
                        href={activeProfile.ctaHref}
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-[#047857] active:scale-[0.98] whitespace-nowrap"
                      >
                        <span>{activeProfile.ctaLabel}</span>
                        <ArrowRight className="size-4" />
                      </a>
                    ) : (
                      <Link
                        to={activeProfile.ctaHref}
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-[#047857] active:scale-[0.98] whitespace-nowrap"
                      >
                        <span>{activeProfile.ctaLabel}</span>
                        <ArrowRight className="size-4" />
                      </Link>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPartnerModal(
                          `${activeProfile.label} Partnership`,
                          activeProfile.label,
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#111827] transition hover:bg-[#34D399] hover:text-[#070B12] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                    >
                      <span>{activeProfile.ctaLabel}</span>
                      <ArrowRight className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Left Square Indicator Strip (■ □ □ □ □ □) */}
          <div className="mt-2 flex items-center justify-between gap-4 px-0.5">
            <div
              className="flex items-center"
              role="tablist"
              aria-label="Multi-Stakeholder profiles"
            >
              {STAKEHOLDER_PROFILES.map((profile, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Select ${profile.label}`}
                    onClick={() => setActiveIdx(idx)}
                    className="grid size-9 sm:size-7 place-items-center cursor-pointer active:scale-90 transition"
                  >
                    <span
                      className={`size-2.5 transition ${
                        isActive
                          ? "bg-white border border-white"
                          : "bg-transparent border border-white/45 hover:border-white"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums truncate">
              {activeProfile.num} / 0{STAKEHOLDER_PROFILES.length} · {activeProfile.label}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
