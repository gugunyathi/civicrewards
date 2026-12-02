import { useEffect, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw, Star } from "lucide-react";
import { useHorizontalSwipe } from "@/lib/useTouchGestures";

import suburbCitizenReportPhoto from "@/assets/images/suburb_citizen_report_1795767716305.jpg";
import municipalRepairPhoto from "@/assets/images/story_municipal_repair_1795685832831.jpg";
import wardMerchantPhoto from "@/assets/images/story_ward_merchant_1795685833529.jpg";

interface StoryChapter {
  id: number;
  code: string;
  title: string;
  image: string;
  imageAlt: string;
  headline: string;
  summary: string;
}

const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 0,
    code: "01 · Snap & Geo-Report",
    title: "Snap & Geo-Report",
    image: suburbCitizenReportPhoto,
    imageAlt:
      "South African resident photographing a burst pipe, potholes, and fallen tree in a leafy suburb",
    headline: "Zero-Friction Citizen Dispatch",
    summary:
      "Residents frame an intersection fault or pothole straight from their mobile browser; GPS coordinates and ward boundaries lock automatically.",
  },
  {
    id: 1,
    code: "02 · Verified Municipal Fix",
    title: "Verified Municipal Fix",
    image: municipalRepairPhoto,
    imageAlt: "Municipal engineering crew completing precision asphalt resurfacing in South Africa",
    headline: "Photographic Proof-of-Repair",
    summary:
      "Accredited contractors resolve the fault on-site, upload laser-verified completion imagery, and trigger instant CivicPoints settlement.",
  },
  {
    id: 2,
    code: "03 · Ward Redemption Supports Local Economy",
    title: "Ward Spend & Civic Wealth",
    image: wardMerchantPhoto,
    imageAlt: "Local South African coffee shop owner scanning a resident digital reward voucher",
    headline: "Neighborhood Revenue & Micro-Yield",
    summary:
      "Citizens scan digital vouchers at neighborhood retailers for instant savings or allocate remaining points into municipal bonds and clean energy.",
  },
];

export function MotionReelsShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const chapter = STORY_CHAPTERS[activeIdx]!;
  const showcaseSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      setAutoAdvance(false);
      setActiveIdx((prev) => (prev + 1) % STORY_CHAPTERS.length);
    },
    onSwipeRight: () => {
      setAutoAdvance(false);
      setActiveIdx((prev) => (prev - 1 + STORY_CHAPTERS.length) % STORY_CHAPTERS.length);
    },
  });

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % STORY_CHAPTERS.length);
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
                }}
                className={`min-h-[40px] sm:min-h-0 rounded-lg px-3 py-2 sm:py-1.5 text-left text-xs font-semibold active:scale-[0.98] transition cursor-pointer sm:whitespace-nowrap shrink-0 ${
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
              className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#E5E7EB] active:scale-95 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {autoAdvance ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{autoAdvance ? "Auto-Playing · Pause" : "Resume Auto-Play"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveIdx(0);
                setAutoAdvance(true);
              }}
              aria-label="Restart walkthrough"
              className="grid size-10 sm:size-8 place-items-center rounded-lg border border-white/15 text-[#9CA3AF] hover:text-white active:scale-95 transition cursor-pointer shrink-0"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Documentary Photography + Brief Description Below */}
        <div
          {...showcaseSwipe}
          className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827] touch-pan-y select-none"
        >
          <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[480px] w-full overflow-hidden bg-[#0B0F17]">
            <img
              key={chapter.image}
              src={chapter.image}
              alt={chapter.imageAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-opacity duration-300"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17]/40 via-transparent to-transparent"
            />

            {/* Image 1 Overlay: +100 points & Report above phone */}
            {activeIdx === 0 && (
              <div className="pointer-events-none absolute left-[45%] top-[16%] sm:top-[14%] -translate-x-1/2 z-10 scale-90 sm:scale-100 origin-top">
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
              <div className="pointer-events-none absolute right-3 top-3 sm:right-5 sm:top-5 z-10 scale-90 sm:scale-100 origin-top-right">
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
                    <span className="ml-1 font-mono text-[11px] font-semibold text-white">5.0</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-[#34D399] whitespace-nowrap">
                    +100 points
                  </div>
                </div>
              </div>
            )}

            {/* Image 3 Overlay: Neighborhood Revenue & Micro-Yield — Points spent above phone + 20% Discount */}
            {activeIdx === 2 && (
              <div className="pointer-events-none absolute left-[54%] top-[24%] sm:top-[36%] -translate-x-1/2 z-10 scale-90 sm:scale-100 origin-top">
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
          </div>

          {/* Brief Description Below Image */}
          <div className="border-t border-white/10 p-5 sm:p-7">
            <h3 className="font-display text-lg sm:text-xl font-bold text-white">
              {chapter.headline}
            </h3>
            <p className="mt-1.5 max-w-3xl text-sm text-[#D1D5DB] leading-relaxed">
              {chapter.summary}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
