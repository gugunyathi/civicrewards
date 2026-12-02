import { useRef, useState } from "react";
import { CheckCircle2, Droplets, Lightbulb, SlidersHorizontal, Truck, Zap } from "lucide-react";

import roadBeforePhoto from "@/assets/images/road_before_pothole_1795685829715.jpg";
import roadAfterPhoto from "@/assets/images/road_after_resurfaced_1795685830154.jpg";
import smartTrafficPhoto from "@/assets/images/smart_traffic_intersection_1795685830232.jpg";
import substationSolarPhoto from "@/assets/images/substation_solar_microgrid_1795685830800.jpg";
import waterEngineeringPhoto from "@/assets/images/water_engineering_crew_1795685831886.jpg";
import cleanStreetsPhoto from "@/assets/images/clean_urban_streets_1795685888533.jpg";
import streetlightingNightPhoto from "@/assets/images/streetlighting_night_corridor_1795685832069.jpg";

type GridLoadMode = "optimal" | "peak" | "solar";
type SignalPhase = "ns-green" | "ew-green";

const GRID_PROFILES: Record<
  GridLoadMode,
  { label: string; load: string; freq: string; backup: string }
> = {
  optimal: {
    label: "Nominal",
    load: "62% Capacity",
    freq: "50.02 Hz",
    backup: "98% Reserve",
  },
  peak: {
    label: "Evening Peak",
    load: "84% Capacity",
    freq: "49.98 Hz",
    backup: "94% Reserve",
  },
  solar: {
    label: "Solar Offset",
    load: "46% Grid Draw",
    freq: "50.00 Hz",
    backup: "100% Charged",
  },
};

const WATER_STAGES = [
  { label: "Leak Detected", pressure: "2.1 bar", pct: 48 },
  { label: "Valve Isolated", pressure: "3.0 bar", pct: 68 },
  { label: "Pipe Sealed", pressure: "3.9 bar", pct: 88 },
  { label: "Pressure Verified", pressure: "4.2 bar", pct: 96 },
];

const ROUTE_STOPS = ["Sector A", "Sector B", "Sector C", "Sector D · Clear"];

const LIGHTING_ZONES = {
  north: {
    label: "North Corridor",
    poles: "14 / 14 LED Active",
    patrol: "Patrol Verified 14m ago",
    lux: "24 lux average",
  },
  central: {
    label: "Main Boulevard",
    poles: "18 / 18 LED Active",
    patrol: "Patrol Verified 4m ago",
    lux: "28 lux average",
  },
  south: {
    label: "School Precinct",
    poles: "10 / 10 LED Active",
    patrol: "Patrol Verified 9m ago",
    lux: "26 lux average",
  },
} as const;

export function ServiceDeliveryBento() {
  const [roadRepairPos, setRoadRepairPos] = useState(56);
  const [signalPhase, setSignalPhase] = useState<SignalPhase>("ns-green");
  const [gridMode, setGridMode] = useState<GridLoadMode>("optimal");
  const [waterStage, setWaterStage] = useState<number>(3);
  const [truckStopIdx, setTruckStopIdx] = useState(3);
  const [activeZone, setActiveZone] = useState<keyof typeof LIGHTING_ZONES>("central");
  const sliderBoxRef = useRef<HTMLDivElement>(null);

  const updateSliderFromClientX = (clientX: number) => {
    const el = sliderBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.round(((clientX - rect.left) / rect.width) * 100);
    setRoadRepairPos(Math.min(90, Math.max(10, pct)));
  };

  const activeGrid = GRID_PROFILES[gridMode];
  const activeWater = WATER_STAGES[waterStage]!;
  const activeLighting = LIGHTING_ZONES[activeZone];

  return (
    <section
      id="telemetry"
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-[#E5E7EB]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
        <div className="max-w-2xl">
          <p className="font-mono text-sm font-bold tracking-[0.22em] uppercase text-[#059669]">
            Service Delivery Telemetry
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] text-balance">
            Verified Municipal Performance Across Six Infrastructure Pillars
          </h2>
        </div>
        <p className="text-sm text-[#6B7280] max-w-md leading-relaxed">
          Every citizen report feeds measurable ward SLAs. Inspect photographic verification and
          operational status across core municipal services.
        </p>
      </div>

      {/* Asymmetric 3-Column Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1 (2-col): Roads & Pothole Zero-Backlog with Real Photo Comparison */}
        <article className="md:col-span-2 rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between">
          <div className="p-5 sm:p-6 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
              <span className="font-mono font-semibold text-[#059669] inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 shrink-0" />
                SLA 48 hrs · Ward 115 Verified
              </span>
              <span className="font-mono tabular-nums">26.0241°S, 28.0113°E</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#111827]">
                  Roads &amp; Pothole Zero-Backlog
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Slide to compare logged road damage against GPS-verified hot-mix asphalt
                  restoration.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#111827] tabular-nums">
                <SlidersHorizontal className="size-3.5 text-[#D97706]" />
                {roadRepairPos}% Before / {100 - roadRepairPos}% After
              </span>
            </div>
          </div>

          {/* Interactive Real Photography Before / After Slider */}
          <div className="px-5 sm:px-6 pb-5 sm:pb-6">
            <div
              ref={sliderBoxRef}
              data-no-swipe="true"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                updateSliderFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === "mouse") return;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  updateSliderFromClientX(e.clientX);
                }
              }}
              className="relative aspect-[16/9] sm:aspect-[16/8] w-full overflow-hidden rounded-xl border border-[#E5E7EB] select-none bg-[#111827] touch-none cursor-ew-resize"
            >
              {/* AFTER PHOTOGRAPH */}
              <img
                src={roadAfterPhoto}
                alt="Freshly resurfaced smooth black asphalt South African street with clean markings"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />

              {/* BEFORE PHOTOGRAPH (Clipped by slider) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - roadRepairPos}% 0 0)` }}
              >
                <img
                  src={roadBeforePhoto}
                  alt="South African suburban street with road surface pothole before repair"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent"
              />

              {/* Divider handle */}
              <div
                className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(17,24,39,0.25)] pointer-events-none"
                style={{ left: `${roadRepairPos}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 grid size-11 sm:size-9 place-items-center rounded-full bg-white text-[#111827] border border-[#E5E7EB] shadow-md text-xs font-bold">
                  ↔
                </div>
              </div>

              <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] font-medium text-white">
                Before · Ticket #JRA-88341
              </div>
              <div className="pointer-events-none absolute bottom-3 right-3 font-mono text-[11px] font-semibold text-[#34D399]">
                After · Sealed &amp; Verified
              </div>

              <input
                type="range"
                min={10}
                max={90}
                value={roadRepairPos}
                onChange={(e) => setRoadRepairPos(Number(e.target.value))}
                aria-label="Compare road surface before and after repair"
                className="sr-only"
              />
            </div>
          </div>
        </article>

        {/* Card 2: Smart Traffic Signals & Mobility */}
        <article className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0F17]">
              <img
                src={smartTrafficPhoto}
                alt="Modern Sandton intersection with solar-backed green LED traffic signals"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 font-mono text-[11px] text-white">
                <span className="text-[#34D399] font-semibold">99.4% Uptime</span>
                <span>Solar LiFePO4 Backup</span>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-[#111827]">
                Smart Traffic Signals &amp; Mobility
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                Synchronized green-wave corridor timing with automatic solar battery failover.
              </p>

              <div className="mt-4 border-t border-[#E5E7EB] pt-3.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[#6B7280]">Active Phase</span>
                <span className="font-mono font-semibold text-[#111827]">
                  {signalPhase === "ns-green" ? "N/S Corridor · Green" : "E/W Corridor · Green"}
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-5">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
              <button
                type="button"
                onClick={() => setSignalPhase("ns-green")}
                className={`min-h-[40px] sm:min-h-0 rounded-md py-2 sm:py-1.5 font-mono text-[11px] font-semibold active:scale-[0.98] transition cursor-pointer ${
                  signalPhase === "ns-green"
                    ? "bg-[#111827] text-white"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                N/S Corridor
              </button>
              <button
                type="button"
                onClick={() => setSignalPhase("ew-green")}
                className={`min-h-[40px] sm:min-h-0 rounded-md py-2 sm:py-1.5 font-mono text-[11px] font-semibold active:scale-[0.98] transition cursor-pointer ${
                  signalPhase === "ew-green"
                    ? "bg-[#111827] text-white"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                E/W Corridor
              </button>
            </div>
          </div>
        </article>

        {/* Card 3: Electricity & Substation Health */}
        <article className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0F17]">
              <img
                src={substationSolarPhoto}
                alt="Modern South African municipal solar microgrid and transformer substation"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 font-mono text-[11px] text-white">
                <span className="text-[#34D399] font-semibold inline-flex items-center gap-1">
                  <Zap className="size-3" />
                  Zero Outages
                </span>
                <span className="tabular-nums">{activeGrid.freq}</span>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-[#111827]">
                Electricity &amp; Substation Health
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                Transformer load balancing and solar microgrid telemetry with proactive trip alerts.
              </p>

              <div className="mt-4 border-t border-[#E5E7EB] pt-3.5 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block font-mono text-[10px] text-[#6B7280]">
                    Substation #14B
                  </span>
                  <span className="font-mono font-semibold text-[#111827] tabular-nums">
                    {activeGrid.load}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[10px] text-[#6B7280]">Grid Storage</span>
                  <span className="font-mono font-semibold text-[#059669] tabular-nums">
                    {activeGrid.backup}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-5">
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
              {(["optimal", "peak", "solar"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setGridMode(m)}
                  className={`min-h-[40px] sm:min-h-0 rounded-md py-2 sm:py-1.5 text-[11px] font-semibold capitalize active:scale-[0.98] transition cursor-pointer ${
                    gridMode === m
                      ? "bg-[#111827] text-white"
                      : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </article>

        {/* Card 4 (2-col): Clean Water & Leak Response */}
        <article className="md:col-span-2 rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:h-full overflow-hidden bg-[#0B0F17]">
            <img
              src={waterEngineeringPhoto}
              alt="Municipal water infrastructure engineers inspecting high-pressure pipeline valves"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between font-mono text-[11px] text-white">
              <span className="text-[#34D399] font-semibold inline-flex items-center gap-1">
                <Droplets className="size-3.5" />
                Water Loss -34%
              </span>
              <span className="tabular-nums">{activeWater.pressure}</span>
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#111827]">
                  Clean Water &amp; Leak Response
                </h3>
                <span className="font-mono text-xl font-bold text-[#059669] tabular-nums">
                  {activeWater.pressure}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#6B7280] leading-relaxed">
                Rapid burst-pipe isolation and pressure restoration tracked from citizen alert to
                sign-off.
              </p>

              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                <div
                  className="h-full bg-[#059669] transition-all duration-300"
                  style={{ width: `${activeWater.pct}%` }}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {WATER_STAGES.map((s, idx) => {
                const active = idx === waterStage;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setWaterStage(idx)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-[#059669] bg-[#ECFDF5] text-[#111827]"
                        : "border-[#E5E7EB] bg-[#FAFAFA] text-[#6B7280] hover:border-[#D1D5DB]"
                    }`}
                  >
                    <span className="block font-mono text-[10px] font-semibold text-[#059669]">
                      0{idx + 1}
                    </span>
                    <span className="block mt-0.5 text-xs font-semibold text-[#111827]">
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        {/* Card 5: Refuse Collection & Clean Streets */}
        <article className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0F17]">
              <img
                src={cleanStreetsPhoto}
                alt="Clean South African residential boulevard with modern electric refuse collection vehicle"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 font-mono text-[11px] text-white">
                <span className="text-[#34D399] font-semibold inline-flex items-center gap-1">
                  <Truck className="size-3.5" />
                  100% Route Completion
                </span>
                <span className="tabular-nums">Fleet #PK-19</span>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-[#111827]">
                Refuse Collection &amp; Clean Streets
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                Ward waste-truck route checkpoints and geo-tagged illegal dumping clearance.
              </p>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#6B7280]">Route Progress</span>
                  <span className="font-semibold text-[#111827] tabular-nums">
                    {Math.round(((truckStopIdx + 1) / ROUTE_STOPS.length) * 100)}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full bg-[#D97706] transition-all duration-300"
                    style={{ width: `${((truckStopIdx + 1) / ROUTE_STOPS.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-5 grid grid-cols-2 gap-1.5">
            {ROUTE_STOPS.map((stop, idx) => (
              <button
                key={stop}
                type="button"
                onClick={() => setTruckStopIdx(idx)}
                className={`min-h-[40px] sm:min-h-0 rounded-lg border px-2.5 py-2 sm:py-1.5 text-left font-mono text-[11px] active:scale-[0.98] transition cursor-pointer ${
                  idx <= truckStopIdx
                    ? "border-[#059669]/40 bg-[#ECFDF5] text-[#065F46] font-semibold"
                    : "border-[#E5E7EB] bg-[#FAFAFA] text-[#6B7280]"
                }`}
              >
                {stop}
              </button>
            ))}
          </div>
        </article>

        {/* Card 6 (2-col, Dark Surface): Community Safety & Streetlighting */}
        <article className="md:col-span-2 rounded-2xl bg-[#0B0F17] border border-white/10 overflow-hidden text-white grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#9CA3AF]">
                <span className="font-semibold text-[#34D399] inline-flex items-center gap-1.5">
                  <Lightbulb className="size-3.5" />
                  100% Operational LEDs · 42/42 Poles
                </span>
                <span>{activeLighting.lux}</span>
              </div>

              <h3 className="mt-3 font-display text-xl font-bold text-white">
                Community Safety &amp; Streetlighting
              </h3>
              <p className="mt-1.5 text-sm text-[#9CA3AF] leading-relaxed">
                Select a ward precinct to inspect active smart LED illumination and neighborhood
                patrol sign-offs.
              </p>
            </div>

            <div className="mt-5 space-y-1.5">
              {(Object.keys(LIGHTING_ZONES) as Array<keyof typeof LIGHTING_ZONES>).map((zone) => {
                const selected = activeZone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setActiveZone(zone)}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs active:scale-[0.99] transition cursor-pointer ${
                      selected
                        ? "border-[#059669] bg-[#059669]/15 text-white"
                        : "border-white/10 bg-white/5 text-[#9CA3AF] hover:bg-white/10"
                    }`}
                  >
                    <span className="font-semibold">{LIGHTING_ZONES[zone].label}</span>
                    <span className="font-mono text-[11px] text-[#34D399] shrink-0">
                      {LIGHTING_ZONES[zone].poles}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 relative aspect-[16/10] lg:aspect-auto lg:h-full overflow-hidden bg-[#111827]">
            <img
              src={streetlightingNightPhoto}
              alt="Safely illuminated South African urban boulevard at twilight with LED streetlights"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17]/90 via-[#0B0F17]/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-white">
              <span className="font-semibold text-[#FBBF24]">{activeLighting.label}</span>
              <span className="text-[#D1D5DB]">{activeLighting.patrol}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
