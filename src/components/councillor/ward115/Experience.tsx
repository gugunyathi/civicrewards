import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FileCheck2,
  Home,
  Layers,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Plus,
  Route,
  ShieldCheck,
  Trash2,
  User,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BoundaryArt } from "./BoundaryArt";
import { GeographicExperience } from "./GeographicExperience";
import { ward, type ServiceId } from "@/lib/ward115Data";
import {
  getMunicipalServices,
  getWardGeometry,
  isOfficialCojWard115,
  parseWardSuburbs,
  type MunicipalServiceItem,
  type WardGeometrySpec,
} from "@/lib/wardGeometry";
import {
  DA_THEME,
  PartyEmblem,
  getCouncillorInitials,
  getMunicipalityBadge,
  getPartyEditorialStyle,
  type PartyTheme,
} from "@/components/councillor/partyTheme";
import { MunicipalBannerPortrait } from "@/components/councillor/MunicipalBannerPortrait";
import { preloadChartsPanel, preloadWardMapChunk } from "@/lib/councillorPrefetch";
import { useDragToScroll, useHorizontalSwipe } from "@/lib/useTouchGestures";
import "./ward115.css";

const Scene = lazy(() => import("./Scene"));

export type Ward115ViewId = "overview" | "councillor" | "ward" | "charts" | "poa" | "services";

const ALL_PAGES: {
  id: Ward115ViewId;
  num: string;
  label: string;
}[] = [
  { id: "overview", num: "01", label: "Overview" },
  { id: "councillor", num: "02", label: "Councillor" },
  { id: "ward", num: "03", label: "Ward" },
  { id: "charts", num: "04", label: "Charts" },
  { id: "poa", num: "05", label: "Proof Of Address" },
  { id: "services", num: "06", label: "Services & Faults" },
];

const serviceIcons = {
  electricity: Zap,
  water: Droplets,
  roads: Route,
  waste: Trash2,
  other: Plus,
};

function formatShortMunicipality(municipalityId: string, municipalityName: string): string {
  const cleaned = municipalityName
    .replace(/^City of\s+/i, "")
    .replace(/\s+\([^)]+\)$/, "")
    .replace(/\s+(Metropolitan|Local|District)?\s*Municipality$/i, "")
    .trim();
  if (cleaned) return cleaned;
  return getMunicipalityBadge(municipalityId, municipalityName);
}

function formatWaHref(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/27${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

function splitEditorialName(fullName: string): {
  firstLines: string[];
  emphasizedLast: string;
  firstName: string;
} {
  const stripped = fullName.replace(/^Councillor\s+/i, "").trim();
  const parts = stripped.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstLines: ["Ward"], emphasizedLast: "Representative.", firstName: "your ward desk" };
  }
  if (parts.length === 1) {
    return { firstLines: [], emphasizedLast: `${parts[0]}.`, firstName: parts[0]! };
  }
  const firstName = parts[0]!;
  const emphasizedLast = `${parts[parts.length - 1]}.`;
  const middle = parts.slice(1, -1).join(" ");
  const firstLines = middle ? [firstName, middle] : [firstName];
  return { firstLines, emphasizedLast, firstName };
}

function SceneView({
  mode = "geography",
  layer = "water",
  geometry,
  wardNumber,
  themeKey,
}: {
  mode?: "geography" | "infrastructure";
  layer?: ServiceId;
  geometry: WardGeometrySpec;
  wardNumber: string;
  themeKey: string;
}) {
  return (
    <ClientOnly fallback={<BoundaryArt path={geometry.boundaryPath} />}>
      <Suspense fallback={<BoundaryArt path={geometry.boundaryPath} />}>
        <Scene
          mode={mode}
          layer={layer}
          centerCoord={geometry.center}
          ring={geometry.outerRing}
          wardExtent={geometry.extent}
          boundarySvgPath={geometry.boundaryPath}
          ariaLabel={
            mode === "geography"
              ? `Three-dimensional boundary study of Ward ${wardNumber}`
              : `Illustrative Ward ${wardNumber} infrastructure cutaway`
          }
          themeKey={themeKey}
        />
      </Suspense>
    </ClientOnly>
  );
}

function Action({
  children,
  href,
  onNavigate,
  secondary = false,
  external = false,
}: {
  children: React.ReactNode;
  href?: string | undefined;
  onNavigate?: (() => void) | undefined;
  secondary?: boolean;
  external?: boolean;
}) {
  if (onNavigate) {
    return (
      <Button
        type="button"
        variant={secondary ? "outline" : "default"}
        className={`civic-button ${secondary ? "civic-button-secondary" : ""}`}
        onClick={onNavigate}
      >
        {children}
        <ArrowUpRight />
      </Button>
    );
  }
  return (
    <Button
      asChild
      variant={secondary ? "outline" : "default"}
      className={`civic-button ${secondary ? "civic-button-secondary" : ""}`}
    >
      <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        {children}
        <ArrowUpRight />
      </a>
    </Button>
  );
}

function PagedNavigation({
  activeView,
  onSelectView,
  wardNumber,
  shortMunicipality,
  roleKind,
  totalPages,
}: {
  activeView: Ward115ViewId;
  onSelectView: (view: Ward115ViewId) => void;
  wardNumber: string;
  shortMunicipality: string;
  roleKind: "councillor" | "candidate";
  totalPages: typeof ALL_PAGES;
}) {
  const [open, setOpen] = useState(false);
  const navTabsRef = useRef<HTMLElement>(null);
  useDragToScroll(navTabsRef);
  const currentIdx = totalPages.findIndex((p) => p.id === activeView);
  const prevPage = currentIdx > 0 ? totalPages[currentIdx - 1] : null;
  const nextPage = currentIdx < totalPages.length - 1 ? totalPages[currentIdx + 1] : null;

  const topTabs: {
    id: Extract<Ward115ViewId, "councillor" | "ward" | "charts" | "poa">;
    label: string;
    icon: typeof User;
  }[] = [
    { id: "councillor", label: roleKind === "candidate" ? "Candidate" : "Councillor", icon: User },
    { id: "ward", label: "Ward", icon: MapIcon },
    { id: "charts", label: "Charts", icon: BarChart3 },
    { id: "poa", label: "Proof Of Address", icon: FileCheck2 },
  ];

  return (
    <header className="paged-navigation">
      <div className="nav-inner">
        <button
          type="button"
          className="brand"
          aria-label={`Ward ${wardNumber} Home Overview`}
          onClick={() => {
            setOpen(false);
            onSelectView("overview");
          }}
        >
          WARD {wardNumber}
          <span>{shortMunicipality}</span>
        </button>

        <nav
          ref={navTabsRef}
          aria-label={`Ward ${wardNumber} Sections`}
          className="desktop-page-nav touch-scroll-x"
        >
          {topTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            const preload =
              tab.id === "charts"
                ? () => preloadChartsPanel()
                : tab.id === "ward"
                  ? () => preloadWardMapChunk()
                  : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                onMouseEnter={preload}
                onTouchStart={preload}
                onFocus={preload}
                aria-current={active ? "page" : undefined}
                className={`page-nav-tab ${active ? "is-active" : ""}`}
              >
                <Icon size={14} className="shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="nav-actions">
          <div className="page-counter-controls" aria-label="Page switcher">
            <button
              type="button"
              className="page-step-btn"
              disabled={!prevPage}
              aria-label="Previous section"
              onClick={() => prevPage && onSelectView(prevPage.id)}
            >
              <ChevronLeft size={15} />
            </button>
            <span className="mono page-counter-label tabular-nums">
              {String(currentIdx + 1).padStart(2, "0")} / 0{totalPages.length}
            </span>
            <button
              type="button"
              className="page-step-btn"
              disabled={!nextPage}
              aria-label="Next section"
              onClick={() => nextPage && onSelectView(nextPage.id)}
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <Button
            type="button"
            className="nav-report"
            onClick={() => {
              setOpen(false);
              onSelectView("services");
            }}
          >
            Report a fault <ArrowUpRight />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="mobile-nav" aria-label={`Ward ${wardNumber} all pages navigation`}>
          {totalPages.map((page) => (
            <button
              key={page.id}
              type="button"
              className={activeView === page.id ? "is-active" : ""}
              onClick={() => {
                setOpen(false);
                onSelectView(page.id);
              }}
            >
              <span>
                {page.num} · {page.label}
              </span>
              <ArrowUpRight size={18} />
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}

function OverviewPage({
  onSelectView,
  wardNumber,
  municipalityName,
  shortMunicipality,
  personDisplayName,
  roleKind,
  partyTheme,
  geometry,
  themeKey,
}: {
  onSelectView: (view: Ward115ViewId) => void;
  wardNumber: string;
  municipalityName: string;
  shortMunicipality: string;
  personDisplayName: string;
  roleKind: "councillor" | "candidate";
  partyTheme: PartyTheme;
  geometry: WardGeometrySpec;
  themeKey: string;
}) {
  const { firstName } = splitEditorialName(personDisplayName);
  const roleTitle = roleKind === "candidate" ? "Candidate & Contact" : "Councillor & Telegram";
  const quickDirectoryCards: {
    id: Ward115ViewId;
    num: string;
    title: string;
    detail: string;
    icon: typeof User;
  }[] = [
    {
      id: "councillor",
      num: "02",
      title: roleTitle,
      detail:
        roleKind === "candidate"
          ? `${firstName}’s 2026 ballot card, party platform, QR code & ward channels.`
          : `${firstName}’s official contact card, QR join code, neighbourhood groups & ward updates.`,
      icon: User,
    },
    {
      id: "ward",
      num: "03",
      title: "Ward Map & Address",
      detail: `Interactive street map, boundary verification, and live Ward ${wardNumber} service timeline.`,
      icon: MapIcon,
    },
    {
      id: "charts",
      num: "04",
      title: "Charts & Intelligence",
      detail: "Live ward performance analytics plus infrastructure pattern intelligence.",
      icon: BarChart3,
    },
    {
      id: "poa",
      num: "05",
      title: "Proof Of Address",
      detail: `Request and verify official resident proof of address details in Ward ${wardNumber}.`,
      icon: FileCheck2,
    },
  ];

  const latDeg = Math.abs(geometry.center[1]).toFixed(0);

  return (
    <div className="ward-page-stage">
      <section className="cinematic-hero dark-section ward115-editorial">
        <div className="hero-scene" data-no-swipe="true">
          <SceneView geometry={geometry} wardNumber={wardNumber} themeKey={themeKey} />
        </div>
        <div className="hero-shade" />
        <div className="hero-topline mono">
          {partyTheme.slogan} · {shortMunicipality.toUpperCase()}{" "}
          <span>
            WARD {wardNumber} · {municipalityName.toUpperCase()}
          </span>
        </div>
        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="signal-line" />
            WARD {wardNumber} · {partyTheme.abbrev}
            {roleKind === "candidate" ? " · 2026 CANDIDATE" : " · POWERED BY SIGNAL DESK"}
          </div>
          <h1>
            <span className="masked-line">One community.</span>
            <span className="masked-line">
              <em>Connected.</em>
            </span>
          </h1>
          <p>
            A more connected neighbourhood in {shortMunicipality}. Intelligent infrastructure. A
            community moving forward together.
          </p>
          <div className="hero-actions">
            <Action onNavigate={() => onSelectView("services")}>Report a fault</Action>
            <Action onNavigate={() => onSelectView("ward")} secondary>
              Explore your ward
            </Action>
          </div>
        </div>
        <div className="hero-geographic-note mono">
          THE GEOGRAPHY OF CONNECTION
          <span>
            {geometry.isOfficialBoundary
              ? "ACTUAL WARD BOUNDARY · ABSTRACT ELEVATION"
              : `WARD ${wardNumber} BOUNDARY · ABSTRACT ELEVATION`}
          </span>
        </div>
        <div className="hero-bottom mono">
          <span>PEOPLE. PLACE. POSSIBILITY.</span>
          <span>
            {latDeg}° SOUTH / {shortMunicipality.toUpperCase()}
          </span>
        </div>
      </section>

      <section className="overview-directory light-section ward115-editorial">
        <div className="overview-directory-header">
          <div>
            <span className="eyebrow">Navigate Ward {wardNumber}</span>
            <h2>
              Choose a <em>section.</em>
            </h2>
          </div>
          <p className="text-xs text-[var(--ward-muted)] max-w-xs m-0">
            Jump straight to {firstName}’s card, the interactive Ward map &amp; address checker,
            Charts, or Proof Of Address.
          </p>
        </div>

        <div className="overview-directory-grid">
          {quickDirectoryCards.map((card) => {
            const Icon = card.icon;
            const preload =
              card.id === "charts"
                ? () => preloadChartsPanel()
                : card.id === "ward"
                  ? () => preloadWardMapChunk()
                  : undefined;
            return (
              <button
                key={card.id}
                type="button"
                className="overview-card"
                onClick={() => onSelectView(card.id)}
                onMouseEnter={preload}
                onTouchStart={preload}
                onFocus={preload}
              >
                <div>
                  <div className="overview-card-top">
                    <span className="mono font-bold">SECTION {card.num}</span>
                    <Icon size={18} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.detail}</p>
                </div>
                <span className="overview-card-action">
                  Open {card.title.split(" ")[0]} <ArrowRight size={14} />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function buildInfrastructureCopy(municipalityName: string) {
  const isJoburg = /johannesburg|joburg/i.test(municipalityName);
  return {
    water: {
      eyebrow: "01 / Water & sanitation",
      title: "A flow that sustains us.",
      text: isJoburg
        ? "From the water in your tap to the systems beneath your street. Report outages, leaks and sewer faults to Joburg Water."
        : `From the water in your tap to the systems beneath your street. Report outages, leaks and sewer faults across ${municipalityName}.`,
    },
    electricity: {
      eyebrow: "02 / Electricity",
      title: "Energy for everyday life.",
      text: isJoburg
        ? "The connection between our homes and the city around us. Report power outages and electrical faults to City Power."
        : `The connection between our homes and the city around us. Report power outages and electrical faults in ${municipalityName}.`,
    },
    roads: {
      eyebrow: "03 / Roads & movement",
      title: "The routes we share.",
      text: "Streets, signals and stormwater keep our neighbourhoods moving. Report road infrastructure faults through your municipal service desk.",
    },
    waste: {
      eyebrow: "04 / Waste & environment",
      title: "A place worth caring for.",
      text: "Cleaner streets. Shared green spaces. Report missed refuse collections and illegal dumping to the City.",
    },
    other: {
      eyebrow: "05 / City services",
      title: "Connected to your city.",
      text: "Find the right official channel for municipal service queries.",
    },
  };
}

const stages = [
  {
    title: "It starts with you.",
    text: "Report an issue to the responsible municipal service.",
    icon: MessageCircle,
  },
  {
    title: "A reference to keep.",
    text: "The municipal service provides your reference number.",
    icon: Check,
  },
  {
    title: "A shared connection.",
    text: "Follow up through the existing community reporting process.",
    icon: Activity,
  },
  {
    title: "The work continues.",
    text: "The responsible service investigates and carries out repairs.",
    icon: Zap,
  },
];

function ServicesAndSystemsPage({
  onSelectView,
  wardNumber,
  municipalityId,
  municipalityName,
  roleKind,
  geometry,
  themeKey,
}: {
  onSelectView: (view: Ward115ViewId) => void;
  wardNumber: string;
  municipalityId: string;
  municipalityName: string;
  roleKind: "councillor" | "candidate";
  geometry: WardGeometrySpec;
  themeKey: string;
}) {
  const [layer, setLayer] = useState<ServiceId>("water");
  const serviceList: readonly MunicipalServiceItem[] = useMemo(
    () => getMunicipalServices(municipalityId, municipalityName),
    [municipalityId, municipalityName],
  );
  const infraCopy = useMemo(() => buildInfrastructureCopy(municipalityName), [municipalityName]);
  const copy = infraCopy[layer];
  const service = serviceList.find((s) => s.id === layer);

  return (
    <div className="ward-page-stage">
      <section className="infrastructure-section dark-section ward115-editorial">
        <div className="section-shell">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Beneath the everyday</span>
              <h2>
                The systems
                <br />
                <em>that connect us.</em>
              </h2>
            </div>
            <p>Select a utility layer below to inspect Ward {wardNumber} service channels.</p>
          </div>

          <div className="infrastructure-layout">
            <div className="infrastructure-visual" data-no-swipe="true">
              <SceneView
                mode="infrastructure"
                layer={layer}
                geometry={geometry}
                wardNumber={wardNumber}
                themeKey={themeKey}
              />
              <span className="illustration-label mono">
                ILLUSTRATIVE MODEL · SELECT LAYER TAB TO INSPECT
              </span>
            </div>

            <div className="infrastructure-story">
              <div className="layer-tabs" role="tablist" aria-label="Infrastructure layers">
                {(["water", "electricity", "roads", "waste"] as const).map((id) => {
                  const Icon = serviceIcons[id];
                  return (
                    <Button
                      key={id}
                      variant="ghost"
                      size="icon"
                      role="tab"
                      title={serviceList.find((s) => s.id === id)?.title}
                      aria-label={serviceList.find((s) => s.id === id)?.title}
                      aria-selected={layer === id}
                      className={layer === id ? "active-layer" : ""}
                      onClick={() => setLayer(id)}
                    >
                      <Icon />
                    </Button>
                  );
                })}
              </div>

              <div className="infrastructure-copy" role="tabpanel" key={layer}>
                <span className="eyebrow">{copy.eyebrow}</span>
                <h3>{copy.title}</h3>
                <p>{copy.text}</p>
                {service && (
                  <Action href={service.href} external={service.href.startsWith("http")}>
                    Report{" "}
                    {layer === "water"
                      ? "a water fault"
                      : layer === "electricity"
                        ? "a power fault"
                        : layer === "roads"
                          ? "a road fault"
                          : "a waste issue"}
                  </Action>
                )}
              </div>

              <div className="layer-progress">
                {["water", "electricity", "roads", "waste"].map((id) => (
                  <span key={id} className={layer === id ? "is-active" : ""} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="services-section light-section ward115-editorial">
        <div className="section-shell">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Your direct connection</span>
              <h2>
                Let’s put things
                <br />
                <em>right.</em>
              </h2>
            </div>
            <div>
              <p>
                Choose a service. Go straight to the official reporting channel and keep your
                reference number.
              </p>
              <span className="small-note">Direct official municipal escalation.</span>
            </div>
          </div>

          <div className="service-list">
            {serviceList.map((srv, i) => {
              const Icon = serviceIcons[srv.id];
              const isExternal = srv.href.startsWith("http");
              return (
                <a
                  key={srv.id}
                  href={srv.href}
                  {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="service-row"
                >
                  <span className="service-number mono">0{i + 1}</span>
                  <span className={`service-logo service-${srv.id}`}>
                    {srv.logo ? (
                      <img src={srv.logo} alt={`${srv.provider} logo`} loading="lazy" />
                    ) : (
                      <Icon size={22} />
                    )}
                  </span>
                  <div className="service-title">
                    <h3>{srv.title}</h3>
                    <p>{srv.description}</p>
                  </div>
                  <span className="service-provider">{srv.provider}</span>
                  <span className="service-arrow">
                    <ArrowUpRight size={20} />
                  </span>
                </a>
              );
            })}
          </div>

          <div className="reference-note">
            <span className="reference-mark mono">#</span>
            <div>
              <h3>Already have a reference?</h3>
              <p>
                Post your reference, street location and short description in your Ward {wardNumber}{" "}
                channel for follow-up.
              </p>
            </div>
            <Action onNavigate={() => onSelectView("councillor")} secondary>
              {roleKind === "candidate" ? "Candidate & Channels" : "Telegram & Councillor"}
            </Action>
          </div>
        </div>
      </section>

      <section className="journey-section dark-section ward115-editorial">
        <div className="section-shell">
          <div className="journey-heading">
            <span className="eyebrow">From a report to a resolution</span>
            <h2>
              Your voice
              <br />
              <em>creates change.</em>
            </h2>
          </div>
          <div className="journey-track">
            {stages.map((stage, i) => (
              <div className="journey-stage" key={stage.title}>
                <div className="journey-node">
                  <stage.icon size={20} strokeWidth={1.3} />
                </div>
                <span className="mono">0{i + 1}</span>
                <h3>{stage.title}</h3>
                <p>{stage.text}</p>
              </div>
            ))}
          </div>
          <p className="journey-disclaimer">
            Follow-up supports the municipal process and speeds up ward-level escalations.
          </p>
        </div>
      </section>
    </div>
  );
}

const intelligenceLayers = [
  {
    id: "roads",
    name: "Road infrastructure",
    icon: Route,
    headline: "Patterns beneath the surface.",
    detail:
      "Verified pothole and traffic-signal reports help identify recurring road issues across the ward.",
  },
  {
    id: "water",
    name: "Water & sanitation",
    icon: Droplets,
    headline: "See connections more clearly.",
    detail:
      "Verified leak and outage information reveals pipe-burst hotspots and trends across a neighbourhood.",
  },
  {
    id: "electricity",
    name: "Electricity",
    icon: Zap,
    headline: "A more informed response.",
    detail:
      "Verified interruption reports help communities and utility teams escalate recurring substation faults.",
  },
  {
    id: "participation",
    name: "Community participation",
    icon: ShieldCheck,
    headline: "People make the difference.",
    detail:
      "Verified participation information shows how residents collaborate to protect shared ward spaces.",
  },
];

function CivicIntelligenceSection() {
  const [selected, setSelected] = useState(0);
  const active = intelligenceLayers[selected] ?? intelligenceLayers[0];
  if (!active) return null;

  return (
    <section className="intelligence-section light-section ward115-editorial">
      <div className="section-shell">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Civic intelligence</span>
            <h2>
              Understand more.
              <br />
              <em>Respond better.</em>
            </h2>
          </div>
          <p>
            Better information creates better connections between residents, communities and
            municipal services.
          </p>
        </div>

        <div className={`intelligence-layout intelligence-${active.id}`}>
          <div className="intelligence-visual">
            <div className="intelligence-visual-top">
              <span className="mono">
                <span className="status-dot" />
                CIVIC INFORMATION / CONCEPT
              </span>
              <Layers size={18} />
            </div>
            <svg
              viewBox="0 0 640 340"
              role="img"
              aria-label={`${active.name} illustrative information network`}
            >
              <g className="network-grid">
                {Array.from({ length: 9 }, (_, i) => (
                  <path key={i} d={`M${60 + i * 65} 30V310 M30 ${40 + i * 32}H610`} />
                ))}
              </g>
              <g className="network-paths">
                <path
                  d={
                    selected % 2 === 0
                      ? "M50 230L160 230L230 150L360 150L450 80L580 80"
                      : "M50 100L160 100L230 190L360 190L450 250L580 250"
                  }
                />
                <path d="M90 50L180 100L300 100L390 220L570 220" />
                <path d="M70 300L210 250L300 250L420 160L570 160" />
              </g>
              <g className="network-nodes">
                {[
                  [160, 230],
                  [230, 150],
                  [360, 150],
                  [450, 80],
                  [180, 100],
                  [390, 220],
                  [300, 250],
                ].map(([x, y], i) => (
                  <g key={i} className="network-node">
                    <circle cx={x} cy={y} r="15" />
                    <circle cx={x} cy={y} r="4" />
                  </g>
                ))}
              </g>
            </svg>
            <div className="intelligence-visual-bottom">
              <span className="mono">ILLUSTRATIVE · CIVIC TOPOLOGY</span>
              <span>People → Information → Action</span>
            </div>
          </div>

          <div className="intelligence-panel">
            <div
              className="intelligence-tabs"
              role="tablist"
              aria-label="Civic intelligence layers"
            >
              {intelligenceLayers.map((layer, i) => (
                <Button
                  key={layer.id}
                  variant="ghost"
                  role="tab"
                  aria-selected={i === selected}
                  onClick={() => setSelected(i)}
                  className={i === selected ? "selected" : ""}
                >
                  <layer.icon size={18} />
                  {layer.name}
                  <ArrowRight size={15} />
                </Button>
              ))}
            </div>
            <div className="intelligence-detail" role="tabpanel">
              <h3>{active.headline}</h3>
              <p>{active.detail}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CouncillorHeroBanner({
  portraitUrl,
  onSelectView,
  wardNumber,
  municipalityId,
  municipalityName,
  personDisplayName,
  roleKind,
  partyName,
  partyTheme,
  whatsappNumber,
  email,
  bio,
  claimed,
  onClaim,
}: {
  portraitUrl?: string | undefined;
  onSelectView: (view: Ward115ViewId) => void;
  wardNumber: string;
  municipalityId?: string | undefined;
  municipalityName: string;
  personDisplayName: string;
  roleKind: "councillor" | "candidate";
  partyName?: string | null | undefined;
  partyTheme: PartyTheme;
  whatsappNumber?: string | null | undefined;
  email?: string | null | undefined;
  bio?: string | null | undefined;
  claimed?: boolean | undefined;
  onClaim?: (() => void) | undefined;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [portraitUrl]);

  const { firstLines, emphasizedLast, firstName } = splitEditorialName(personDisplayName);
  const initials = getCouncillorInitials(personDisplayName, wardNumber);
  const waHref = whatsappNumber
    ? `${formatWaHref(whatsappNumber)}?text=JOIN${wardNumber}`
    : isOfficialCojWard115(
          municipalityName.toLowerCase().includes("johannesburg") ? "coj" : "",
          wardNumber,
        )
      ? ward.join
      : undefined;

  return (
    <section className="councillor-section dark-section ward115-editorial">
      <div className="section-shell">
        <span className="eyebrow">
          {roleKind === "candidate"
            ? `2026 LGE Candidate · Ward ${wardNumber} · ${partyTheme.abbrev}`
            : `Your councillor · Ward ${wardNumber} · ${partyTheme.abbrev}`}
        </span>
        <div className="councillor-layout">
          <div className="councillor-image">
            {portraitUrl && !imgFailed ? (
              <img
                src={portraitUrl}
                alt={personDisplayName}
                onError={() => setImgFailed(true)}
                loading="lazy"
              />
            ) : (
              <div className="w-full aspect-[4/5] overflow-hidden border border-[var(--ward-dark-line)]">
                <MunicipalBannerPortrait
                  municipalityId={municipalityId}
                  municipalityName={municipalityName}
                  wardNumber={wardNumber}
                  initials={initials}
                  personDisplayName={personDisplayName}
                  partyName={partyName}
                  theme={partyTheme}
                  variant="hero"
                  roleKind={roleKind}
                  claimed={claimed}
                />
              </div>
            )}
            <span className="mono">
              WARD {wardNumber} / {municipalityName.toUpperCase()}
            </span>
          </div>
          <div className="councillor-copy">
            <span className="eyebrow">
              {partyName ?? partyTheme.abbrev} · An accessible connection.
            </span>
            <h2>
              {firstLines.map((line) => (
                <span key={line}>
                  {line}
                  <br />
                </span>
              ))}
              <em>{emphasizedLast}</em>
            </h2>
            <p className="councillor-role">
              {roleKind === "candidate"
                ? `2026 Local Government candidate for Ward ${wardNumber}${claimed ? " · Shadow Councillor" : ""}.`
                : `Your Ward ${wardNumber} councillor.`}
            </p>
            <p>
              {bio?.trim()
                ? `“${bio.trim()}”`
                : "A connection between your neighbourhood and the municipal services that support it."}
            </p>
            <p>
              {roleKind === "candidate"
                ? `${firstName} stands ready to represent Ward ${wardNumber} residents, monitor municipal service delivery, and surface local priorities.`
                : `${firstName} can help follow up on issues you’ve logged. City departments and service providers investigate and carry out repairs.`}
            </p>
            {waHref ? (
              <Action href={waHref} external>
                Connect with {firstName}
              </Action>
            ) : roleKind === "candidate" && !claimed && onClaim ? (
              <Action onNavigate={onClaim}>Claim Shadow Profile</Action>
            ) : email ? (
              <Action href={`mailto:${email}`}>Email {firstName}</Action>
            ) : (
              <Action onNavigate={() => onSelectView("services")}>Report a ward fault</Action>
            )}
            <button type="button" className="inline-link" onClick={() => onSelectView("services")}>
              Log a municipal issue first <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CommunityDirectorySection({
  wardNumber,
  shortMunicipality,
  personDisplayName,
  roleKind,
  suburbs,
  geometry,
  whatsappNumber,
  onSelectView,
}: {
  wardNumber: string;
  shortMunicipality: string;
  personDisplayName: string;
  roleKind: "councillor" | "candidate";
  suburbs: string[];
  geometry: WardGeometrySpec;
  whatsappNumber?: string | null | undefined;
  onSelectView: (view: Ward115ViewId) => void;
}) {
  const gallery = useRef<HTMLDivElement>(null);
  useDragToScroll(gallery);
  const { firstName } = splitEditorialName(personDisplayName);
  const displaySuburbs = suburbs.slice(0, 6);
  const waJoinHref = whatsappNumber
    ? `${formatWaHref(whatsappNumber)}?text=JOIN${wardNumber}`
    : undefined;

  return (
    <section className="community-section light-section ward115-editorial">
      <div className="section-shell">
        <div className="section-heading">
          <div>
            <span className="eyebrow">The people make the place</span>
            <h2>
              Closer.
              <br />
              <em>Together.</em>
            </h2>
          </div>
          <div>
            <p>Different streets. Shared everyday moments. Stay connected to your neighbourhood.</p>
            <div className="gallery-controls">
              <Button
                variant="outline"
                size="icon"
                title="Previous neighbourhoods"
                aria-label="Previous neighbourhoods"
                onClick={() => gallery.current?.scrollBy({ left: -300, behavior: "smooth" })}
              >
                <ArrowLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                title="Next neighbourhoods"
                aria-label="Next neighbourhoods"
                onClick={() => gallery.current?.scrollBy({ left: 300, behavior: "smooth" })}
              >
                <ArrowRight />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="neighbourhood-gallery touch-scroll-x" ref={gallery}>
        {displaySuburbs.map((name, i) => (
          <article className={`neighbourhood-tile neighbourhood-${i % 5}`} key={name}>
            <BoundaryArt path={geometry.boundaryPath} />
            <div className="neighbourhood-tile-top mono">
              {shortMunicipality.toUpperCase()} <span>0{i + 1}</span>
            </div>
            <div className="neighbourhood-tile-bottom">
              <span className="eyebrow">Our neighbourhoods</span>
              <h3>{name}</h3>
              <a
                href={`#ward-${wardNumber}-joining`}
                aria-label={`Join the community from ${name}`}
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById(`ward-${wardNumber}-joining`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                Find your connection <ArrowUpRight size={18} />
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="section-shell">
        <div id={`ward-${wardNumber}-joining`} className="community-joining">
          <div className="joining-intro">
            <span className="eyebrow">Your local conversation</span>
            <h3>
              A neighbourhood.
              <br />
              <em>Not just a group.</em>
            </h3>
            <p>
              Ward {wardNumber} community channels connect residents with local updates and service
              delivery information across {shortMunicipality}.
            </p>
            {waJoinHref ? (
              <Action href={waJoinHref} external>
                <MessageCircle size={18} />
                Request to join
              </Action>
            ) : (
              <Action onNavigate={() => onSelectView("services")}>
                <MessageCircle size={18} />
                View service channels
              </Action>
            )}
            <span className="privacy-note">
              <ShieldCheck size={15} />
              Your personal details belong in a private chat.
            </span>
          </div>

          <ol className="joining-steps">
            <li>
              <span className="mono">01</span>
              <div>
                <h4>Start with your reference.</h4>
                <p>
                  Log municipal issues first via{" "}
                  <a href="/ReportApp">
                    CivicRewards Reporting <ArrowUpRight size={13} />
                  </a>{" "}
                  or your city fault desk.
                </p>
              </div>
            </li>
            <li>
              <span className="mono">02</span>
              <div>
                <h4>Say hello to {firstName}.</h4>
                <p>
                  {roleKind === "candidate"
                    ? `Reach out to ${firstName} with your street area and Ward ${wardNumber} priorities.`
                    : `Send `}
                  {roleKind !== "candidate" && (
                    <>
                      <strong className="mono">JOIN{wardNumber}</strong>, your full name and full
                      address privately — never post personal details in a public group.
                    </>
                  )}
                </p>
              </div>
            </li>
            <li>
              <span className="mono">03</span>
              <div>
                <h4>You’re part of the conversation.</h4>
                <p>
                  Track Ward {wardNumber} updates, ballot details, and local neighbourhood alerts
                  together.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function Ward115PersonalPage({
  wardNumber = "115",
  municipalityId = "coj",
  municipalityName = "City of Johannesburg",
  personName = "Mark van der Merwe",
  roleKind = "councillor",
  partyName = "Democratic Alliance",
  partyTheme = DA_THEME,
  suburbs: providedSuburbs,
  regionName,
  mapCenter,
  whatsappNumber,
  email,
  bio,
  claimed,
  portraitUrl,
  activeView,
  onSelectView,
  isDark = false,
  councillorPanel,
  wardPanel,
  chartsPanel,
  poaPanel,
  onClaim,
}: {
  wardNumber?: string | undefined;
  municipalityId?: string | undefined;
  municipalityName?: string | undefined;
  personName?: string | undefined;
  roleKind?: "councillor" | "candidate" | undefined;
  partyName?: string | null | undefined;
  partyTheme?: PartyTheme | undefined;
  suburbs?: string[] | undefined;
  regionName?: string | null | undefined;
  mapCenter?: { lat: number; lng: number; label?: string } | undefined;
  whatsappNumber?: string | null | undefined;
  email?: string | null | undefined;
  bio?: string | null | undefined;
  claimed?: boolean | undefined;
  portraitUrl?: string | undefined;
  activeView?: Ward115ViewId | undefined;
  onSelectView?: ((view: Ward115ViewId) => void) | undefined;
  isDark?: boolean | undefined;
  councillorPanel?: React.ReactNode | undefined;
  wardPanel?: React.ReactNode | undefined;
  chartsPanel?: React.ReactNode | undefined;
  poaPanel?: React.ReactNode | undefined;
  onClaim?: (() => void) | undefined;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [internalView, setInternalView] = useState<Ward115ViewId>("overview");
  const currentView = activeView ?? internalView;
  const wardScopeKey = `${municipalityId}-${wardNumber}`;
  const prevScopeRef = useRef(wardScopeKey);
  const [visitedViews, setVisitedViews] = useState<Set<Ward115ViewId>>(
    () => new Set([currentView]),
  );

  useEffect(() => {
    if (prevScopeRef.current !== wardScopeKey) {
      prevScopeRef.current = wardScopeKey;
      setVisitedViews(new Set([currentView]));
      return;
    }
    setVisitedViews((prev) => {
      if (prev.has(currentView)) return prev;
      const next = new Set(prev);
      next.add(currentView);
      return next;
    });
  }, [currentView, wardScopeKey]);

  const isOfficial115 = isOfficialCojWard115(municipalityId, wardNumber);
  const shortMunicipality = useMemo(
    () => formatShortMunicipality(municipalityId, municipalityName),
    [municipalityId, municipalityName],
  );
  const parsedSuburbs = useMemo(
    () =>
      isOfficial115 && (!providedSuburbs || providedSuburbs.length === 0)
        ? ward.neighbourhoods
        : parseWardSuburbs(providedSuburbs, regionName, wardNumber),
    [isOfficial115, providedSuburbs, regionName, wardNumber],
  );
  const geometry = useMemo(
    () => getWardGeometry(municipalityId, wardNumber, mapCenter ?? null),
    [municipalityId, wardNumber, mapCenter],
  );

  const pagesForRole = useMemo(
    () =>
      ALL_PAGES.map((p) =>
        p.id === "councillor"
          ? { ...p, label: roleKind === "candidate" ? "Candidate" : "Councillor" }
          : p,
      ),
    [roleKind],
  );

  const currentIdx = pagesForRole.findIndex((p) => p.id === currentView);
  const prevPage = currentIdx > 0 ? pagesForRole[currentIdx - 1] : null;
  const nextPage = currentIdx < pagesForRole.length - 1 ? pagesForRole[currentIdx + 1] : null;

  const partyCssVars = useMemo(() => getPartyEditorialStyle(partyTheme), [partyTheme]);
  const themeKey = `${partyTheme.abbrev}-${municipalityId}-${wardNumber}`;

  function handleSelectView(view: Ward115ViewId) {
    if (view === "charts") preloadChartsPanel();
    if (view === "ward") preloadWardMapChunk();

    setVisitedViews((prev) => {
      if (prev.has(view)) return prev;
      const next = new Set(prev);
      next.add(view);
      return next;
    });

    if (onSelectView) {
      onSelectView(view);
    } else {
      setInternalView(view);
    }
    if (typeof window !== "undefined") {
      const rect = root.current?.getBoundingClientRect();
      if (rect && rect.top < -12) {
        root.current?.scrollIntoView({ behavior: "auto", block: "start" });
      }
      if (view === "ward") {
        window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
      }
    }
  }

  const stageSwipeHandlers = useHorizontalSwipe({
    onSwipeLeft: () => nextPage && handleSelectView(nextPage.id),
    onSwipeRight: () => prevPage && handleSelectView(prevPage.id),
  });

  const canvasSurface = isDark
    ? "bg-[var(--ward-charcoal)] text-[var(--ward-ivory)]"
    : "bg-[var(--ward-ivory)] text-[var(--ward-navy)]";
  const surfaceBorder = isDark
    ? "border-[color-mix(in_srgb,var(--ward-sky)_24%,transparent)]"
    : "border-[var(--ward-border)]";
  const mutedText = isDark ? "text-[var(--ward-mist)]" : "text-[var(--ward-muted)]";
  const accentText = isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-muted)]";

  const { firstName } = splitEditorialName(personName);
  const roleLabel =
    roleKind === "candidate"
      ? `Candidate ${personName.replace(/^Councillor\s+/i, "")}`
      : personName;

  return (
    <div
      ref={root}
      style={partyCssVars}
      className="ward115-page-scope ward-experience rounded-[4px] border border-[color-mix(in_srgb,var(--ward-royal)_28%,transparent)] shadow-[0_20px_50px_rgba(5,20,56,0.16)]"
    >
      <PagedNavigation
        activeView={currentView}
        onSelectView={handleSelectView}
        wardNumber={wardNumber}
        shortMunicipality={shortMunicipality}
        roleKind={roleKind}
        totalPages={pagesForRole}
      />

      <div {...stageSwipeHandlers}>
        {currentView === "overview" && (
          <OverviewPage
            onSelectView={handleSelectView}
            wardNumber={wardNumber}
            municipalityName={municipalityName}
            shortMunicipality={shortMunicipality}
            personDisplayName={personName}
            roleKind={roleKind}
            partyTheme={partyTheme}
            geometry={geometry}
            themeKey={themeKey}
          />
        )}

        {(visitedViews.has("councillor") || currentView === "councillor") && (
          <div
            className={currentView === "councillor" ? "ward-page-stage block" : "hidden"}
            aria-hidden={currentView !== "councillor"}
          >
            <CouncillorHeroBanner
              portraitUrl={portraitUrl}
              onSelectView={handleSelectView}
              wardNumber={wardNumber}
              municipalityId={municipalityId}
              municipalityName={municipalityName}
              personDisplayName={personName}
              roleKind={roleKind}
              partyName={partyName}
              partyTheme={partyTheme}
              whatsappNumber={whatsappNumber}
              email={email}
              bio={bio}
              claimed={claimed}
              onClaim={onClaim}
            />
            {councillorPanel && (
              <section className={`border-b ${surfaceBorder} ${canvasSurface}`}>
                <div className="section-shell">
                  <div
                    className={`flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b ${surfaceBorder}`}
                  >
                    <div>
                      <span className={`eyebrow ${accentText}`}>
                        {roleKind === "candidate"
                          ? "2026 Ballot Profile · Section 02"
                          : "Official Directory Desk · Section 02"}
                      </span>
                      <h2
                        className={`ward115-font-serif text-3xl sm:text-5xl leading-[1.03] mt-2 ${
                          isDark ? "text-[var(--ward-ivory)]" : "text-[var(--ward-navy)]"
                        }`}
                      >
                        Contacts, QR &amp;{" "}
                        <em className={accentText}>
                          {roleKind === "candidate" ? "ward platform." : "ward pulse."}
                        </em>
                      </h2>
                    </div>
                    <p className={`text-xs sm:text-[13px] max-w-sm leading-relaxed ${mutedText}`}>
                      {roleKind === "candidate"
                        ? `Direct candidate profile details, ${partyTheme.abbrev} ballot standing, QR link, and live Ward ${wardNumber} activity.`
                        : `Direct WhatsApp and email lines, community channels, covered suburbs, and live Ward ${wardNumber} reporting snapshot.`}
                    </p>
                  </div>
                  {councillorPanel}
                </div>
              </section>
            )}
            <CommunityDirectorySection
              wardNumber={wardNumber}
              shortMunicipality={shortMunicipality}
              personDisplayName={personName}
              roleKind={roleKind}
              suburbs={parsedSuburbs}
              geometry={geometry}
              whatsappNumber={whatsappNumber}
              onSelectView={handleSelectView}
            />
          </div>
        )}

        {(visitedViews.has("ward") || currentView === "ward") && (
          <div
            className={currentView === "ward" ? "ward-page-stage block" : "hidden"}
            aria-hidden={currentView !== "ward"}
          >
            <GeographicExperience
              wardNumber={wardNumber}
              municipalityId={municipalityId}
              municipalityName={municipalityName}
              shortMunicipality={shortMunicipality}
              suburbs={parsedSuburbs}
              geometry={geometry}
              mapCenter={mapCenter}
            />
            {wardPanel && (
              <section className={`border-t ${surfaceBorder} ${canvasSurface}`}>
                <div className="section-shell">{wardPanel}</div>
              </section>
            )}
          </div>
        )}

        {currentView === "charts" && (
          <div className="ward-page-stage">
            <section className="ward115-tab-hero ward115-editorial">
              <div className="section-shell">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-6 border-b border-[var(--ward-dark-line)] text-[var(--ward-mist)]">
                  <span className="mono">WARD {wardNumber} TELEMETRY &amp; REGISTRY</span>
                  <span className="mono">
                    WARD {wardNumber} · {municipalityName.toUpperCase()}
                  </span>
                </div>
                <div className="section-heading !mb-0">
                  <div>
                    <span className="eyebrow">Service delivery &amp; IEC registry</span>
                    <h2>
                      Service metrics
                      <br />
                      <em>in clear view.</em>
                    </h2>
                  </div>
                  <p>
                    Live municipal fault queues, 14-day resolution trends, suburb hotspots, and
                    certified 2026 ballot composition for Ward {wardNumber}.
                  </p>
                </div>
              </div>
            </section>
            {chartsPanel && (
              <section className={`border-b ${surfaceBorder} ${canvasSurface}`}>
                <div className="section-shell">{chartsPanel}</div>
              </section>
            )}
            <CivicIntelligenceSection />
          </div>
        )}

        {(visitedViews.has("poa") || currentView === "poa") && (
          <div
            className={currentView === "poa" ? "ward-page-stage block" : "hidden"}
            aria-hidden={currentView !== "poa"}
          >
            <section className="ward115-tab-hero ward115-editorial">
              <div className="section-shell">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-6 border-b border-[var(--ward-dark-line)] text-[var(--ward-mist)]">
                  <span className="mono">OFFICIAL RESIDENCY DESK</span>
                  <span className="mono">
                    WARD {wardNumber} · {municipalityName.toUpperCase()}
                  </span>
                </div>
                <div className="section-heading !mb-0">
                  <div>
                    <span className="eyebrow">FICA, school &amp; employer verification</span>
                    <h2>
                      Proof of address,
                      <br />
                      <em>clarified.</em>
                    </h2>
                  </div>
                  <p>
                    Prepare your Ward {wardNumber} Residence Confirmation draft and dispatch it to{" "}
                    {roleLabel}’s desk ({firstName}).
                  </p>
                </div>
              </div>
            </section>
            <section className={canvasSurface}>
              <div className="section-shell">{poaPanel}</div>
            </section>
          </div>
        )}

        {currentView === "services" && (
          <ServicesAndSystemsPage
            onSelectView={handleSelectView}
            wardNumber={wardNumber}
            municipalityId={municipalityId}
            municipalityName={municipalityName}
            roleKind={roleKind}
            geometry={geometry}
            themeKey={themeKey}
          />
        )}
      </div>

      {/* Bottom Paged Bar */}
      <div className="ward115-pager">
        <div className="ward115-pager-inner">
          <button
            type="button"
            className="pager-btn"
            disabled={!prevPage}
            onClick={() => prevPage && handleSelectView(prevPage.id)}
          >
            <ChevronLeft size={15} />
            {prevPage ? prevPage.label : "Start"}
          </button>

          <div
            className="pager-dots"
            role="tablist"
            aria-label={`Ward ${wardNumber} page indicator`}
          >
            <button
              type="button"
              className={`pager-dot-btn inline-flex items-center gap-1 ${
                currentView === "overview" ? "is-active" : ""
              }`}
              onClick={() => handleSelectView("overview")}
            >
              <Home size={11} />
              01
            </button>
            {pagesForRole.slice(1).map((page) => (
              <button
                key={page.id}
                type="button"
                role="tab"
                aria-selected={currentView === page.id}
                className={`pager-dot-btn ${currentView === page.id ? "is-active" : ""}`}
                onClick={() => handleSelectView(page.id)}
              >
                {page.num}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pager-btn"
            disabled={!nextPage}
            onClick={() => nextPage && handleSelectView(nextPage.id)}
          >
            {nextPage ? nextPage.label : "End"}
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <footer className="site-footer dark-section ward115-editorial">
        <div className="footer-top">
          <button type="button" className="brand" onClick={() => handleSelectView("overview")}>
            WARD {wardNumber}
            <span>
              {partyTheme.abbrev} · {shortMunicipality}
            </span>
          </button>
          <a
            href="https://www.signaldesk.co.za"
            target="_blank"
            rel="noreferrer"
            className="signaldesk-brand"
          >
            SIGNAL DESK <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="footer-bottom">
          <p>A community connection. Not an official {municipalityName} website.</p>
          <nav aria-label={`Ward ${wardNumber} footer navigation`}>
            <a href={ward.privacy} target="_blank" rel="noreferrer">
              Privacy
            </a>
            <a href="/councillor/dashboard">Councillor dashboard</a>
            <a href="/candidates">2026 Candidates</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
