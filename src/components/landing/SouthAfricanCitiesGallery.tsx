import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useDragToScroll } from "@/lib/useTouchGestures";

import sandtonPhoto from "@/assets/images/sandton_central_skyline_1795683228885.jpg";
import waterfallPhoto from "@/assets/images/waterfall_city_midrand_1795683229035.jpg";
import capeTownPhoto from "@/assets/images/cape_town_waterfront_1795683230219.jpg";
import umhlangaPhoto from "@/assets/images/umhlanga_arch_sunrise_1795683229944.jpg";
import zimbaliPhoto from "@/assets/images/zimbali_coastal_estate_1795685827751.jpg";
import knysnaPhoto from "@/assets/images/knysna_lagoon_heads_1795683230331.jpg";
import georgePhoto from "@/assets/images/george_garden_route_1795685828420.jpg";
import portAlfredPhoto from "@/assets/images/port_alfred_marina_1795685828607.jpg";

export interface CityHub {
  id: string;
  name: string;
  region: string;
  province: "Gauteng" | "Western Cape" | "KwaZulu-Natal" | "Eastern Cape";
  wardLabel: string;
  tagline: string;
  slaMetric: string;
  image: string;
}

const SA_CITIES: CityHub[] = [
  {
    id: "sandton",
    name: "Sandton Central",
    region: "City of Johannesburg",
    province: "Gauteng",
    wardLabel: "Ward 103 · 98.6% SLA",
    tagline: "Glass towers at golden hour, tree-lined boulevards, and synchronized smart signals.",
    slaMetric: "38 hrs avg close",
    image: sandtonPhoto,
  },
  {
    id: "waterfall",
    name: "Waterfall City, Midrand",
    region: "City of Johannesburg",
    province: "Gauteng",
    wardLabel: "Ward 115 · 99.1% SLA",
    tagline: "Solar-roofed commercial precinct, manicured parks, and rapid municipal telemetry.",
    slaMetric: "32 hrs avg close",
    image: waterfallPhoto,
  },
  {
    id: "cape-town",
    name: "Cape Town & V&A Waterfront",
    region: "City of Cape Town",
    province: "Western Cape",
    wardLabel: "Ward 54 · 99.4% SLA",
    tagline: "Table Mountain backdrop, modern harbor architecture, and pristine coastal promenade.",
    slaMetric: "29 hrs avg close",
    image: capeTownPhoto,
  },
  {
    id: "umhlanga",
    name: "Umhlanga Rocks & Arch",
    region: "eThekwini Metro",
    province: "KwaZulu-Natal",
    wardLabel: "Ward 35 · 97.8% SLA",
    tagline:
      "Iconic Umhlanga Arch and beachfront promenade at sunrise with clean urban infrastructure.",
    slaMetric: "41 hrs avg close",
    image: umhlangaPhoto,
  },
  {
    id: "zimbali",
    name: "Zimbali Coastal Resort & Estate",
    region: "KwaDukuza North Coast",
    province: "KwaZulu-Natal",
    wardLabel: "Ward 22 · 98.2% SLA",
    tagline:
      "Subtropical coastal forest meeting contemporary architecture and clean paved corridors.",
    slaMetric: "36 hrs avg close",
    image: zimbaliPhoto,
  },
  {
    id: "knysna",
    name: "Knysna Lagoon & The Heads",
    region: "Garden Route District",
    province: "Western Cape",
    wardLabel: "Ward 09 · 98.9% SLA",
    tagline:
      "Scenic lagoon waterfront, sustainable timber-and-glass architecture, and clean marina.",
    slaMetric: "34 hrs avg close",
    image: knysnaPhoto,
  },
  {
    id: "george",
    name: "George & Garden Route",
    region: "Garden Route District",
    province: "Western Cape",
    wardLabel: "Ward 19 · 99.0% SLA",
    tagline: "Outeniqua Mountains backdrop, green avenues, and municipal solar microgrid hubs.",
    slaMetric: "31 hrs avg close",
    image: georgePhoto,
  },
  {
    id: "port-alfred",
    name: "Port Alfred & Sunshine Coast",
    region: "Ndlambe Municipality",
    province: "Eastern Cape",
    wardLabel: "Ward 10 · 97.4% SLA",
    tagline:
      "Kowie River marina, coastal town infrastructure, and thriving local high-street partners.",
    slaMetric: "44 hrs avg close",
    image: portAlfredPhoto,
  },
];

const PROVINCE_FILTERS = [
  "All",
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
] as const;

export function SouthAfricanCitiesGallery() {
  const [province, setProvince] = useState<(typeof PROVINCE_FILTERS)[number]>("All");
  const filterBarRef = useRef<HTMLDivElement>(null);
  useDragToScroll(filterBarRef);

  const visibleCities =
    province === "All" ? SA_CITIES : SA_CITIES.filter((c) => c.province === province);

  return (
    <section
      id="sa-cities"
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-[#E5E7EB]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="font-mono text-sm font-bold tracking-[0.22em] uppercase text-[#059669]">
            National Municipal Footprint
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] text-balance">
            Live Across South Africa’s Premier Cities &amp; Coastal Hubs
          </h2>
        </div>

        {/* Province Filter Control */}
        <div
          ref={filterBarRef}
          className="touch-scroll-x drag-scroll max-w-full flex flex-nowrap sm:flex-wrap gap-1 rounded-xl border border-[#E5E7EB] bg-white p-1 self-start lg:self-auto"
        >
          {PROVINCE_FILTERS.map((prov) => (
            <button
              key={prov}
              type="button"
              onClick={() => setProvince(prov)}
              className={`min-h-[40px] sm:min-h-0 rounded-lg px-3 py-2 sm:py-1.5 text-xs font-semibold active:scale-95 transition cursor-pointer whitespace-nowrap shrink-0 ${
                province === prov
                  ? "bg-[#111827] text-white"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {prov}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleCities.map((city) => (
          <article
            key={city.id}
            className="group rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#D1D5DB]"
          >
            <div>
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B0F17]">
                <img
                  src={city.image}
                  alt={`${city.name} smart city infrastructure in ${city.province}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono text-white">
                  <span className="truncate">{city.province}</span>
                  <span className="text-[#34D399] font-semibold shrink-0 tabular-nums">
                    {city.slaMetric}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <p className="font-mono text-[11px] text-[#6B7280]">{city.wardLabel}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#111827] leading-snug">
                  {city.name}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                  {city.tagline}
                </p>
              </div>
            </div>

            <div className="px-4 sm:px-5 py-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2 bg-[#FAFAFA]">
              <span className="text-xs text-[#6B7280] truncate">{city.region}</span>
              <Link
                to="/councillor"
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:text-[#047857] active:scale-95 transition whitespace-nowrap shrink-0"
              >
                <span>Explore Wards</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
