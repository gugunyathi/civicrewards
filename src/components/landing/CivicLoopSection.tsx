import { useState } from "react";
import { ClipboardCheck, Gift, MapPin, Wrench } from "lucide-react";

import citizenReportPhoto from "@/assets/images/story_citizen_report_1795685833015.jpg";
import waterCrewPhoto from "@/assets/images/water_engineering_crew_1795685831886.jpg";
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
    image: citizenReportPhoto,
    imageAlt: "South African resident photographing a street issue from their phone in their ward",
    icon: MapPin,
  },
  {
    num: "02",
    title: "The issue is verified",
    description:
      "Service teams see a clearer picture of local needs and prioritise the work that matters.",
    image: waterCrewPhoto,
    imageAlt: "Municipal technical team inspecting and verifying infrastructure field telemetry",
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

export function CivicLoopSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeStep = CIVIC_LOOP_STEPS[activeIdx] ?? CIVIC_LOOP_STEPS[0]!;

  return (
    <section id="civic-loop" className="border-b border-[#E5E7EB] bg-[#FAFAFA] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold tracking-[0.03em] text-[#059669]">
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
          <div className="hidden md:flex gap-2.5 h-[440px] lg:h-[490px]">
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
                      : "flex-[1] min-w-[78px] border border-white/10 bg-[#0B0F17] hover:border-white/30"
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

          {/* Mobile: Active Expanded Card + Compact Slice Selector */}
          <div className="md:hidden space-y-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#3B82F6] bg-[#0B0F17]">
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
                    className={`relative h-20 overflow-hidden border transition cursor-pointer ${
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

          {/* Bottom-Left Square Indicator Strip (■ □ □ □) */}
          <div className="mt-3 flex items-center justify-between gap-4 px-0.5">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="How It Works steps"
            >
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
                    className={`size-2.5 transition cursor-pointer ${
                      isActive
                        ? "bg-white border border-white"
                        : "bg-transparent border border-white/45 hover:border-white"
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
              {activeStep.num} / 0{CIVIC_LOOP_STEPS.length} · {activeStep.title}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
