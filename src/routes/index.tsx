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
  CreditCard,
  Gift,
  HardHat,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Ticket,
  Users,
  Vote,
  Wallet,
  X,
} from "lucide-react";

import { CardPaymentModal, type ReceiptData, type TierInfo } from "@/components/CardPaymentModal";
import { ReceiptHistoryModal } from "@/components/ReceiptHistoryModal";
import { PWAInstallButton } from "@/components/PWAInstallUI";
import { CivicLoopSection } from "@/components/landing/CivicLoopSection";
import { MotionReelsShowcase } from "@/components/landing/MotionReelsShowcase";
import { CivicWealthSimulator } from "@/components/landing/CivicWealthSimulator";
import { submitPartnerInquiry } from "@/lib/partnerInquiry";

interface StakeholderProfile {
  id: string;
  label: string;
  headline: string;
  valueReceived: string;
  proofMetric: string;
  outcome: string;
  ctaLabel: string;
  ctaType: "link" | "partner";
  ctaHref?: string;
  icon: typeof Users;
}

const STAKEHOLDER_PROFILES: StakeholderProfile[] = [
  {
    id: "residents",
    label: "Residents",
    headline: "Turn neighborhood reporting into real household value",
    valueReceived:
      "Log potholes, burst pipes, or signal outages in 30 seconds, track SLA progress by ward, and earn CivicPoints redeemable locally.",
    proofMetric: "5.4 Days Avg Fix · +50–250 Pts / Closure",
    outcome: "Protect property values and convert civic vigilance into groceries, fuel, or yields.",
    ctaLabel: "Open Resident App",
    ctaType: "link",
    ctaHref: "/ReportApp",
    icon: Users,
  },
  {
    id: "municipalities",
    label: "Municipalities",
    headline: "Geo-verified demand and ward-level SLA accountability",
    valueReceived:
      "Eliminate duplicate tickets with GPS-deduplicated citizen alerts, contractor before/after evidence, and real-time ward resolution heatmaps.",
    proofMetric: "Backlog -42% · 98.4% Verified Closure Audit",
    outcome: "Direct maintenance budgets to verified high-impact faults and restore public trust.",
    ctaLabel: "Explore Ward Directory",
    ctaType: "link",
    ctaHref: "/councillor",
    icon: Building2,
  },
  {
    id: "insurers",
    label: "Insurers",
    headline: "Early infrastructure risk telemetry across insured suburbs",
    valueReceived:
      "Receive hyper-local fault escalation alerts for storm drainage, substation instability, and intersection outages before claims spike.",
    proofMetric: "14-Day Earlier Risk Signal · Claims Mitigation",
    outcome: "Fund targeted preventative repairs in key postal codes and reduce loss ratios.",
    ctaLabel: "Request Telemetry Brief",
    ctaType: "partner",
    icon: ShieldCheck,
  },
  {
    id: "contractors",
    label: "Contractors",
    headline: "Structured work queues and tamper-proof proof of repair",
    valueReceived:
      "Receive clean GPS-pinned dispatches, log timestamped restoration proof, and build verifiable SLA performance scorecards.",
    proofMetric: "Zero Rework Disputes · Tender Scorecard Ready",
    outcome: "Qualify for Service Provider Excellence ratings and unlock B-BBEE SED/ESD points.",
    ctaLabel: "Register as Supplier",
    ctaType: "partner",
    icon: HardHat,
  },
  {
    id: "merchants",
    label: "Merchants",
    headline: "Attributed footfall from verified residents in your exact ward",
    valueReceived:
      "Publish zero-upfront offers for groceries, hardware, coffee, or services exclusively to active CivicPoints holders nearby.",
    proofMetric: "Ward-Locked Attribution · 3.4x Repeat Visit Lift",
    outcome:
      "Acquire high-intent neighborhood customers and pay only on verified point redemption.",
    ctaLabel: "List Business Free",
    ctaType: "partner",
    icon: Sparkles,
  },
  {
    id: "financial",
    label: "Financial Partners",
    headline: "Compliant retail origination into municipal & clean-energy assets",
    valueReceived:
      "Enable citizens to fractionalize accumulated CivicPoints into Jozibonds, sovereign utility notes, and solar IPP micro-assets.",
    proofMetric: "KYC Wallets · Micro-Bond & IPP Origination",
    outcome: "Connect everyday civic participation directly to domestic capital formation.",
    ctaLabel: "Explore Capital Track",
    ctaType: "partner",
    icon: CreditCard,
  },
];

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
];

const PARTNER_TRACKS = [
  {
    id: "suppliers",
    code: "Track 01 · Municipal Suppliers",
    title: "Gain a measurable tender & SLA edge",
    bullets: [
      "Live outage telemetry, turnaround analytics, and independent repair verification.",
      "Qualify for municipal Service Provider Excellence scoring across wards.",
      "Earn verifiable B-BBEE points under SED and ESD compliance pillars.",
    ],
    cta: "Sponsor Reward Pool",
  },
  {
    id: "businesses",
    code: "Track 02 · Local Ward Businesses",
    title: "Drive attributed high-street footfall",
    bullets: [
      "Zero upfront listing fees — attract customers already active in your suburb.",
      "Ward-locked coupon targeting prevents wasted regional ad spend.",
      "Recognized as an official Community Champion on ward leaderboards.",
    ],
    cta: "List Business Free",
  },
  {
    id: "corporate",
    code: "Track 03 · Corporate Advertisers",
    title: "Reach high-intent South African households",
    bullets: [
      "Target placements by province, metro, or high-density residential ward.",
      "Ideal context for solar, backup power, home security, and retail banking.",
      "Transparent ESG impact ledger documenting measurable infrastructure fixes.",
    ],
    cta: "Book Ad Inventory",
  },
];

interface PricingTier {
  name: string;
  category: string;
  monthlyPrice: number | null;
  priceLabel?: string;
  suffix?: string;
  features: string[];
  cta: string;
  popular?: boolean;
}

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Local Retailer",
    category: "Ward SME",
    monthlyPrice: 0,
    priceLabel: "Free",
    features: [
      "Ward-locked offer & voucher listing",
      "Local leaderboard partner visibility",
      "Redemption & footfall analytics",
    ],
    cta: "Sign Up Free",
    popular: false,
  },
  {
    name: "Ward Sponsor",
    category: "Single Ward",
    monthlyPrice: 2500,
    suffix: "/mo",
    features: [
      "Exclusive banner placement in 1 ward",
      "Monthly ward resolution telemetry report",
      "Community Champion verification seal",
    ],
    cta: "Choose Tier",
    popular: false,
  },
  {
    name: "Regional Supplier",
    category: "Metro Fleet",
    monthlyPrice: 15000,
    suffix: "/mo",
    features: [
      "Live fault telemetry across 1 metro region",
      "B-BBEE SED / ESD impact certificate",
      "Priority SLA closure verification",
    ],
    cta: "Choose Tier",
    popular: true,
  },
  {
    name: "Metro Corporate",
    category: "National / Enterprise",
    monthlyPrice: null,
    priceLabel: "Custom Quote",
    features: [
      "Multi-metro & national ad inventory",
      "Custom ESG & risk intelligence feeds",
      "Dedicated ERP & API webhook integration",
    ],
    cta: "Contact Us",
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

const TESTIMONIALS = [
  {
    quote:
      "Our SED spend finally carries auditable proof. Sponsoring ward reward pools accelerated outage verification and cut repeat street-fault complaints within two quarters.",
    name: "Thandi Mokoena",
    role: "Transformation Lead · National Infrastructure Supplier",
    metro: "Johannesburg & Ekurhuleni",
  },
  {
    quote:
      "The ward telemetry ledger gave our engineering crews clean GPS coordinates and indisputable before-and-after sign-off for the first time.",
    name: "Sipho Khumalo",
    role: "Managing Director · Civics Engineering Group",
    metro: "eThekwini & Gauteng",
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
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [activeStakeholder, setActiveStakeholder] = useState<string>("residents");
  const [activeTrackTab, setActiveTrackTab] = useState<string>("all");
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

  // Payment & Receipt State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedPaymentTier, setSelectedPaymentTier] = useState<TierInfo | null>(null);
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [receiptHistoryOpen, setReceiptHistoryOpen] = useState(false);

  // Civic Wealth & Merchant Redemption State
  const [simulatedPoints, setSimulatedPoints] = useState(1500);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [merchantCategory, setMerchantCategory] = useState<
    "all" | "discounts" | "giveaways" | "promotional"
  >("all");
  const [claimedCodes, setClaimedCodes] = useState<Record<string, string>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [merchantNotice, setMerchantNotice] = useState<string | null>(null);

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

  const handleOpenPayment = (tier: TierInfo) => {
    setSelectedPaymentTier(tier);
    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (newReceipt: ReceiptData) => {
    setReceipts((prev) => [newReceipt, ...prev]);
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

  const activeProfile =
    STAKEHOLDER_PROFILES.find((p) => p.id === activeStakeholder) ?? STAKEHOLDER_PROFILES[0];
  const filteredTracks = PARTNER_TRACKS.filter((t) =>
    activeTrackTab === "all" ? true : t.id === activeTrackTab,
  );
  const filteredDeals = MERCHANT_DEALS.filter((d) =>
    merchantCategory === "all" ? true : d.category === merchantCategory,
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-body text-[#111827] overflow-x-hidden selection:bg-[#059669] selection:text-white">
      {/* 1. MINIMALIST STICKY HEADER (Single Horizontal Bar) */}
      <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-[#FAFAFA]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Zone 1: Official Icon + Large Navy Blue Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/Civic_Rewards_Official_Icon_48065d19.png"
              alt="CivicRewards Official Icon"
              className="h-9 sm:h-11 xl:h-13 w-auto object-contain shrink-0 mix-blend-multiply"
            />
            <span className="font-display text-[clamp(1.85rem,3.6vw,3.35rem)] font-extrabold leading-none tracking-[-0.03em] text-[#0B2545]">
              CivicRewards
            </span>
          </Link>

          {/* Zone 2: Primary Directory Links on Same Horizontal Bar */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-3 2xl:gap-4 text-[12px] font-medium text-[#6B7280]"
          >
            <Link
              to="/councillor"
              className="inline-flex items-center gap-1.5 text-[#111827] hover:text-[#059669] transition whitespace-nowrap shrink-0"
            >
              <Building2 className="size-3.5 text-[#059669]" />
              <span>Ward Councillor Directory</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
            <span className="text-[#E5E7EB] shrink-0">|</span>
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

          {/* Zone 3: Primary Actions + Mobile/Tablet Drawer Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/ReportApp"
              className="hidden md:inline-block text-xs font-semibold text-[#111827] hover:text-[#059669] transition whitespace-nowrap shrink-0"
            >
              Resident App
            </Link>

            <div className="hidden lg:block shrink-0">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              type="button"
              onClick={() => handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#059669] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Become a Partner</span>
              <ArrowRight className="size-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="grid size-9 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#111827] xl:hidden shrink-0"
            >
              {isMobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 xl:hidden">
            <div className="grid gap-1 text-sm font-medium text-[#111827]">
              <a
                href="#how-it-works"
                onClick={(e) => scrollToSection(e, "how-it-works")}
                className="rounded-lg px-3 py-2 hover:bg-[#FAFAFA]"
              >
                Civic Economy Loop
              </a>
              <a
                href="#civic-loop"
                onClick={(e) => scrollToSection(e, "civic-loop")}
                className="rounded-lg px-3 py-2 hover:bg-[#FAFAFA]"
              >
                How It Works
              </a>
              <a
                href="#civic-wealth"
                onClick={(e) => scrollToSection(e, "civic-wealth")}
                className="rounded-lg px-3 py-2 hover:bg-[#FAFAFA]"
              >
                Civic Wealth
              </a>
              <a
                href="#partners"
                onClick={(e) => scrollToSection(e, "partners")}
                className="rounded-lg px-3 py-2 hover:bg-[#FAFAFA]"
              >
                Partners &amp; Pricing
              </a>
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-[#E5E7EB] pt-3">
              <Link
                to="/ReportApp"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#111827]"
              >
                <Smartphone className="size-3.5 text-[#059669]" />
                Resident App
              </Link>
              <Link
                to="/councillor"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#111827]"
              >
                <Building2 className="size-3.5 text-[#059669]" />
                Ward Councillor Directory
              </Link>
              <Link
                to="/candidates"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#111827]"
              >
                <Vote className="size-3.5 text-[#D97706]" />
                2026 Election Candidates
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setMerchantModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#111827] cursor-pointer"
              >
                <Store className="size-3.5 text-[#059669]" />
                Browse Ward Rewards
              </button>
            </div>
            <div className="mt-2">
              <PWAInstallButton variant="drawer" />
            </div>
          </div>
        )}
      </header>

      <main className="pb-16 md:pb-0">
        {/* 2. EDITORIAL HERO SECTION */}
        <section className="border-b border-[#E5E7EB] bg-[#FAFAFA] py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl space-y-6">
              <p className="font-mono text-xs font-medium text-[#059669]">
                Smart City Intelligence · A Public Service Delivery Loyalty Platform
              </p>

              <h1 className="font-display text-[clamp(1.85rem,3.6vw,3.35rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#111827] text-balance">
                Fix South Africa. Reward Citizens. Grow Local Business.
              </h1>

              <p className="max-w-2xl text-sm sm:text-base text-[#6B7280] leading-relaxed">
                CivicRewards is an institutional-grade public service delivery loyalty platform and
                Smart City Intelligence platform that transforms verified public service outage
                reporting and civic action into a catalyst for resilient infrastructure, efficient
                public service delivery, and thriving local economies and municipalities.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#059669] cursor-pointer whitespace-nowrap"
                >
                  <span>Become a Partner</span>
                  <ArrowRight className="size-4 shrink-0" />
                </button>

                <Link
                  to="/ReportApp"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] whitespace-nowrap"
                >
                  <Smartphone className="size-4 text-[#059669] shrink-0" />
                  <span>Open Resident App</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CIVIC ECONOMY LOOP (MOVED DIRECTLY BELOW HERO) */}
        <MotionReelsShowcase />

        {/* THE CIVIC LOOP (4-STEP LAYOUT + ACTION VIDEOS) */}
        <CivicLoopSection />

        {/* 4. MULTI-STAKEHOLDER VALUE SWITCHER */}
        <section id="stakeholders" className="border-t border-[#E5E7EB] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-medium text-[#059669]">
                  04 · Multi-Stakeholder Network
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] text-balance">
                  Aligned Incentives Across Every Layer of the Ward Economy
                </h2>
              </div>
              <p className="text-sm text-[#6B7280] max-w-md leading-relaxed">
                Select a participant profile to inspect verified value flows, proof metrics, and
                onboarding paths.
              </p>
            </div>

            {/* Segmented Stakeholder Selector */}
            <div
              role="tablist"
              aria-label="Stakeholder profiles"
              className="flex flex-wrap gap-2 mb-6"
            >
              {STAKEHOLDER_PROFILES.map((profile) => {
                const Icon = profile.icon;
                const isSelected = activeStakeholder === profile.id;
                return (
                  <button
                    key={profile.id}
                    role="tab"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => setActiveStakeholder(profile.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827] hover:border-[#111827]/30"
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{profile.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Stakeholder Editorial Detail Panel */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center gap-2 font-mono text-xs font-medium text-[#059669]">
                    <activeProfile.icon className="size-4" />
                    <span>{activeProfile.label} Value Architecture</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                    {activeProfile.headline}
                  </h3>
                  <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
                    {activeProfile.valueReceived}
                  </p>
                  <div className="pt-2">
                    {activeProfile.ctaType === "link" && activeProfile.ctaHref ? (
                      <Link
                        to={activeProfile.ctaHref}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#047857] whitespace-nowrap"
                      >
                        <span>{activeProfile.ctaLabel}</span>
                        <ArrowRight className="size-4" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenModal(`${activeProfile.label} Partnership`, activeProfile.label)
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#059669] cursor-pointer whitespace-nowrap"
                      >
                        <span>{activeProfile.ctaLabel}</span>
                        <ArrowRight className="size-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#E5E7EB] pt-6 lg:pt-0 lg:pl-8 space-y-6">
                  <div>
                    <p className="font-mono text-[11px] font-medium text-[#6B7280]">
                      Verified Proof Metric
                    </p>
                    <p className="mt-1.5 font-mono text-sm sm:text-base font-bold text-[#111827] tabular-nums">
                      {activeProfile.proofMetric}
                    </p>
                  </div>
                  <div className="border-t border-[#E5E7EB] pt-5">
                    <p className="font-mono text-[11px] font-medium text-[#6B7280]">
                      Target Outcome
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-[#111827] leading-relaxed">
                      {activeProfile.outcome}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. CIVIC WEALTH ENGINE (DARK MODE SIMULATOR) */}
        <CivicWealthSimulator
          points={simulatedPoints}
          onPointsChange={setSimulatedPoints}
          onOpenMerchantModal={() => setMerchantModalOpen(true)}
        />

        {/* 9. UNITY ACROSS LANGUAGES STRIP */}
        <section className="border-b border-[#E5E7EB] bg-[#FAFAFA] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-mono text-xs font-medium text-[#059669]">
                  06 · National Civic Ethos
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                  Shared Responsibility Across Every South African Language
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                One cooperative standard rooted in local community traditions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white divide-y lg:divide-y-0 sm:divide-x divide-[#E5E7EB]">
              {CULTURAL_CONCEPTS.map((concept) => (
                <div key={concept.word} className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-medium text-[#6B7280]">
                      {concept.languages}
                    </p>
                    <p className="mt-2 font-display text-xl font-bold text-[#111827]">
                      {concept.word}
                    </p>
                  </div>
                  <p className="text-xs text-[#6B7280] leading-relaxed">{concept.translation}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. PARTNERSHIP TRACKS & PRICING TIERS */}
        <section id="partners" className="border-b border-[#E5E7EB] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-medium text-[#059669]">
                  07 · Partnership Tracks &amp; Pricing
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] text-balance">
                  Fund Service Delivery. Capture Measurable Commercial &amp; ESG Returns.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: "All Tracks" },
                    { id: "suppliers", label: "Municipal Suppliers" },
                    { id: "businesses", label: "Local Businesses" },
                    { id: "corporate", label: "Corporate Advertisers" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTrackTab(tab.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTrackTab === tab.id
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E7EB] bg-[#FAFAFA] text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Strategic Partner Tracks */}
            <div
              className={`grid grid-cols-1 gap-5 mb-14 ${
                filteredTracks.length === 1 ? "lg:grid-cols-1 max-w-2xl" : "lg:grid-cols-3"
              }`}
            >
              {filteredTracks.map((track) => (
                <div
                  key={track.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 sm:p-7"
                >
                  <div>
                    <p className="font-mono text-[11px] font-medium text-[#059669]">{track.code}</p>
                    <h3 className="mt-2 font-display text-xl font-bold text-[#111827]">
                      {track.title}
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {track.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2.5 text-sm text-[#6B7280] leading-relaxed"
                        >
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#059669]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenModal(track.cta, track.code)}
                    className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition hover:border-[#111827] hover:bg-[#111827] hover:text-white cursor-pointer"
                  >
                    <span>{track.cta}</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Pricing Header & Billing Cycle Toggle */}
            <div
              id="tiers"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E5E7EB] pt-12 mb-8"
            >
              <div>
                <h3 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
                  Partner Tiers &amp; Transparent ZAR Billing
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Instant Paystack card activation with automated SARS-compliant Tax Invoices.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
                  <button
                    type="button"
                    onClick={() => setBillingCycle("monthly")}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      billingCycle === "monthly"
                        ? "bg-[#111827] text-white"
                        : "text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle("annual")}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      billingCycle === "annual"
                        ? "bg-[#111827] text-white"
                        : "text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    Annual · Save 15%
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setReceiptHistoryOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#111827] transition hover:border-[#059669] hover:text-[#059669] cursor-pointer whitespace-nowrap"
                >
                  <Receipt className="size-3.5" />
                  <span>Tax Invoices ({receipts.length})</span>
                </button>
              </div>
            </div>

            {/* 4-Column Pricing Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {PRICING_TIERS.map((tier) => {
                const computedMonthly =
                  tier.monthlyPrice !== null && tier.monthlyPrice > 0
                    ? billingCycle === "annual"
                      ? Math.round(tier.monthlyPrice * 0.85)
                      : tier.monthlyPrice
                    : tier.monthlyPrice;

                return (
                  <div
                    key={tier.name}
                    className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                      tier.popular
                        ? "border-[#059669] bg-[#0B0F17] text-white shadow-lg"
                        : "border-[#E5E7EB] bg-[#FAFAFA] text-[#111827]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`font-mono text-[11px] font-medium ${
                            tier.popular ? "text-[#34D399]" : "text-[#059669]"
                          }`}
                        >
                          {tier.category}
                        </p>
                        {tier.popular && (
                          <span className="font-mono text-[11px] font-semibold text-[#FBBF24]">
                            Recommended
                          </span>
                        )}
                      </div>

                      <h4 className="mt-2 font-display text-lg font-bold">{tier.name}</h4>

                      <div className="mt-4 pb-4 border-b border-current/10">
                        {computedMonthly === 0 ? (
                          <p className="font-mono text-3xl font-bold tabular-nums">Free</p>
                        ) : computedMonthly === null ? (
                          <p className="font-mono text-2xl font-bold">Custom Quote</p>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="font-mono text-3xl font-bold tabular-nums">
                              R{computedMonthly.toLocaleString("en-ZA")}
                            </span>
                            <span
                              className={`font-mono text-xs ${
                                tier.popular ? "text-[#9CA3AF]" : "text-[#6B7280]"
                              }`}
                            >
                              {tier.suffix}
                            </span>
                          </div>
                        )}
                        {tier.monthlyPrice !== null &&
                          tier.monthlyPrice > 0 &&
                          billingCycle === "annual" && (
                            <p className="mt-1 font-mono text-[11px] text-[#059669]">
                              Billed annually · 15% discount applied
                            </p>
                          )}
                      </div>

                      <ul className="mt-5 space-y-2.5">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs leading-relaxed">
                            <CheckCircle2
                              className={`mt-0.5 size-3.5 shrink-0 ${
                                tier.popular ? "text-[#34D399]" : "text-[#059669]"
                              }`}
                            />
                            <span className={tier.popular ? "text-[#D1D5DB]" : "text-[#6B7280]"}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (tier.monthlyPrice === 0) {
                          handleOpenModal("Local Retailer Free Onboarding", "Local Retailer");
                          return;
                        }
                        handleOpenPayment({
                          name: tier.name,
                          monthlyPrice: tier.monthlyPrice,
                          features: tier.features,
                          popular: tier.popular,
                        });
                      }}
                      className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                        tier.popular
                          ? "bg-[#059669] text-white hover:bg-[#047857]"
                          : "bg-[#111827] text-white hover:bg-[#059669]"
                      }`}
                    >
                      <span>{tier.cta}</span>
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. EXECUTIVE TESTIMONIALS & FAQ ACCORDION */}
        <section className="bg-[#FAFAFA] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
              {/* Left 6 Cols: Attributable Executive Voices */}
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <p className="font-mono text-xs font-medium text-[#059669]">
                    08 · Executive Proof
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                    Trusted by Infrastructure &amp; Transformation Leaders
                  </h2>
                </div>

                <div className="space-y-4">
                  {TESTIMONIALS.map((item) => (
                    <blockquote
                      key={item.name}
                      className="rounded-2xl border border-[#E5E7EB] bg-white p-6"
                    >
                      <p className="text-sm sm:text-base text-[#111827] leading-relaxed">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3.5">
                        <div>
                          <p className="text-sm font-semibold text-[#111827]">{item.name}</p>
                          <p className="text-xs text-[#6B7280]">{item.role}</p>
                        </div>
                        <span className="font-mono text-[11px] font-medium text-[#059669]">
                          {item.metro}
                        </span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>

              {/* Right 6 Cols: FAQ Accordion */}
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <p className="font-mono text-xs font-medium text-[#D97706]">
                    Governance &amp; Mechanics
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                    Frequently Asked Questions
                  </h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
                  {FAQS.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faq.q}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#FAFAFA] cursor-pointer"
                        >
                          <span className="text-sm font-semibold text-[#111827]">{faq.q}</span>
                          <ChevronDown
                            className={`size-4 shrink-0 text-[#6B7280] transition-transform duration-200 ${
                              isOpen ? "rotate-180 text-[#059669]" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-5 text-sm text-[#6B7280] leading-relaxed">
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

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#D1D5DB]">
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-[#FAFAFA]/90 backdrop-blur-lg md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center px-2">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827]"
          >
            <Home className="size-4 text-[#059669]" />
            <span>Home</span>
          </a>
          <Link
            to="/ReportApp"
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827]"
          >
            <MapPin className="size-4 text-[#D97706]" />
            <span>Report</span>
          </Link>
          <a
            href="#civic-wealth"
            onClick={(e) => scrollToSection(e, "civic-wealth")}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827]"
          >
            <Wallet className="size-4 text-[#059669]" />
            <span>Rewards</span>
          </a>
          <button
            type="button"
            onClick={() => handleOpenModal("Become a CivicRewards Partner", "Regional Supplier")}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#111827] cursor-pointer"
          >
            <LayoutGrid className="size-4 text-[#111827]" />
            <span>Partner</span>
          </button>
        </div>
      </nav>

      {/* PARTNER INQUIRY MODAL */}
      {partnerModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
        >
          <div className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setPartnerModalOpen(false)}
              aria-label="Close partner modal"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#111827] cursor-pointer"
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
                  className="inline-flex items-center justify-center rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#059669] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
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
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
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
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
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
                      className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1">
                      Target Metro / Hub
                    </label>
                    <select
                      value={formData.metro}
                      onChange={(e) => setFormData({ ...formData, metro: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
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
                    className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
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
                  className="w-full rounded-lg bg-[#111827] py-2.5 text-sm font-semibold text-white transition hover:bg-[#059669] disabled:opacity-60 cursor-pointer"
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
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="merchant-modal-title"
        >
          <div className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-[#FAFAFA] px-5 py-4">
              <div>
                <p className="font-mono text-[11px] font-medium text-[#059669]">
                  Balance · {simulatedPoints.toLocaleString("en-ZA")} CivicPoints
                </p>
                <h3
                  id="merchant-modal-title"
                  className="font-display text-lg font-bold text-[#111827]"
                >
                  Local Merchant Offers &amp; Ward Vouchers
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMerchantModalOpen(false)}
                aria-label="Close merchant offers"
                className="grid size-8 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="border-b border-[#E5E7EB] px-5 py-3 flex flex-wrap gap-2">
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
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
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

            <div className="overflow-y-auto p-5 space-y-4">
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
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] cursor-pointer"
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
                            className="w-full rounded-lg bg-[#111827] py-2 text-xs font-semibold text-white transition hover:bg-[#059669] cursor-pointer"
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

      {/* PAYMENT & RECEIPT MODALS */}
      <CardPaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        selectedTier={selectedPaymentTier}
        initialBillingCycle={billingCycle}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <ReceiptHistoryModal
        isOpen={receiptHistoryOpen}
        onClose={() => setReceiptHistoryOpen(false)}
        receipts={receipts}
        onSelectReceipt={() => setReceiptHistoryOpen(false)}
      />
    </div>
  );
}
