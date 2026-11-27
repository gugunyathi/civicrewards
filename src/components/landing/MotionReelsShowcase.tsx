import { useEffect, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw, Star } from "lucide-react";

import suburbCitizenReportPhoto from "@/assets/images/suburb_citizen_report_1795767716305.jpg";
import municipalRepairPhoto from "@/assets/images/story_municipal_repair_1795685832831.jpg";
import wardMerchantPhoto from "@/assets/images/story_ward_merchant_1795685833529.jpg";

interface StoryChapter {
  id: number;
  code: string;
  title: string;
  location: string;
  fixedBadgeDetail: string;
  image: string;
  imageAlt: string;
  headline: string;
  summary: string;
  steps: Array<{
    step: string;
    detail: string;
    metric: string;
  }>;
}

const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 0,
    code: "01 · Snap & Geo-Report",
    title: "Snap & Geo-Report",
    location: "Johannesburg · Ward 115",
    fixedBadgeDetail: "Photo & EXIF Timestamp Locked · -26.0241°S, 28.0113°E",
    image: suburbCitizenReportPhoto,
    imageAlt:
      "South African resident photographing a burst pipe, potholes, and fallen tree in a leafy suburb",
    headline: "Zero-Friction Citizen Dispatch",
    summary:
      "Residents frame an intersection fault or pothole straight from their mobile browser; GPS coordinates and ward boundaries lock automatically.",
    steps: [
      {
        step: "01. Photo & EXIF Timestamp Locked",
        detail: "Image hash and street-level coordinates captured in under 15 seconds.",
        metric: "-26.0241°S, 28.0113°E",
      },
      {
        step: "02. Ward Boundary Auto-Matched",
        detail: "Routed directly to Ward 115 contractor queue and ward councillor dashboard.",
        metric: "Ward 115 · Waterfall",
      },
      {
        step: "03. Verified SLA Clock Initiated",
        detail: "48-hour municipal turnaround SLA logged on the public verification ledger.",
        metric: "Ticket #JRA-88412",
      },
    ],
  },
  {
    id: 1,
    code: "02 · Verified Municipal Fix",
    title: "Verified Municipal Fix",
    location: "Contractor Field App · SLA 48 hrs",
    fixedBadgeDetail: "Photographic Proof-of-Repair · SLA 48 hrs",
    image: municipalRepairPhoto,
    imageAlt: "Municipal engineering crew completing precision asphalt resurfacing in South Africa",
    headline: "Photographic Proof-of-Repair",
    summary:
      "Accredited contractors resolve the fault on-site, upload laser-verified completion imagery, and trigger instant CivicPoints settlement.",
    steps: [
      {
        step: "01. Field Crew Arrival Geo-Stamped",
        detail: "Contractor checks into the exact fault radius before repair work begins.",
        metric: "Crew #CEG-09 Active",
      },
      {
        step: "02. Before & After Match Confirmed",
        detail: "Resurfaced tar and painted lane markings paired against initial citizen ticket.",
        metric: "QA Match Verified",
      },
      {
        step: "03. Instant CivicPoints Released",
        detail: "Reporter and peer ward verifier receive CivicPoints upon SLA closure.",
        metric: "+100 points",
      },
    ],
  },
  {
    id: 2,
    code: "03 · Ward Redemption Supports Local Economy",
    title: "Ward Spend & Civic Wealth",
    location: "Cape Town & Umhlanga · Local Economy",
    fixedBadgeDetail: "Neighborhood Revenue & Micro-Yield · 20% Discount",
    image: wardMerchantPhoto,
    imageAlt: "Local South African coffee shop owner scanning a resident digital reward voucher",
    headline: "Neighborhood Revenue & Micro-Yield",
    summary:
      "Citizens scan digital vouchers at neighborhood retailers for instant savings or allocate remaining points into municipal bonds and clean energy.",
    steps: [
      {
        step: "01. Contactless Merchant Voucher",
        detail: "Single-use ward QR code scanned at partner bakeries, cafes, and hardware stores.",
        metric: "20% Discount · 50 pts",
      },
      {
        step: "02. Hyper-Local SME Retention",
        detail: "100% of promotional spend stays inside participating ward businesses.",
        metric: "R18.5M Ward Spend",
      },
      {
        step: "03. Fractional Bond & Solar Allocation",
        detail: "Accumulated CivicPoints convert into Jozibonds and rooftop solar micro-assets.",
        metric: "9.4% – 10.6% p.a.",
      },
    ],
  },
];

export function MotionReelsShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const chapter = STORY_CHAPTERS[activeIdx]!;

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % STORY_CHAPTERS.length);
      setActiveStepIdx(0);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [autoAdvance]);

  return (
    <section id="how-it-works" className="bg-[#0B0F17] text-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-2xl">
          <p className="font-mono text-sm font-bold text-[#34D399]">Civic Economy Loop</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            From Citizen Report to Verified Repair and Local Wealth
          </h2>
        </div>

        {/* Chapter Switcher + Playback Controls on the same horizontal row */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full md:w-auto flex-col sm:flex-row sm:flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1">
            {STORY_CHAPTERS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setActiveStepIdx(0);
                }}
                className={`rounded-lg px-3 py-1.5 text-left text-xs font-semibold transition cursor-pointer sm:whitespace-nowrap shrink-0 ${
                  activeIdx === idx ? "bg-[#059669] text-white" : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                {item.code}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoAdvance((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#E5E7EB] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {autoAdvance ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{autoAdvance ? "Auto-Playing · Pause" : "Resume Auto-Play"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveIdx(0);
                setActiveStepIdx(0);
                setAutoAdvance(true);
              }}
              aria-label="Restart walkthrough"
              className="grid size-8 place-items-center rounded-lg border border-white/15 text-[#9CA3AF] hover:text-white transition cursor-pointer shrink-0"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Editorial Photography + Synchronized Verification Breakdown */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left 7 Cols: High-Craft Documentary Photograph + Live Telemetry Overlays */}
            <div className="lg:col-span-7 relative min-h-[300px] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[430px] overflow-hidden bg-[#0B0F17]">
              <img
                key={chapter.image}
                src={chapter.image}
                alt={chapter.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-opacity duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17]/90 via-[#0B0F17]/20 to-[#0B0F17]/35"
              />

              {/* Fixed Chapter Name & Details Badge Synchronized With Active Tab */}
              <div className="absolute left-3 top-3 right-3 sm:left-4 sm:top-4 sm:right-4 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[#34D399]/40 bg-[#0B0F17]/88 px-2.5 py-1 sm:px-3 sm:py-1.5 backdrop-blur-md">
                  <CheckCircle2 className="size-3.5 text-[#34D399] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-white truncate">
                    {chapter.code}
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#FBBF24]">
                    · {chapter.fixedBadgeDetail}
                  </span>
                </div>
              </div>

              {/* Image 1 Overlay: +100 points & Report above phone */}
              {activeIdx === 0 && (
                <div className="pointer-events-none absolute left-[45%] top-[20%] sm:top-[14%] -translate-x-1/2 z-10 scale-90 sm:scale-100 origin-top">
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
              )}

              {/* Image 2 Overlay: Photographic Proof-of-Repair — Verification Tick, 5-star rating, +100 points */}
              {activeIdx === 1 && (
                <div className="pointer-events-none absolute right-3 top-12 sm:right-4 sm:top-16 z-10 scale-90 sm:scale-100 origin-top-right">
                  <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/90 px-3.5 py-2.5 shadow-xl backdrop-blur-md space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-[#34D399] shrink-0" />
                      <span className="text-xs font-bold text-white whitespace-nowrap">
                        Repair Verified
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5" aria-label="5-star rating">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className="size-3.5 fill-[#FBBF24] text-[#FBBF24]"
                          aria-hidden="true"
                        />
                      ))}
                      <span className="ml-1 font-mono text-[11px] font-semibold text-white">
                        5.0
                      </span>
                    </div>
                    <div className="font-mono text-xs font-bold text-[#34D399] whitespace-nowrap">
                      +100 points
                    </div>
                  </div>
                </div>
              )}

              {/* Image 3 Overlay: Neighborhood Revenue & Micro-Yield — Points spent above phone + 20% Discount */}
              {activeIdx === 2 && (
                <div className="pointer-events-none absolute left-[54%] top-[24%] sm:top-[41%] -translate-x-1/2 z-10 scale-90 sm:scale-100 origin-top">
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
              )}

              <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3">
                <div>
                  <p className="font-mono text-xs sm:text-sm font-bold text-[#34D399]">
                    {chapter.location}
                  </p>
                  <h3 className="mt-1 font-display text-lg sm:text-2xl font-bold text-white">
                    {chapter.headline}
                  </h3>
                </div>
                <span className="font-mono text-xs font-semibold text-[#FBBF24] tabular-nums shrink-0">
                  0{activeIdx + 1} / 0{STORY_CHAPTERS.length}
                </span>
              </div>
            </div>

            {/* Right 5 Cols: Interactive Step Ledger */}
            <div className="lg:col-span-5 p-5 sm:p-8 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-white/10">
              <div>
                <p className="text-sm text-[#D1D5DB] leading-relaxed">{chapter.summary}</p>

                <div className="mt-6 space-y-2.5">
                  {chapter.steps.map((s, sIdx) => {
                    const isCurrent = activeStepIdx === sIdx;
                    return (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => {
                          setActiveStepIdx(sIdx);
                        }}
                        className={`w-full text-left rounded-xl border p-3.5 sm:p-4 transition cursor-pointer ${
                          isCurrent
                            ? "border-[#059669] bg-[#059669]/12"
                            : "border-white/10 bg-white/[0.02] hover:border-white/25"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                            <CheckCircle2
                              className={`size-4 shrink-0 ${
                                isCurrent ? "text-[#34D399]" : "text-[#6B7280]"
                              }`}
                            />
                            {s.step}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#FBBF24] tabular-nums shrink-0">
                            {s.metric}
                          </span>
                        </div>
                        <p className="mt-1.5 pl-6 text-xs text-[#9CA3AF] leading-relaxed">
                          {s.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Storyboard Chapter Progress Indicator */}
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-medium text-[#9CA3AF] tabular-nums">
                  Step 0{activeIdx + 1} / 0{STORY_CHAPTERS.length}
                </span>

                <div className="flex items-center gap-1.5">
                  {STORY_CHAPTERS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Jump to ${item.title}`}
                      onClick={() => {
                        setActiveIdx(idx);
                        setActiveStepIdx(0);
                      }}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        activeIdx === idx
                          ? "w-7 bg-[#059669]"
                          : "w-2.5 bg-white/20 hover:bg-white/40"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
