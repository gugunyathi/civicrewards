import { useState } from "react";
import { Building2, CheckCircle2, Store, Sun, Wallet, Zap } from "lucide-react";

import wealthMerchantsPhoto from "@/assets/images/wealth_local_merchants_1795780571822.jpg";
import wealthUtilityBondsPhoto from "@/assets/images/wealth_utility_bonds_1795780573240.jpg";
import wealthMunicipalBondsPhoto from "@/assets/images/wealth_municipal_bonds_1795780572816.jpg";
import wealthCleanEnergyPhoto from "@/assets/images/wealth_clean_energy_1795780573481.jpg";

export interface WealthInstrument {
  id: "merchants" | "utility-bonds" | "jozibonds" | "clean-energy";
  num: string;
  title: string;
  subtitle: string;
  yieldLabel: string;
  annualRate: number;
  minPoints: number;
  benefit: string;
  impact: string;
  image: string;
  imageAlt: string;
  icon: typeof Store;
}

const INSTRUMENTS: WealthInstrument[] = [
  {
    id: "merchants",
    num: "01",
    title: "Local Merchants & Retail",
    subtitle: "High-street discounts & instant vouchers",
    yieldLabel: "5% – 25% Instant Off",
    annualRate: 0.15,
    minPoints: 50,
    benefit: "Redeem instantly at partner bakeries, hardware stores, and cafés in your ward.",
    impact: "Accelerates neighborhood SME revenue and keeps civic value circulating locally.",
    image: wealthMerchantsPhoto,
    imageAlt:
      "South African neighborhood bakery owner scanning a resident's CivicPoints QR discount voucher",
    icon: Store,
  },
  {
    id: "utility-bonds",
    num: "02",
    title: "Tokenised Utility Bonds",
    subtitle: "Fractional grid & national utility debt",
    yieldLabel: "7.8% – 9.2% p.a.",
    annualRate: 0.085,
    minPoints: 250,
    benefit: "Regular coupon yield accrued directly in your CivicRewards wealth wallet.",
    impact: "Funds substation upgrades, smart metering, and national grid resilience.",
    image: wealthUtilityBondsPhoto,
    imageAlt: "Modern South African electrical substation and smart grid telemetry cabinets",
    icon: Zap,
  },
  {
    id: "jozibonds",
    num: "03",
    title: "Fractional Municipality Bonds",
    subtitle: "City debt instruments (e.g., Jozibonds)",
    yieldLabel: "8.2% – 10.5% p.a.",
    annualRate: 0.094,
    minPoints: 150,
    benefit: "Predictable interest payouts backed by ring-fenced municipal revenue streams.",
    impact: "Finances water pipelines, road rehabilitation, and local ward infrastructure.",
    image: wealthMunicipalBondsPhoto,
    imageAlt:
      "Upgraded Johannesburg boulevard and municipal water infrastructure engineering works",
    icon: Building2,
  },
  {
    id: "clean-energy",
    num: "04",
    title: "Clean Energy Micro-Assets",
    subtitle: "Independent Power Producer (IPP) solar shares",
    yieldLabel: "9.5% – 11.4% p.a.",
    annualRate: 0.106,
    minPoints: 500,
    benefit: "Monthly revenue share from commercial rooftop and municipal microgrid generation.",
    impact: "Powers schools, traffic corridors, and community clinics without load-shedding.",
    image: wealthCleanEnergyPhoto,
    imageAlt:
      "South African community clinic and school fitted with rooftop solar microgrid panels",
    icon: Sun,
  },
];

interface CivicWealthSimulatorProps {
  points: number;
  onPointsChange: (pts: number) => void;
  onOpenMerchantModal: () => void;
}

export function CivicWealthSimulator({
  points,
  onPointsChange,
  onOpenMerchantModal,
}: CivicWealthSimulatorProps) {
  const [selectedId, setSelectedId] = useState<WealthInstrument["id"]>("merchants");
  const [reservedBanner, setReservedBanner] = useState<string | null>(null);

  const selected = INSTRUMENTS.find((i) => i.id === selectedId) ?? INSTRUMENTS[0]!;
  const SelectedIcon = selected.icon;
  const zarPrincipal = points * 1.25;
  const estAnnualYieldZar = zarPrincipal * selected.annualRate;
  const estFiveYearZar = zarPrincipal * Math.pow(1 + selected.annualRate, 5);
  const eligible = points >= selected.minPoints;

  const handleAction = () => {
    if (selected.id === "merchants") {
      onOpenMerchantModal();
      return;
    }
    setReservedBanner(
      `Allocation preview saved: ${points.toLocaleString()} CivicPoints (R${zarPrincipal.toLocaleString("en-ZA", { maximumFractionDigits: 0 })}) queued for ${selected.title}.`,
    );
  };

  return (
    <section id="civic-wealth" className="bg-[#000000] text-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-sm font-bold text-[#FBBF24]">Civic Wealth Engine</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] bg-gradient-to-b from-white via-white to-[#9CA3AF] bg-clip-text text-transparent text-balance">
              Turn Verified Civic Action Into Real Local Spend &amp; Municipal Yield
            </h2>
          </div>
          <p className="text-sm text-[#9CA3AF] max-w-md leading-relaxed">
            Simulate how CivicPoints convert into high-street discounts or fractional fixed-income
            assets funding South African infrastructure.
          </p>
        </div>

        {/* Lookbook-Style Expanding Card Strip + Details & Simulator Below Images */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-[#070B12] p-3 sm:p-4">
          {/* Desktop / Tablet: Clean Horizontal Expanding Image Strip */}
          <div className="hidden md:flex gap-2.5 h-[340px] lg:h-[395px]">
            {INSTRUMENTS.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedId(item.id);
                    setReservedBanner(null);
                  }}
                  onMouseEnter={() => {
                    setSelectedId(item.id);
                    setReservedBanner(null);
                  }}
                  onFocus={() => {
                    setSelectedId(item.id);
                    setReservedBanner(null);
                  }}
                  className={`group relative overflow-hidden text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus:outline-none ${
                    isSelected
                      ? "flex-[5.4] border border-[#3B82F6] bg-[#0B0F17]"
                      : "flex-[1] min-w-[82px] border border-white/10 bg-[#0B0F17] hover:border-white/30"
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition duration-500 ${
                      isSelected ? "brightness-100" : "brightness-70 group-hover:brightness-90"
                    }`}
                  />

                  {!isSelected && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/90 via-[#070B12]/20 to-transparent"
                    />
                  )}

                  {/* Selection Corner Handles on Active Frame */}
                  {isSelected && (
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

                  {isSelected ? (
                    <div className="pointer-events-none absolute left-4 top-4">
                      <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/92 px-3.5 py-1.5 shadow-lg backdrop-blur-md">
                        <span className="font-mono text-xs font-bold text-[#FBBF24]">
                          {item.title}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col items-start gap-1">
                      <span className="font-mono text-[11px] font-bold text-[#34D399] tabular-nums">
                        {item.num}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-white/95 line-clamp-2">
                        {item.title}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile: Clean Active Image + 4-Tile Thumbnail Selector */}
          <div className="md:hidden space-y-2.5">
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#3B82F6] bg-[#0B0F17]">
              <img
                src={selected.image}
                alt={selected.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute left-3 top-3">
                <div className="rounded-xl border border-[#34D399]/50 bg-[#0B0F17]/92 px-3 py-1 shadow-lg backdrop-blur-md">
                  <span className="font-mono text-xs font-bold text-[#FBBF24]">
                    {selected.title}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {INSTRUMENTS.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedId(item.id);
                      setReservedBanner(null);
                    }}
                    className={`relative h-16 overflow-hidden border transition cursor-pointer ${
                      isSelected ? "border-[#3B82F6]" : "border-white/15 opacity-75"
                    }`}
                  >
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B12]/92 via-[#070B12]/25 to-transparent"
                    />
                    <span className="absolute bottom-1.5 left-2 right-2 text-left font-mono text-[10px] font-bold text-[#34D399] truncate">
                      {item.num} · {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instrument Text Details + Portfolio Simulator BELOW the Images */}
          <div className="mt-3 rounded-xl border border-white/10 bg-[#0B0F17] p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 6 Cols: Item Narrative & Community Impact */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#34D399] tabular-nums">
                    {selected.num}
                  </span>
                  <span className="grid size-7 place-items-center rounded-lg bg-[#059669]/20 border border-[#34D399]/35 text-[#34D399]">
                    <SelectedIcon className="size-3.5" />
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#34D399]">
                    {selected.yieldLabel}
                  </span>
                  <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                    · Min {selected.minPoints} pts
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {selected.title}
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#FBBF24]">
                    {selected.subtitle}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[#D1D5DB] leading-relaxed">
                  {selected.benefit}
                </p>

                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    Community Impact
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#E5E7EB] leading-snug">
                    {selected.impact}
                  </p>
                </div>
              </div>

              {/* Right 6 Cols: Interactive CivicPoints Yield Simulator */}
              <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-6 space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#FBBF24]">
                    Portfolio Simulator
                  </span>
                  <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                    {points.toLocaleString()} pts
                  </span>
                </div>

                <input
                  type="range"
                  min={50}
                  max={25000}
                  step={50}
                  value={points}
                  onChange={(e) => {
                    onPointsChange(Number(e.target.value));
                    setReservedBanner(null);
                  }}
                  aria-label="Simulated CivicPoints balance"
                  className="w-full accent-[#D97706] cursor-pointer"
                />

                <div className="flex flex-wrap gap-1.5">
                  {[500, 2500, 10000, 20000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onPointsChange(preset);
                        setReservedBanner(null);
                      }}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition cursor-pointer tabular-nums ${
                        points === preset
                          ? "border-[#D97706] bg-[#D97706]/20 text-[#FBBF24]"
                          : "border-white/10 bg-white/5 text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      {preset.toLocaleString()} pts
                    </button>
                  ))}
                </div>

                <div className="border-y border-white/10 py-3.5 grid grid-cols-3 divide-x divide-white/10">
                  <div className="pr-3">
                    <span className="block text-[11px] font-mono text-[#9CA3AF]">Asset Value</span>
                    <span className="mt-1 block font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                      R{zarPrincipal.toLocaleString("en-ZA", { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="px-3">
                    <span className="block text-[11px] font-mono text-[#9CA3AF]">
                      {selected.id === "merchants" ? "Savings Value" : "Annual Yield"}
                    </span>
                    <span className="mt-1 block font-mono text-base sm:text-lg font-bold text-[#34D399] tabular-nums">
                      R{estAnnualYieldZar.toLocaleString("en-ZA", { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="pl-3">
                    <span className="block text-[11px] font-mono text-[#9CA3AF]">5-Yr Value</span>
                    <span className="mt-1 block font-mono text-base sm:text-lg font-bold text-[#FBBF24] tabular-nums">
                      R{estFiveYearZar.toLocaleString("en-ZA", { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>

                {reservedBanner && (
                  <div className="rounded-xl border border-[#059669]/40 bg-[#059669]/15 px-3.5 py-2.5 text-xs text-[#34D399] flex items-start gap-2">
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                    <span>{reservedBanner}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!eligible}
                  onClick={handleAction}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] transition disabled:opacity-45 cursor-pointer"
                >
                  <Wallet className="size-4" />
                  <span>
                    {!eligible
                      ? `Requires ${selected.minPoints} CivicPoints`
                      : selected.id === "merchants"
                        ? "Browse Local Merchant Vouchers"
                        : "Reserve Allocation Preview"}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-Left Square Indicator Strip (■ □ □ □) */}
          <div className="mt-3 flex items-center justify-between gap-4 px-0.5">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Civic Wealth Engine instruments"
            >
              {INSTRUMENTS.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Select ${item.title}`}
                    onClick={() => {
                      setSelectedId(item.id);
                      setReservedBanner(null);
                    }}
                    className={`size-2.5 transition cursor-pointer ${
                      isSelected
                        ? "bg-white border border-white"
                        : "bg-transparent border border-white/45 hover:border-white"
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
              {selected.num} / 0{INSTRUMENTS.length} · {selected.title}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
