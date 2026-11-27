import { useState } from "react";
import { Building2, CheckCircle2, Store, Sun, Wallet, Zap } from "lucide-react";

export interface WealthInstrument {
  id: "merchants" | "utility-bonds" | "jozibonds" | "clean-energy";
  title: string;
  subtitle: string;
  yieldLabel: string;
  annualRate: number;
  minPoints: number;
  benefit: string;
  impact: string;
  icon: typeof Store;
}

const INSTRUMENTS: WealthInstrument[] = [
  {
    id: "merchants",
    title: "Local Merchants & Retail",
    subtitle: "High-street discounts & instant vouchers",
    yieldLabel: "5% – 25% Instant Off",
    annualRate: 0.15,
    minPoints: 50,
    benefit: "Redeem instantly at partner bakeries, hardware stores, and cafés in your ward.",
    impact: "Accelerates neighborhood SME revenue and keeps civic value circulating locally.",
    icon: Store,
  },
  {
    id: "utility-bonds",
    title: "Tokenised Utility Bonds",
    subtitle: "Fractional grid & national utility debt",
    yieldLabel: "7.8% – 9.2% p.a.",
    annualRate: 0.085,
    minPoints: 250,
    benefit: "Regular coupon yield accrued directly in your CivicRewards wealth wallet.",
    impact: "Funds substation upgrades, smart metering, and national grid resilience.",
    icon: Zap,
  },
  {
    id: "jozibonds",
    title: "Fractional Municipality Bonds",
    subtitle: "City debt instruments (e.g., Jozibonds)",
    yieldLabel: "8.2% – 10.5% p.a.",
    annualRate: 0.094,
    minPoints: 150,
    benefit: "Predictable interest payouts backed by ring-fenced municipal revenue streams.",
    impact: "Finances water pipelines, road rehabilitation, and local ward infrastructure.",
    icon: Building2,
  },
  {
    id: "clean-energy",
    title: "Clean Energy Micro-Assets",
    subtitle: "Independent Power Producer (IPP) solar shares",
    yieldLabel: "9.5% – 11.4% p.a.",
    annualRate: 0.106,
    minPoints: 500,
    benefit: "Monthly revenue share from commercial rooftop and municipal microgrid generation.",
    impact: "Powers schools, traffic corridors, and community clinics without load-shedding.",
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
  const [selectedId, setSelectedId] = useState<WealthInstrument["id"]>("jozibonds");
  const [reservedBanner, setReservedBanner] = useState<string | null>(null);

  const selected = INSTRUMENTS.find((i) => i.id === selectedId)!;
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium tracking-[0.22em] uppercase text-[#FBBF24]">
              05 · Civic Wealth Engine
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] bg-gradient-to-b from-white via-white to-[#9CA3AF] bg-clip-text text-transparent text-balance">
              Turn Verified Civic Action Into Real Local Spend &amp; Municipal Yield
            </h2>
          </div>
          <p className="text-sm text-[#9CA3AF] max-w-md leading-relaxed">
            Simulate how CivicPoints convert into high-street discounts or fractional fixed-income
            assets funding South African infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 7 Cols: 4 Instrument Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {INSTRUMENTS.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReservedBanner(null);
                  }}
                  className={`text-left rounded-2xl border p-5 transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? "border-[#059669] bg-[#131926]"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`size-5 ${isSelected ? "text-[#34D399]" : "text-[#9CA3AF]"}`}
                      />
                      <span className="font-mono text-xs font-semibold text-[#34D399] tabular-nums">
                        {item.yieldLabel}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-base font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed">{item.subtitle}</p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-[#9CA3AF]">
                    <span className="tabular-nums">Min {item.minPoints} pts</span>
                    <span className={isSelected ? "text-[#FBBF24] font-semibold" : ""}>
                      {isSelected ? "Selected" : "Simulate →"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 5 Cols: Interactive Yield & Allocation Calculator */}
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#131926] p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
                <span className="font-mono font-medium text-[#FBBF24]">Portfolio Simulator</span>
                <span className="font-mono tabular-nums">{selected.yieldLabel}</span>
              </div>

              <h3 className="mt-2 font-display text-xl font-bold text-white">{selected.title}</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                {selected.benefit}
              </p>

              {/* Slider Section separated by hairlines */}
              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9CA3AF]">Simulated CivicPoints</span>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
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
                  className="mt-3 w-full accent-[#D97706] cursor-pointer"
                />
                <div className="mt-3 flex flex-wrap gap-1.5">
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
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tabular Projections separated cleanly */}
              <div className="mt-5 border-y border-white/10 py-4 grid grid-cols-3 divide-x divide-white/10">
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

              <p className="mt-4 text-xs text-[#9CA3AF] leading-relaxed">
                <strong className="text-white font-semibold">Community Impact:</strong>{" "}
                {selected.impact}
              </p>
            </div>

            <div className="mt-6 space-y-3">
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
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B45309] transition disabled:opacity-45 cursor-pointer"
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
      </div>
    </section>
  );
}
