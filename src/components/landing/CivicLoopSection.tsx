import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Gift, MapPin, Star, Wrench } from "lucide-react";
import { useHorizontalSwipe } from "@/lib/useTouchGestures";

import suburbCitizenReportPhoto from "@/assets/images/suburb_citizen_report_1795767716305.jpg";
import wardCouncillorVerifyPhoto from "@/assets/images/ward_councillor_verify_1795767715358.jpg";
import municipalRepairPhoto from "@/assets/images/story_municipal_repair_1795685832831.jpg";
import wardMerchantPhoto from "@/assets/images/story_ward_merchant_1795685833529.jpg";

interface LoopStep {
  num: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  icon: typeof MapPin;
}

const CIVIC_LOOP_STEPS: LoopStep[] = [
  {
    num: "01",
    title: "Residents report",
    description:
      "Log potholes, leaks, outages and illegal dumping from your phone, right in your ward.",
    image: suburbCitizenReportPhoto,
    imageAlt:
      "South African resident photographing a burst pipe, potholes, and fallen tree in a leafy suburb",
    icon: MapPin,
  },
  {
    num: "02",
    title: "The issue is verified",
    description:
      "Ward councillors and service teams verify local faults, escalate to the depot, and earn public approval ratings.",
    image: wardCouncillorVerifyPhoto,
    imageAlt:
      "Ward councillor wearing a Ward Councillor shirt verifying a burst water pipe on his smartphone",
    icon: ClipboardCheck,
  },
  {
    num: "03",
    title: "Repairs are confirmed",
    description:
      "Contractors resolve the fault and share proof, creating a more accountable service loop.",
    image: municipalRepairPhoto,
    imageAlt: "Contractors repairing road asphalt and confirming completion on-site",
    icon: Wrench,
  },
  {
    num: "04",
    title: "Civic action is rewarded",
    description:
      "Verified contributions earn CivicPoints, redeemable with participating local businesses.",
    image: wardMerchantPhoto,
    imageAlt: "Resident scanning CivicPoints QR reward at a participating local coffee shop",
    icon: Gift,
  },
];

function StepPhotoOverlays({
  stepIndex,
  compact = false,
}: {
  stepIndex: number;
  compact?: boolean;
}) {
  if (stepIndex === 0) {
    return (
      <div
        className={`pointer-events-none absolute left-[45%] z-10 -translate-x-1/2 ${
          compact ? "top-[6%] scale-90 origin-top" : "top-[14%]"
        }`}
      >
        <div className="flex flex-col items-center">
          <div className="rounded-xl border border-[#34D399]/60 bg-[#0B0F17]/92 px-3 py-2 shadow-xl backdrop-blur-md text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-[#34D399] shrink-0" />
              <span className="font-mono text-xs sm:text-sm font-bold text-[#FBBF24] whitespace-nowrap">
                +100 points
              </span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-md bg-[#059669] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white whitespace-nowrap">
              <span>Report</span>
            </div>
          </div>
          <div className="h-3 w-px bg-[#34D399]/70" />
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <>
        {/* Phone screen verification callout */}
        <div
          className={`pointer-events-none absolute z-10 ${
            compact ? "left-2.5 top-2.5 scale-85 origin-top-left" : "left-4 top-4"
          }`}
        >
          <div className="rounded-xl border border-[#34D399]/55 bg-[#0B0F17]/92 px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-xl backdrop-blur-md space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="grid size-4 place-items-center rounded-full bg-[#059669] text-white shrink-0">
                <CheckCircle2 className="size-3" />
              </span>
              <span className="text-xs font-bold text-white whitespace-nowrap">Verified</span>
            </div>
            <div className="rounded-md border border-[#38BDF8]/40 bg-[#0284C7]/25 px-2.5 py-1 text-[11px] font-bold text-[#E0F2FE] whitespace-nowrap">
              Escalate to Depot
            </div>
          </div>
        </div>

        {/* Councillor Approval 5-Star Rating */}
        <div
          className={`pointer-events-none absolute z-10 ${
            compact ? "right-2.5 top-2.5 scale-85 origin-top-right" : "right-4 top-4"
          }`}
        >
          <div className="rounded-xl border border-[#FBBF24]/50 bg-[#0B0F17]/92 px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-xl backdrop-blur-md space-y-1">
            <div className="text-[11px] font-bold text-white whitespace-nowrap">
              Councillor Approval
            </div>
            <div className="flex items-center gap-0.5" aria-label="Councillor 5-star approval">
              {Array.from({ length: 5 }).map((_, starIdx) => (
                <Star
                  key={starIdx}
                  className="size-3.5 fill-[#FBBF24] text-[#FBBF24]"
                  aria-hidden="true"
                />
              ))}
              <span className="ml-1 font-mono text-[11px] font-bold text-[#FBBF24]">5.0</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (stepIndex === 2) {
    return (
      <div
        className={`pointer-events-none absolute z-10 ${
          compact ? "right-2.5 top-2.5 scale-85 origin-top-right" : "right-4 top-4"
        }`}
      >
        <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/90 px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-xl backdrop-blur-md space-y-1.5">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-[#34D399] shrink-0" />
            <span className="text-xs font-bold text-white whitespace-nowrap">Repair Verified</span>
          </div>
          <div className="flex items-center gap-0.5" aria-label="5-star rating">
            {Array.from({ length: 5 }).map((_, starIdx) => (
              <Star
                key={starIdx}
                className="size-3.5 fill-[#FBBF24] text-[#FBBF24]"
                aria-hidden="true"
              />
            ))}
            <span className="ml-1 font-mono text-[11px] font-semibold text-white">5.0</span>
          </div>
          <div className="font-mono text-xs font-bold text-[#34D399] whitespace-nowrap">
            +100 points
          </div>
        </div>
      </div>
    );
  }

  if (stepIndex === 3) {
    return (
      <div
        className={`pointer-events-none absolute left-[54%] -translate-x-1/2 z-10 ${
          compact ? "top-[16%] scale-90 origin-top" : "top-[41%]"
        }`}
      >
        <div className="flex flex-col items-center">
          <div className="rounded-xl border border-[#34D399]/60 bg-[#0B0F17]/92 px-3 py-2 shadow-xl backdrop-blur-md text-center space-y-1">
            <div className="font-mono text-[11px] sm:text-xs font-bold text-[#FBBF24] whitespace-nowrap">
              50 points spent
            </div>
            <div className="inline-flex items-center gap-1 rounded-md bg-[#059669] px-2 py-0.5 text-[11px] font-extrabold text-white whitespace-nowrap">
              <CheckCircle2 className="size-3 shrink-0" />
              <span>20% Discount</span>
            </div>
          </div>
          <div className="h-3 w-px bg-[#34D399]/70" />
        </div>
      </div>
    );
  }

  return null;
}

export function CivicLoopSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeStep = CIVIC_LOOP_STEPS[activeIdx] ?? CIVIC_LOOP_STEPS[0]!;
  const mobileSwipe = useHorizontalSwipe({
    onSwipeLeft: () => setActiveIdx((prev) => (prev + 1) % CIVIC_LOOP_STEPS.length),
    onSwipeRight: () =>
      setActiveIdx((prev) => (prev - 1 + CIVIC_LOOP_STEPS.length) % CIVIC_LOOP_STEPS.length),
  });

  return (
    <section id="civic-loop" className="border-b border-[#E5E7EB] bg-[#FAFAFA] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-sm font-bold tracking-[0.03em] text-[#059669]">
            How It Works
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.1] tracking-tight text-[#111827] text-balance">
            A clearer path from report to reward.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#6B7280] leading-relaxed">
            One well-reported issue can help improve a street, strengthen service accountability and
            support a more connected local economy.
          </p>
        </div>

        {/* Lookbook-Style Expanding Card Strip (Gemini Supply Interaction) */}
        <div className="mt-10 rounded-2xl border border-[#E5E7EB] bg-[#070B12] p-3 sm:p-4">
          {/* Desktop / Tablet: Horizontal Expanding Accordion Cards */}
          <div className="hidden md:flex gap-2.5 h-[360px] lg:h-[470px]">
            {CIVIC_LOOP_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = activeIdx === idx;
              return (
                <button
                  key={step.num}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className={`group relative overflow-hidden text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus:outline-none ${
                    isActive
                      ? "flex-[5.2] border border-[#3B82F6] bg-[#0B0F17]"
                      : "flex-[1] min-w-[64px] lg:min-w-[78px] border border-white/10 bg-[#0B0F17] hover:border-white/30"
                  }`}
                >
                  <img
                    src={step.image}
                    alt={step.imageAlt}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition duration-500 ${
                      isActive ? "brightness-95" : "brightness-70 group-hover:brightness-90"
                    }`}
                  />

                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                      isActive
                        ? "bg-gradient-to-t from-[#070B12]/92 via-[#070B12]/25 to-transparent"
                        : "bg-gradient-to-t from-[#070B12]/90 via-[#070B12]/20 to-transparent"
                    }`}
                  />

                  {isActive && <StepPhotoOverlays stepIndex={idx} />}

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

                  {/* Active Card Full Editorial Content */}
                  {isActive ? (
                    <div className="absolute inset-x-0 bottom-0 p-6 lg:p-7">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#34D399] tabular-nums">
                          {step.num}
                        </span>
                        <span className="grid size-7 place-items-center rounded-lg bg-[#059669]/20 border border-[#34D399]/35 text-[#34D399]">
                          <Icon className="size-3.5" />
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-xl lg:text-2xl font-bold tracking-tight text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-lg text-sm text-[#D1D5DB] leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ) : (
                    /* Compressed Strip Minimal Index & Title Teaser */
                    <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col items-start gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-[#34D399] tabular-nums">
                        {step.num}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-white/90 line-clamp-2">
                        {step.title}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile: Active Expanded Card (Swipeable) + Compact Slice Selector */}
          <div className="md:hidden space-y-2.5">
            <div
              {...mobileSwipe}
              className="relative min-h-[280px] aspect-[5/4] sm:aspect-[16/10] w-full overflow-hidden border border-[#3B82F6] bg-[#0B0F17] touch-pan-y select-none"
            >
              <img
                src={activeStep.image}
                alt={activeStep.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/95 via-[#070B12]/30 to-transparent"
              />
              <StepPhotoOverlays stepIndex={activeIdx} compact />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#34D399] tabular-nums">
                    {activeStep.num}
                  </span>
                  <activeStep.icon className="size-3.5 text-[#34D399]" />
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                  {activeStep.title}
                </h3>
                <p className="mt-1 text-xs text-[#D1D5DB] leading-relaxed">
                  {activeStep.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {CIVIC_LOOP_STEPS.map((step, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveIdx(idx)}
                    className={`relative h-20 overflow-hidden border active:scale-[0.97] transition cursor-pointer ${
                      isActive ? "border-[#3B82F6]" : "border-white/15 opacity-70"
                    }`}
                  >
                    <img
                      src={step.image}
                      alt={step.imageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/90 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-1.5 left-1.5 font-mono text-[10px] font-bold text-[#34D399]">
                      {step.num}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom-Left Square Indicator Strip (■ □ □ □) with generous touch targets */}
          <div className="mt-2 flex items-center justify-between gap-4 px-0.5">
            <div className="flex items-center" role="tablist" aria-label="How It Works steps">
              {CIVIC_LOOP_STEPS.map((step, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Select step ${step.num}: ${step.title}`}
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
              {activeStep.num} / 0{CIVIC_LOOP_STEPS.length} · {activeStep.title}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
