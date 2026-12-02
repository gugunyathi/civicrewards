import React, { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Gift,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  Menu,
  Smartphone,
  Store,
  Tag,
  Ticket,
  Vote,
  Wallet,
  X,
} from "lucide-react";

import { PWAInstallButton } from "@/components/PWAInstallUI";
import { CivicLoopSection } from "@/components/landing/CivicLoopSection";
import { HeroProcessVideoLoop } from "@/components/landing/HeroProcessVideoLoop";
import { MotionReelsShowcase } from "@/components/landing/MotionReelsShowcase";
import { MultiStakeholderSection } from "@/components/landing/MultiStakeholderSection";
import { CivicWealthSimulator } from "@/components/landing/CivicWealthSimulator";
import saTraditionalUnityPhoto from "@/assets/images/sa_traditional_unity_eleven_1795772576689.jpg";
import thandiMokoenaPortrait from "@/assets/images/thandi_mokoena_portrait_1796054851894.jpg";
import siphoKhumaloPortrait from "@/assets/images/sipho_khumalo_portrait_clean_1796054871248.jpg";
import { submitPartnerInquiry } from "@/lib/partnerInquiry";
import { useBottomSheetDismiss, useDragToScroll } from "@/lib/useTouchGestures";

const CULTURAL_CONCEPTS = [
  {
    languages: "Sesotho · Setswana · Sepedi",
    word: "Letsema",
    translation: "Volunteering together for the common good.",
  },
  {
    languages: "isiZulu · isiXhosa",
    word: "iLima",
    translation: "Forming a community work party to restore our area.",
  },
  {
    languages: "Xitsonga",
    word: "Ndzima",
    translation: "Working and clearing shared ground side by side.",
  },
  {
    languages: "Tshivenda",
    word: "Davha",
    translation: "Gathering as one village to get the job done.",
  },
  {
    languages: "Afrikaans",
    word: "Saamtrek",
    translation: "Pulling together as a resilient neighborhood.",
  },
  {
    languages: "English",
    word: "Solidarity",
    translation: "Standing united in shared civic pride and mutual care.",
  },
];

const PARTNER_TRACKS = [
  {
    id: "suppliers",
    code: "Track 01 · Municipal Suppliers",
    title: "Gain a measurable SLA edge",
    bullets: [
      "Live outage telemetry & verified repair proof.",
      "Service Provider Excellence scoring across wards.",
      "Auditable B-BBEE SED and ESD impact ledger.",
    ],
    cta: "Sponsor Reward Pool",
  },
  {
    id: "businesses",
    code: "Track 02 · Local Ward Businesses",
    title: "Drive attributed high-street footfall",
    bullets: [
      "Zero upfront listing fees in your ward.",
      "Ward-locked coupons with zero ad waste.",
      "Official Community Champion leaderboard badge.",
    ],
    cta: "List Business Free",
  },
  {
    id: "corporate",
    code: "Track 03 · Corporate Advertisers",
    title: "Reach high-intent South African households",
    bullets: [
      "Target by province, metro, or residential ward.",
      "Built for solar, security, retail, and banking.",
      "Transparent ESG impact backed by real fixes.",
    ],
    cta: "Book Ad Inventory",
  },
];

interface PartnerTier {
  name: string;
  category: string;
  summary: string;
  popular?: boolean;
}

const PARTNER_TIERS: PartnerTier[] = [
  {
    name: "Local Retailer",
    category: "Ward SME",
    summary:
      "Publish ward-locked vouchers and track walk-in redemptions with local leaderboard visibility.",
    popular: false,
  },
  {
    name: "Ward Sponsor",
    category: "Single Ward",
    summary:
      "Sponsor a dedicated ward with exclusive banner placement, monthly telemetry, and a Community Champion seal.",
    popular: false,
  },
  {
    name: "Regional Supplier",
    category: "Metro Fleet",
    summary:
      "Unlock metro-wide fault telemetry, priority SLA closure verification, and B-BBEE SED / ESD certificates.",
    popular: true,
  },
  {
    name: "Metro Corporate",
    category: "National / Enterprise",
    summary:
      "Deploy multi-metro inventory, custom ESG & risk intelligence feeds, and dedicated ERP / API webhooks.",
    popular: false,
  },
];

const MERCHANT_DEALS = [
  {
    id: "m1",
    category: "discounts" as const,
    merchant: "SPAR Braamfontein",
    badge: "15% Off",
    title: "15% Off Whole Grocery Basket",
    pointsCost: 75,
    location: "Ward 67 · Johannesburg Central",
    desc: "Valid on fresh produce, bakery, and household essentials at checkout.",
    code: "SPAR-CIVIC-15",
  },
  {
    id: "m2",
    category: "discounts" as const,
    merchant: "BuildIt Soweto",
    badge: "10% Off",
    title: "10% Off Hardware, Paint & Tools",
    pointsCost: 100,
    location: "Ward 34 · Soweto",
    desc: "Redeemable on building materials, paint, and home maintenance supplies.",
    code: "BUILD-SOW-10",
  },
  {
    id: "m3",
    category: "discounts" as const,
    merchant: "Maboneng Craft Roastery",
    badge: "20% Off",
    title: "20% Off Coffee & Breakfasts",
    pointsCost: 50,
    location: "Ward 123 · Maboneng",
    desc: "Handcrafted espresso and breakfast plates for local ward reporters.",
    code: "MABO-ROAST-20",
  },
  {
    id: "m4",
    category: "discounts" as const,
    merchant: "Cape Union Mart Rosebank",
    badge: "12% Off",
    title: "12% Off Outdoor & Safety Gear",
    pointsCost: 90,
    location: "Ward 117 · Rosebank",
    desc: "Valid on high-vis jackets, work boots, and weatherproof gear.",
    code: "CUM-OUTDOOR-12",
  },
  {
    id: "m5",
    category: "giveaways" as const,
    merchant: "Mama K's Bakery",
    badge: "Free Item",
    title: "Free Freshly Baked Artisan Loaf",
    pointsCost: 60,
    location: "Ward 45 · Alexandra",
    desc: "Claim one warm sourdough or farmhouse loaf daily while stock lasts.",
    code: "MAMA-BREAD-FREE",
  },
  {
    id: "m6",
    category: "giveaways" as const,
    merchant: "EcoAqua Water Station",
    badge: "Free Refill",
    title: "Free 10L Pure Mineral Water Refill",
    pointsCost: 40,
    location: "Ward 88 · Randburg",
    desc: "Refill home dispensers with UV-filtered mineral spring water.",
    code: "ECO-AQUA-10L",
  },
  {
    id: "m7",
    category: "giveaways" as const,
    merchant: "Metro Express Wash",
    badge: "Free Service",
    title: "Free Executive Car Wash & Shine",
    pointsCost: 120,
    location: "Ward 103 · Sandton",
    desc: "Full exterior eco-wash and interior vacuum by a local youth enterprise.",
    code: "WASH-EXPRESS-100",
  },
  {
    id: "m8",
    category: "promotional" as const,
    merchant: "CivicRewards Store",
    badge: "Ward Gear",
    title: "Civic Champion Organic Canvas Tote",
    pointsCost: 150,
    location: "Ward Pickup / Delivery",
    desc: "Heavy-duty canvas tote printed with your local ward number.",
    code: "CIVIC-TOTE-SA",
  },
  {
    id: "m9",
    category: "promotional" as const,
    merchant: "CivicRewards Store",
    badge: "Ward Gear",
    title: "Ward Hero Embroidered Field Cap",
    pointsCost: 200,
    location: "Ward Pickup / Delivery",
    desc: "Breathable cotton cap with South African emblem and ward badge.",
    code: "HERO-CAP-2026",
  },
  {
    id: "m10",
    category: "promotional" as const,
    merchant: "CivicRewards Store",
    badge: "Ward Gear",
    title: "Insulated Steel Bottle (750ml)",
    pointsCost: 250,
    location: "Ward Pickup / Delivery",
    desc: "Supports plastic-free ward cleanup drives across South Africa.",
    code: "BOTTLE-STEEL-750",
  },
];

interface Testimonial {
  quote: string;
  name: string;
  role: string;
  metro: string;
  image?: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "CivicRewards cut four hours daily of manual outage report triage from my schedule, saving me time to focus directly on assisting residents with real service delivery issues.",
    name: "Councillor Mark Van Der Merwe",
    role: "Ward 115",
    metro: "City of Johannesburg",
    image: "/assets/aistudio/image_739836aa_82c30e0e.jpg",
  },
  {
    quote:
      "Our SED spend finally carries auditable proof. Sponsoring ward reward pools accelerated outage verification and cut repeat street-fault complaints within two quarters.",
    name: "Thandi Mokoena",
    role: "Transformation Lead · National Infrastructure Supplier",
    metro: "Johannesburg & Ekurhuleni",
    image: thandiMokoenaPortrait,
  },
  {
    quote:
      "The ward telemetry ledger gave our engineering crews clean GPS coordinates and indisputable before-and-after sign-off for the first time.",
    name: "Sipho Khumalo",
    role: "Managing Director · Civics Engineering Group",
    metro: "eThekwini & Gauteng",
    image: siphoKhumaloPortrait,
  },
];

const FAQS = [
  {
    q: "Do partner payments go to the municipality?",
    a: "No. Partner and sponsor contributions fund citizen reward pools, GPS/photo verification, and platform telemetry. CivicRewards operates as an independent public-service loyalty network working alongside municipal channels across South Africa.",
  },
  {
    q: "How is a municipal repair verified before CivicPoints are issued?",
    a: "Every closed ticket requires timestamped before-and-after photographic evidence, matching GPS coordinates within the logged ward boundary, and secondary citizen confirmation before CivicPoints are released.",
  },
  {
    q: "How do local retailers and ward sponsors verify customer redemptions?",
    a: "Residents generate a single-use ward voucher code in the app or present a QR code at checkout. Merchants log redemptions immediately with zero POS hardware changes required.",
  },
  {
    q: "Can citizens install CivicRewards as a mobile app without an app store?",
    a: "Yes. CivicRewards is a full Progressive Web App (PWA) built for iOS, Android, and desktop browsers with offline caching for ward reports and digital vouchers.",
  },
];

const SA_METROS = [
  "City of Johannesburg",
  "City of Cape Town",
  "eThekwini Municipality",
  "City of Tshwane",
  "Ekurhuleni",
  "Nelson Mandela Bay",
  "Garden Route / Knysna / George",
  "Mangaung Municipality",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "CivicRewards South Africa — Smart City Intelligence & Public Service Loyalty",
      },
      {
        name: "description",
        content:
          "Fix South Africa. Reward Citizens. Grow Your Business. Verified public service delivery telemetry, ward accountability, and local economic rewards across South Africa.",
      },
      {
        property: "og:title",
        content: "CivicRewards South Africa — Smart City Intelligence & Public Service Loyalty",
      },
      {
        property: "og:description",
        content:
          "Turn verified municipal repairs into instant neighborhood spend, B-BBEE SED impact, and municipal wealth across South Africa.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function SAFlagMark() {
  return (
    <span
      className="inline-block h-3.5 w-5 overflow-hidden rounded-[2px] border border-white/20 shrink-0"
      title="South Africa"
    >
      <svg viewBox="0 0 900 600" className="h-full w-full" aria-label="Flag of South Africa">
        <path d="M0 0h900v300H0z" fill="#E03C31" />
        <path d="M0 300h900v300H0z" fill="#002395" />
        <path d="M0 0l450 300L0 600h120l330-220H900V220H450L120 0H0z" fill="#FFFFFF" />
        <path d="M0 30l405 270L0 570h90l315-210H900V240H395L90 30H0z" fill="#007A4D" />
        <path d="M0 60l360 240L0 540z" fill="#FFB612" />
        <path d="M0 90l315 210L0 510z" fill="#000000" />
      </svg>
    </span>
  );
}

function Index() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTrackTab, setActiveTrackTab] = useState<"suppliers" | "businesses" | "corporate">(
    "suppliers",
  );
  const [activeTierTab, setActiveTierTab] = useState<string>("Local Retailer");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Modal & Inquiry State
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Become a CivicRewards Partner");
  const [modalTrack, setModalTrack] = useState("Regional Supplier");
  const [modalSubmitted, setModalSubmitted] = useState(false);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    company: "",
    metro: "City of Johannesburg",
    notes: "",
    website: "",
  });

  // Civic Wealth & Merchant Redemption State
  const [simulatedPoints, setSimulatedPoints] = useState(1500);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [merchantCategory, setMerchantCategory] = useState<
    "all" | "discounts" | "giveaways" | "promotional"
  >("all");
  const [claimedCodes, setClaimedCodes] = useState<Record<string, string>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [merchantNotice, setMerchantNotice] = useState<string | null>(null);

  const trackTabsRef = React.useRef<HTMLDivElement>(null);
  const tierTabsRef = React.useRef<HTMLDivElement>(null);
  const merchantTabsRef = React.useRef<HTMLDivElement>(null);
  useDragToScroll(trackTabsRef);
  useDragToScroll(tierTabsRef);
  useDragToScroll(merchantTabsRef);

  const partnerSheet = useBottomSheetDismiss({ onClose: () => setPartnerModalOpen(false) });
  const merchantSheet = useBottomSheetDismiss({ onClose: () => setMerchantModalOpen(false) });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prevScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });

    return () => {
      window.history.scrollRestoration = prevScrollRestoration;
    };
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenModal = (
    title = "Become a CivicRewards Partner",
    track = "Regional Supplier",
  ) => {
    setModalTitle(title);
    setModalTrack(track);
    setModalSubmitted(false);
    setModalError(null);
    setPartnerModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email) return;
    setModalSubmitting(true);
    setModalError(null);
    try {
      await submitPartnerInquiry({
        data: {
          fullName: formData.fullName,
          email: formData.email,
          company: formData.company,
          metro: formData.metro,
          track: modalTrack,
          notes: formData.notes,
          website: formData.website,
        },
      });
      setModalSubmitted(true);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not submit inquiry.");
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleClaimMerchantDeal = (deal: (typeof MERCHANT_DEALS)[0]) => {
    if (claimedCodes[deal.id]) return;
    if (simulatedPoints < deal.pointsCost) {
      setMerchantNotice(
        `You need ${deal.pointsCost} CivicPoints for this offer. Adjust the wealth simulator or select a lower-point offer.`,
      );
      return;
    }
    setMerchantNotice(null);
    setSimulatedPoints((pts) => Math.max(0, pts - deal.pointsCost));
    setClaimedCodes((prev) => ({ ...prev, [deal.id]: deal.code }));
  };

  const handleCopyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const filteredTracks = PARTNER_TRACKS.filter((t) => t.id === activeTrackTab);
  const filteredDeals = MERCHANT_DEALS.filter((d) =>
    merchantCategory === "all" ? true : d.category === merchantCategory,
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-body text-[#111827] overflow-x-clip selection:bg-[#059669] selection:text-white">
      {/* 1. MINIMALIST STICKY HEADER (Single Horizontal Bar) */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-[#FAFAFA]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex min-h-[64px] sm:min-h-[76px] max-w-[1440px] items-center justify-between gap-2 sm:gap-4 px-3 py-2 sm:py-2.5 sm:px-6 lg:px-8">
          {/* Zone 1: Official Icon + Navy Blue Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/Civic_Rewards_Official_Icon_48065d19.png"
              alt="CivicRewards Official Icon"
              className="h-7 sm:h-9 xl:h-10 w-auto object-contain shrink-0 mix-blend-multiply"
            />
            <span className="font-display text-[1.15rem] sm:text-[clamp(1.25rem,2.1vw,2.1rem)] font-extrabold leading-none tracking-[-0.03em] text-[#0B2545]">
              CivicRewards
            </span>
          </Link>

          {/* Zone 2: Primary Directory Links on Same Horizontal Bar */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-3 2xl:gap-4 text-[12px] font-medium text-[#6B7280]"
          >
            <Link
              to="/candidates"
              className="inline-flex items-center gap-1.5 text-[#111827] hover:text-[#D97706] transition whitespace-nowrap shrink-0"
            >
              <Vote className="size-3.5 text-[#D97706]" />
              <span>2026 Election Candidates</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
            <span className="text-[#E5E7EB] shrink-0">|</span>
            <button
              type="button"
              onClick={() => setMerchantModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#111827] hover:text-[#059669] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Store className="size-3.5 text-[#059669]" />
              <span>Browse Ward Rewards</span>
            </button>
          </nav>

          {/* Zone 3: Distinct-Colored Action Buttons + Floating Burger Dropdown Card */}
          <div className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/councillor"
              className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1 sm:gap-1.5 rounded-lg bg-[#059669] px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-95 whitespace-nowrap shrink-0"
            >
              <Building2 className="size-3.5 shrink-0" />
              <span>Councillors</span>
            </Link>

            <Link
              to="/ReportApp"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span>Resident App</span>
            </Link>

            <div className="hidden xl:block shrink-0">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              type="button"
              onClick={() => handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#374151] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Become a Partner</span>
              <ArrowRight className="size-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="grid size-10 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#111827] transition hover:border-[#111827]/30 active:scale-95 xl:hidden shrink-0 cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>

            {/* Floating Burger Dropdown Card over the page */}
            {isMobileMenuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] xl:hidden"
                />
                <div
                  role="menu"
                  aria-label="Navigation menu"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(calc(100vw-2rem),340px)] rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-2xl xl:hidden"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href="#how-it-works"
                      onClick={(e) => scrollToSection(e, "how-it-works")}
                      className="min-h-[44px] flex items-center rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] active:scale-[0.98]"
                    >
                      How It Works
                    </a>
                    <a
                      href="#civic-loop"
                      onClick={(e) => scrollToSection(e, "civic-loop")}
                      className="min-h-[44px] flex items-center rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] active:scale-[0.98]"
                    >
                      Civic Economy Loop
                    </a>
                    <a
                      href="#civic-wealth"
                      onClick={(e) => scrollToSection(e, "civic-wealth")}
                      className="min-h-[44px] flex items-center rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] active:scale-[0.98]"
                    >
                      Civic Wealth
                    </a>
                    <a
                      href="#partners"
                      onClick={(e) => scrollToSection(e, "partners")}
                      className="min-h-[44px] flex items-center rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] active:scale-[0.98]"
                    >
                      Partners &amp; Tiers
                    </a>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-[#E5E7EB] pt-2.5">
                    <Link
                      to="/councillor"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.98]"
                    >
                      <Building2 className="size-3.5 shrink-0" />
                      <span>Councillors</span>
                    </Link>
                    <Link
                      to="/ReportApp"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF] active:scale-[0.98]"
                    >
                      <Smartphone className="size-3.5 shrink-0" />
                      <span>Resident App</span>
                    </Link>
                    <Link
                      to="/candidates"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#D97706] active:scale-[0.98]"
                    >
                      <Vote className="size-3.5 text-[#D97706] shrink-0" />
                      <span>Candidates</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setMerchantModalOpen(true);
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] active:scale-[0.98] cursor-pointer"
                    >
                      <Store className="size-3.5 text-[#059669] shrink-0" />
                      <span>Ward Rewards</span>
                    </button>
                  </div>

                  <div className="mt-2 flex flex-col gap-1.5 border-t border-[#E5E7EB] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleOpenModal("Become a CivicRewards Partner", "Regional Supplier");
                      }}
                      className="min-h-[44px] inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#374151] active:scale-[0.98] cursor-pointer sm:hidden"
                    >
                      <span>Become a Partner</span>
                      <ArrowRight className="size-3.5 shrink-0" />
                    </button>
                    <PWAInstallButton variant="drawer" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="pb-16 md:pb-0">
        {/* 2. EDITORIAL HERO SECTION */}
        <section className="border-b border-[#E5E7EB] bg-[#FAFAFA] py-10 sm:py-14 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-10 lg:gap-14">
              <div className="space-y-5 sm:space-y-6 min-w-0">
                <p className="font-mono text-xs sm:text-sm font-bold text-[#059669]">
                  A Public Service Delivery Loyalty Platform
                </p>

                <h1 className="font-display text-[clamp(1.75rem,3vw,3.15rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#111827] text-balance">
                  Fix South Africa. Reward Citizens. Grow Local Business.
                </h1>

                <p className="max-w-xl text-sm sm:text-base text-[#6B7280] leading-relaxed">
                  CivicRewards is a public service delivery loyalty platform and Smart City
                  Intelligence platform that transforms verified public service outage reporting and
                  civic action into a catalyst for resilient infrastructure, efficient public
                  service delivery, and thriving local economies and municipalities.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-semibold text-white transition hover:bg-[#059669] cursor-pointer whitespace-nowrap"
                  >
                    <span>Become a Partner</span>
                    <ArrowRight className="size-4 shrink-0" />
                  </button>

                  <Link
                    to="/ReportApp"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] whitespace-nowrap"
                  >
                    <Smartphone className="size-4 text-[#059669] shrink-0" />
                    <span>Open Resident App</span>
                  </Link>
                </div>
              </div>

              <div className="min-w-0 w-full">
                <HeroProcessVideoLoop />
              </div>
            </div>
          </div>
        </section>

        {/* THE CIVIC LOOP (HOW IT WORKS) */}
        <CivicLoopSection />

        {/* CIVIC ECONOMY LOOP SHOWCASE */}
        <MotionReelsShowcase />

        {/* MULTI-STAKEHOLDER VALUE LOOKBOOK */}
        <MultiStakeholderSection onOpenPartnerModal={handleOpenModal} />

        {/* 8. CIVIC WEALTH ENGINE */}
        <CivicWealthSimulator onOpenMerchantModal={() => setMerchantModalOpen(true)} />

        {/* 9. UNITY ACROSS LANGUAGES STRIP */}
        <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-[#0B0F17] py-8 sm:py-10 lg:py-12 text-white">
          <img
            src={saTraditionalUnityPhoto}
            alt="Eleven diverse South African citizens in traditional and heritage attire smiling together outdoors"
            referrerPolicy="no-referrer"
            className="hidden lg:block pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_26%]"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070B12]/90 via-[#070B12]/35 to-[#070B12]/92"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="font-mono text-xs sm:text-sm font-bold text-[#34D399]">
                  National Civic Ethos
                </p>
                <h2 className="mt-1 font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                  Shared Responsibility Across All South Africans
                </h2>
              </div>
              <p className="text-xs font-medium text-[#E5E7EB] drop-shadow-sm">
                One cooperative standard rooted in local community traditions.
              </p>
            </div>

            {/* Mobile / Tablet: Uncropped 16:9 Showcase Frame Keeping All 11 Citizens Visible */}
            <div className="lg:hidden mt-4 mb-3.5 overflow-hidden rounded-xl border border-white/15 bg-[#070B12] shadow-lg">
              <img
                src={saTraditionalUnityPhoto}
                alt="Eleven diverse South African citizens in traditional and heritage attire smiling together outdoors"
                referrerPolicy="no-referrer"
                className="aspect-[16/9] max-h-[240px] w-full object-cover object-[center_20%]"
              />
            </div>

            <div className="mt-0 lg:mt-24 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {CULTURAL_CONCEPTS.map((concept) => (
                <div
                  key={concept.word}
                  className="rounded-xl border border-white/15 bg-[#0B0F17]/82 px-3 py-2.5 backdrop-blur-md shadow-md flex flex-col justify-between gap-1"
                >
                  <div>
                    <p className="font-mono text-[10px] leading-tight font-semibold text-[#34D399]">
                      {concept.languages}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-bold leading-tight text-white">
                      {concept.word}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#E5E7EB] leading-snug">{concept.translation}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. PARTNERSHIP TRACKS & PARTNER TIERS (MINIMAL) */}
        <section
          id="partners"
          className="border-b border-[#DFD9CC] bg-[#F5F2EB] py-10 sm:py-12 text-[#141920]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
              <div>
                <p className="font-mono text-xs font-bold text-[#065F46]">
                  Partnership Tracks &amp; Tiers
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141920]">
                  Fund Service Delivery. Capture Commercial &amp; ESG Returns.
                </h2>
              </div>

              <div
                ref={trackTabsRef}
                role="tablist"
                aria-label="Filter partnership tracks"
                className="touch-scroll-x drag-scroll max-w-full inline-flex flex-nowrap sm:flex-wrap items-center gap-1 rounded-xl border border-[#DFD9CC] bg-[#EBE6DA] p-1 self-start lg:self-auto"
              >
                {(
                  [
                    { id: "suppliers", label: "Municipal Suppliers" },
                    { id: "businesses", label: "Local Businesses" },
                    { id: "corporate", label: "Corporate Advertisers" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTrackTab === tab.id}
                    onClick={() => setActiveTrackTab(tab.id)}
                    className={`min-h-[40px] sm:min-h-0 rounded-lg px-3 py-2 sm:py-1 text-xs font-semibold active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTrackTab === tab.id
                        ? "bg-[#062820] text-white shadow-sm"
                        : "text-[#4B5563] hover:text-[#141920]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Selected Track Row */}
            <div className="mb-7">
              {filteredTracks.map((track) => {
                const isSuppliers = track.id === "suppliers";
                return (
                  <div
                    key={track.id}
                    className={`flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border p-4 sm:p-5 ${
                      isSuppliers
                        ? "border-[#0D4437] bg-[#062820] text-white"
                        : "border-[#DFD9CC] bg-white text-[#141920]"
                    }`}
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span
                          className={`font-mono text-xs font-bold ${
                            isSuppliers
                              ? "text-[#34D399]"
                              : track.id === "corporate"
                                ? "text-[#92400E]"
                                : "text-[#065F46]"
                          }`}
                        >
                          {track.code}
                        </span>
                        <h3
                          className={`font-display text-lg font-bold ${
                            isSuppliers ? "text-white" : "text-[#141920]"
                          }`}
                        >
                          {track.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                        {track.bullets.map((bullet) => (
                          <span
                            key={bullet}
                            className={`inline-flex items-center gap-1.5 text-xs ${
                              isSuppliers ? "text-[#D1FAE5]/90" : "text-[#4B5563]"
                            }`}
                          >
                            <CheckCircle2
                              className={`size-3.5 shrink-0 ${
                                isSuppliers
                                  ? "text-[#34D399]"
                                  : track.id === "corporate"
                                    ? "text-[#B45309]"
                                    : "text-[#059669]"
                              }`}
                            />
                            <span>{bullet}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenModal(track.cta, track.code)}
                      className={`inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer shrink-0 whitespace-nowrap ${
                        isSuppliers
                          ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                          : "bg-[#062820] text-white hover:bg-[#065F46]"
                      }`}
                    >
                      <span>{track.cta}</span>
                      <ArrowRight className="size-3.5 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tabbed Loyalty Partner Tiers */}
            <div id="tiers" className="border-t border-[#DFD9CC] pt-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight text-[#141920]">
                    Loyalty Partner Tiers
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    Select a tier to view scope and reach out directly to configure your rollout.
                  </p>
                </div>

                <div
                  ref={tierTabsRef}
                  role="tablist"
                  aria-label="Filter loyalty partner tiers"
                  className="touch-scroll-x drag-scroll max-w-full inline-flex flex-nowrap sm:flex-wrap items-center gap-1 rounded-xl border border-[#DFD9CC] bg-[#EBE6DA] p-1 self-start lg:self-auto"
                >
                  {PARTNER_TIERS.map((tier) => (
                    <button
                      key={tier.name}
                      type="button"
                      role="tab"
                      aria-selected={activeTierTab === tier.name}
                      onClick={() => setActiveTierTab(tier.name)}
                      className={`min-h-[40px] sm:min-h-0 rounded-lg px-3 py-2 sm:py-1 text-xs font-semibold active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0 ${
                        activeTierTab === tier.name
                          ? "bg-[#062820] text-white shadow-sm"
                          : "text-[#4B5563] hover:text-[#141920]"
                      }`}
                    >
                      {tier.name}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const tier =
                  PARTNER_TIERS.find((t) => t.name === activeTierTab) ?? PARTNER_TIERS[0]!;
                return (
                  <div
                    className={`flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border p-4 sm:p-5 ${
                      tier.popular
                        ? "border-[#10B981]/60 bg-[#062820] text-white"
                        : "border-[#DFD9CC] bg-white text-[#141920]"
                    }`}
                  >
                    <div className="min-w-0 max-w-3xl space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span
                          className={`font-mono text-xs font-bold ${
                            tier.popular ? "text-[#34D399]" : "text-[#065F46]"
                          }`}
                        >
                          {tier.category}
                        </span>
                        <h4 className="font-display text-lg font-bold">{tier.name}</h4>
                        {tier.popular && (
                          <span className="font-mono text-[11px] font-semibold text-[#FBBF24]">
                            Recommended
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs sm:text-sm leading-relaxed ${
                          tier.popular ? "text-[#D1FAE5]/90" : "text-[#4B5563]"
                        }`}
                      >
                        {tier.summary}
                      </p>
                    </div>

                    <a
                      href={`mailto:partner@civicrewards.co.za?subject=${encodeURIComponent(
                        `CivicRewards Loyalty Partner Tier — ${tier.name}`,
                      )}`}
                      className={`min-h-[44px] inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold active:scale-[0.98] transition shrink-0 text-center sm:whitespace-nowrap ${
                        tier.popular
                          ? "bg-[#10B981] text-[#041B15] hover:bg-[#34D399]"
                          : "bg-[#062820] text-white hover:bg-[#065F46]"
                      }`}
                    >
                      <Mail className="size-3.5 shrink-0" />
                      <span className="break-all sm:break-normal">
                        Reach out · partner@civicrewards.co.za
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0" />
                    </a>
                  </div>
                );
              })()}
            </div>
          </div>
        </section>

        {/* 11. TESTIMONIALS & GOVERNANCE FAQ */}
        <section className="border-b border-white/10 bg-[#0D1422] py-16 sm:py-22 text-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Editorial Header Bar */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8 mb-10">
              <div className="max-w-2xl">
                <p className="font-mono text-sm font-bold text-[#38BDF8]">Testimonials</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance">
                  Trusted by Ward Leaders &amp; Infrastructure Partners
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#94A3B8]">
                <span>Auditable B-BBEE SED &amp; ESD Ledger</span>
                <span aria-hidden="true" className="text-white/25">
                  /
                </span>
                <span>GPS &amp; Photo Closure Sign-Off</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Left 6 Cols: Testimonials */}
              <div className="lg:col-span-6 space-y-5">
                {TESTIMONIALS.map((item) => (
                  <blockquote
                    key={item.name}
                    className="rounded-2xl border border-white/10 bg-[#131C2E] p-6 sm:p-7"
                  >
                    <div
                      aria-hidden="true"
                      className="font-display text-4xl leading-none font-bold text-[#38BDF8]/80 select-none mb-2"
                    >
                      &ldquo;
                    </div>
                    <p className="text-sm sm:text-base text-[#F1F5F9] leading-relaxed">
                      {item.quote}
                    </p>
                    <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="size-14 rounded-xl object-cover object-[center_20%] border border-white/20 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{item.name}</p>
                          <p className="text-xs text-[#94A3B8]">{item.role}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#38BDF8]">
                        {item.metro}
                      </span>
                    </footer>
                  </blockquote>
                ))}
              </div>

              {/* Right 6 Cols: Distinct Light-Themed Governance & Mechanics FAQ */}
              <div className="lg:col-span-6 rounded-2xl border border-[#DFD9CC] bg-[#F5F2EB] p-6 sm:p-7 text-[#141920] shadow-lg">
                <div className="mb-5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#065F46]">
                      Governance &amp; Mechanics
                    </p>
                    <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-[#141920]">
                      Frequently Asked Questions
                    </h3>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#DFD9CC] bg-white divide-y divide-[#E5E7EB]">
                  {FAQS.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faq.q}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="flex w-full items-start sm:items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#F9FAFB] cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="font-mono text-xs font-bold text-[#059669] tabular-nums pt-0.5 shrink-0">
                              0{idx + 1}.
                            </span>
                            <span className="text-sm font-semibold text-[#111827]">{faq.q}</span>
                          </div>
                          <ChevronDown
                            className={`size-4 shrink-0 text-[#6B7280] transition-transform duration-200 mt-0.5 sm:mt-0 ${
                              isOpen ? "rotate-180 text-[#059669]" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-5 pl-11 text-sm text-[#4B5563] leading-relaxed">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 12. QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-white/10 bg-[#0B0F17] text-white pt-12 pb-24 md:pb-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2 max-w-md">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/Civic_Rewards_Official_Icon_48065d19.png"
                  alt="CivicRewards emblem"
                  className="size-7 rounded-md bg-white p-0.5 object-contain"
                />
                <span className="font-display text-base font-bold tracking-tight text-white">
                  CivicRewards South Africa
                </span>
                <SAFlagMark />
              </div>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Public service delivery telemetry, ward accountability, and local economic rewards
                across South African municipalities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-[#D1D5DB]">
              <Link to="/ReportApp" className="hover:text-white transition whitespace-nowrap">
                Resident App
              </Link>
              <Link to="/councillor" className="hover:text-white transition whitespace-nowrap">
                Ward Directory
              </Link>
              <Link to="/candidates" className="hover:text-white transition whitespace-nowrap">
                2026 Candidates
              </Link>
              <Link to="/privacy" className="hover:text-white transition whitespace-nowrap">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-white transition whitespace-nowrap">
                Terms
              </Link>
              <PWAInstallButton variant="compact" />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-[#6B7280]">
            <span>© 2026 CivicRewards SA (Pty) Ltd · Sandton, Johannesburg</span>
            <span>civicrewards.co.za · Independent Public Service Loyalty Platform</span>
          </div>
        </div>
      </footer>

      {/* MOBILE FROSTED-GLASS BOTTOM NAVIGATION BAR (PWA Mobile-First) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-[#FAFAFA]/92 backdrop-blur-lg md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-14 grid-cols-4 items-center px-2">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827] active:scale-95 transition"
          >
            <Home className="size-4 text-[#059669]" />
            <span>Home</span>
          </a>
          <Link
            to="/ReportApp"
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827] active:scale-95 transition"
          >
            <MapPin className="size-4 text-[#D97706]" />
            <span>Report</span>
          </Link>
          <a
            href="#civic-wealth"
            onClick={(e) => scrollToSection(e, "civic-wealth")}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827] active:scale-95 transition"
          >
            <Wallet className="size-4 text-[#059669]" />
            <span>Rewards</span>
          </a>
          <button
            type="button"
            onClick={() => handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827] active:scale-95 transition cursor-pointer"
          >
            <LayoutGrid className="size-4 text-[#111827]" />
            <span>Partner</span>
          </button>
        </div>
      </nav>

      {/* PARTNER INQUIRY MODAL */}
      {partnerModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPartnerModalOpen(false);
          }}
        >
          <div
            style={partnerSheet.sheetStyle}
            className="mobile-sheet-enter relative w-full max-w-lg max-h-[92dvh] sm:max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-8 safe-bottom-pb shadow-2xl"
          >
            <div
              {...partnerSheet.handleProps}
              className="sm:hidden mx-auto mb-3 flex w-full justify-center py-1 touch-none cursor-grab"
              aria-hidden="true"
            >
              <span className="h-1.5 w-11 rounded-full bg-[#111827]/20" />
            </div>

            <button
              type="button"
              onClick={() => setPartnerModalOpen(false)}
              aria-label="Close partner modal"
              className="absolute right-4 top-4 grid size-10 sm:size-8 place-items-center rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#111827] active:scale-95 cursor-pointer"
            >
              <X className="size-4" />
            </button>

            {modalSubmitted ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto grid size-12 place-items-center rounded-full bg-[#059669]/10 text-[#059669]">
                  <CheckCircle2 className="size-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#111827]">
                  Partnership Inquiry Logged
                </h3>
                <p className="text-sm text-[#6B7280] max-w-sm mx-auto">
                  Thank you, {formData.fullName}. Our onboarding team will reach out to{" "}
                  <span className="font-medium text-[#111827]">{formData.email}</span> regarding{" "}
                  {modalTrack} in {formData.metro}.
                </p>
                <button
                  type="button"
                  onClick={() => setPartnerModalOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#059669] active:scale-[0.98] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div {...partnerSheet.handleProps} className="pr-10">
                  <p className="font-mono text-[11px] font-medium text-[#059669]">{modalTrack}</p>
                  <h3
                    id="partner-modal-title"
                    className="mt-1 font-display text-xl font-bold text-[#111827]"
                  >
                    {modalTitle}
                  </h3>
                </div>

                {modalError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {modalError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="Thabo Mokoena"
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-base sm:text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1">
                      Work Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="thabo@company.co.za"
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-base sm:text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1">
                      Organization / Business
                    </label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      placeholder="e.g. Sandton Civil Works"
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-base sm:text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1">
                      Target Metro / Hub
                    </label>
                    <select
                      value={formData.metro}
                      onChange={(e) => setFormData({ ...formData, metro: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-base sm:text-sm focus:border-[#059669] focus:outline-none"
                    >
                      {SA_METROS.map((metro) => (
                        <option key={metro} value={metro}>
                          {metro}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1">
                    Goals or Ward Focus (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Share ward numbers, B-BBEE SED objectives, or merchant locations..."
                    className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-base sm:text-sm focus:border-[#059669] focus:outline-none"
                  />
                </div>

                {/* Visually hidden honeypot field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="partner-website-hp">Website</label>
                  <input
                    id="partner-website-hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={modalSubmitting}
                  className="w-full min-h-[44px] rounded-lg bg-[#111827] py-2.5 text-sm font-semibold text-white transition hover:bg-[#059669] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {modalSubmitting ? "Submitting..." : "Submit Partnership Request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* LOCAL MERCHANT REDEMPTION MODAL */}
      {merchantModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="merchant-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMerchantModalOpen(false);
          }}
        >
          <div
            style={merchantSheet.sheetStyle}
            className="mobile-sheet-enter relative flex max-h-[92dvh] sm:max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            <div
              {...merchantSheet.handleProps}
              className="sm:hidden flex w-full justify-center pt-2.5 pb-1 bg-[#FAFAFA] touch-none cursor-grab"
              aria-hidden="true"
            >
              <span className="h-1.5 w-11 rounded-full bg-[#111827]/20" />
            </div>

            <div
              {...merchantSheet.handleProps}
              className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 sm:px-5 py-3 sm:py-4"
            >
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-medium text-[#059669]">
                  Balance · {simulatedPoints.toLocaleString("en-ZA")} CivicPoints
                </p>
                <h3
                  id="merchant-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-[#111827] truncate"
                >
                  Local Merchant Offers &amp; Ward Vouchers
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMerchantModalOpen(false)}
                aria-label="Close merchant offers"
                className="grid size-10 sm:size-8 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827] active:scale-95 cursor-pointer shrink-0"
              >
                <X className="size-4" />
              </button>
            </div>

            <div
              ref={merchantTabsRef}
              className="touch-scroll-x drag-scroll border-b border-[#E5E7EB] px-4 sm:px-5 py-3 flex flex-nowrap sm:flex-wrap gap-2"
            >
              {(
                [
                  { id: "all", label: "All Offers", icon: Store },
                  { id: "discounts", label: "Discounts", icon: Tag },
                  { id: "giveaways", label: "Giveaways", icon: Gift },
                  { id: "promotional", label: "Ward Gear", icon: Ticket },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMerchantCategory(tab.id)}
                    className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold active:scale-95 transition cursor-pointer whitespace-nowrap shrink-0 ${
                      merchantCategory === tab.id
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="overflow-y-auto overscroll-contain p-4 sm:p-5 safe-bottom-pb space-y-4">
              {merchantNotice && (
                <p className="rounded-lg border border-[#D97706]/30 bg-[#D97706]/10 px-3.5 py-2.5 text-xs font-medium text-[#92400E]">
                  {merchantNotice}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredDeals.map((deal) => {
                  const claimedCode = claimedCodes[deal.id];
                  return (
                    <div
                      key={deal.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-semibold">
                          <span className="text-[#059669]">{deal.badge}</span>
                          <span className="text-[#111827] tabular-nums">{deal.pointsCost} Pts</span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[#6B7280]">
                          {deal.merchant} · {deal.location}
                        </p>
                        <h4 className="mt-1 font-display text-base font-bold text-[#111827]">
                          {deal.title}
                        </h4>
                        <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">{deal.desc}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E5E7EB]">
                        {claimedCode ? (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#059669]/30 bg-[#059669]/10 px-3 py-2">
                            <span className="font-mono text-xs font-bold text-[#059669]">
                              {claimedCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(claimedCode)}
                              className="min-h-[36px] sm:min-h-0 px-2 inline-flex items-center gap-1 text-xs font-semibold text-[#111827] active:scale-95 cursor-pointer"
                            >
                              {copiedCode === claimedCode ? (
                                <>
                                  <Check className="size-3.5 text-[#059669]" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleClaimMerchantDeal(deal)}
                            className="w-full min-h-[44px] rounded-lg bg-[#111827] py-2 text-xs font-semibold text-white transition hover:bg-[#059669] active:scale-[0.98] cursor-pointer"
                          >
                            Redeem ({deal.pointsCost} Pts)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
