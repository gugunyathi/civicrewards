import { useId, useState } from "react";
import { PartyEmblem, type PartyTheme } from "./partyTheme";

interface MunicipalBannerSpec {
  key: string;
  title: string;
  logoSrc: string;
  wallBg: string;
  headerColor: string;
  blendMultiply: boolean;
  accentRule: string;
}

const MUNICIPAL_BANNER_SPECS: Record<string, MunicipalBannerSpec> = {
  coj: {
    key: "coj",
    title: "City of Johannesburg",
    logoSrc: "/assets/ward115/logos/city-of-joburg.jpg",
    wallBg: "#FFD600",
    headerColor: "#1F2937",
    blendMultiply: true,
    accentRule: "rgba(31,41,55,0.22)",
  },
  coct: {
    key: "coct",
    title: "City of Cape Town",
    logoSrc: "/assets/aistudio/image_adb37153.png",
    wallBg: "#F4F4F4",
    headerColor: "#141920",
    blendMultiply: true,
    accentRule: "rgba(20,25,32,0.16)",
  },
  ethekwini: {
    key: "ethekwini",
    title: "eThekwini Municipality",
    logoSrc: "/assets/aistudio/image_49ef95ff.png",
    wallBg: "#2B2A7A",
    headerColor: "#FFFFFF",
    blendMultiply: false,
    accentRule: "rgba(255,255,255,0.24)",
  },
  tshwane: {
    key: "tshwane",
    title: "City of Tshwane",
    logoSrc: "/assets/aistudio/image_dec2fd8a.png",
    wallBg: "#FFFFFF",
    headerColor: "#1B3B2B",
    blendMultiply: true,
    accentRule: "rgba(27,59,43,0.16)",
  },
  ekurhuleni: {
    key: "ekurhuleni",
    title: "City of Ekurhuleni",
    logoSrc: "/assets/aistudio/image_52a353b3.png",
    wallBg: "#FFFFFF",
    headerColor: "#141920",
    blendMultiply: true,
    accentRule: "rgba(20,25,32,0.15)",
  },
  "nelson-mandela-bay": {
    key: "nelson-mandela-bay",
    title: "Nelson Mandela Bay",
    logoSrc: "/assets/aistudio/image_849e33e3.png",
    wallBg: "#FFFFFF",
    headerColor: "#14375A",
    blendMultiply: true,
    accentRule: "rgba(20,55,90,0.16)",
  },
  "buffalo-city": {
    key: "buffalo-city",
    title: "Buffalo City Metro",
    logoSrc: "/assets/aistudio/image_4f7d729b.png",
    wallBg: "#FFFFFF",
    headerColor: "#1E1E1E",
    blendMultiply: true,
    accentRule: "rgba(139,30,36,0.18)",
  },
  mangaung: {
    key: "mangaung",
    title: "Mangaung Metro",
    logoSrc: "/assets/aistudio/image_6b9503ec.png",
    wallBg: "#FFFFFF",
    headerColor: "#1A1A1A",
    blendMultiply: true,
    accentRule: "rgba(26,26,26,0.16)",
  },
  msunduzi: {
    key: "msunduzi",
    title: "Msunduzi Municipality",
    logoSrc: "/assets/aistudio/image_f755e885.png",
    wallBg: "#FFFFFF",
    headerColor: "#163326",
    blendMultiply: true,
    accentRule: "rgba(22,51,38,0.18)",
  },
};

function getMunicipalBannerSpec(
  municipalityId?: string | null,
  municipalityName?: string | null,
): MunicipalBannerSpec | null {
  const id = (municipalityId ?? "").toLowerCase().trim();
  const name = (municipalityName ?? "").toLowerCase().trim();
  const combined = `${id} ${name}`;

  if (id === "coj" || combined.includes("johannesburg") || combined.includes("joburg")) {
    return MUNICIPAL_BANNER_SPECS["coj"]!;
  }
  if (
    id === "coct" ||
    id === "cpt" ||
    combined.includes("cape town") ||
    combined.includes("cape-town")
  ) {
    return MUNICIPAL_BANNER_SPECS["coct"]!;
  }
  if (id === "ethekwini" || combined.includes("ethekwini") || combined.includes("durban")) {
    return MUNICIPAL_BANNER_SPECS["ethekwini"]!;
  }
  if (
    id === "tshwane" ||
    id === "cot" ||
    combined.includes("tshwane") ||
    combined.includes("pretoria")
  ) {
    return MUNICIPAL_BANNER_SPECS["tshwane"]!;
  }
  if (id === "ekurhuleni" || combined.includes("ekurhuleni") || combined.includes("east rand")) {
    return MUNICIPAL_BANNER_SPECS["ekurhuleni"]!;
  }
  if (
    id === "nelson-mandela-bay" ||
    id === "nmbm" ||
    combined.includes("nelson mandela") ||
    combined.includes("nelson-mandela") ||
    combined.includes("gqeberha")
  ) {
    return MUNICIPAL_BANNER_SPECS["nelson-mandela-bay"]!;
  }
  if (
    id === "buffalo-city" ||
    id === "bcmm" ||
    combined.includes("buffalo city") ||
    combined.includes("buffalo-city") ||
    combined.includes("east london")
  ) {
    return MUNICIPAL_BANNER_SPECS["buffalo-city"]!;
  }
  if (
    id === "mangaung" ||
    id === "mmm" ||
    combined.includes("mangaung") ||
    combined.includes("bloemfontein")
  ) {
    return MUNICIPAL_BANNER_SPECS["mangaung"]!;
  }
  if (id === "msunduzi" || combined.includes("msunduzi") || combined.includes("pietermaritzburg")) {
    return MUNICIPAL_BANNER_SPECS["msunduzi"]!;
  }

  return null;
}

/**
 * Tailored portrait bust silhouette rendered in the councillor's party suit palette
 * standing cleanly in front of the municipal step-and-repeat logo wall.
 */
function CouncillorFigureSilhouette({
  initials,
  theme,
  variant,
}: {
  initials: string;
  theme: PartyTheme;
  variant: "card" | "compact" | "hero";
}) {
  const gradId = useId();
  const isHero = variant === "hero";
  const isCompact = variant === "compact";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative mx-auto flex flex-col items-center justify-end w-full"
    >
      <svg
        viewBox="0 0 180 155"
        className={`block w-auto drop-shadow-[0_10px_22px_rgba(0,0,0,0.42)] ${
          isHero
            ? "h-[210px] sm:h-[255px]"
            : isCompact
              ? "h-[74px] sm:h-[82px]"
              : "h-[120px] sm:h-[128px]"
        }`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.editorial.navy} />
            <stop offset="100%" stopColor={theme.editorial.charcoal} />
          </linearGradient>
        </defs>

        {/* Head silhouette with warm civic backdrop halo */}
        <circle
          cx="90"
          cy="44"
          r="25"
          fill={theme.editorial.navy}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="2.5"
        />

        {/* Shoulders & tailored jacket */}
        <path
          d="M22 155 C24 106 46 84 90 84 C134 84 156 106 158 155 Z"
          fill={`url(#${gradId})`}
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="2"
        />

        {/* Crisp white shirt V-collar & party-accent tie */}
        <polygon points="73,84 107,84 90,126" fill="#FFFFFF" opacity="0.96" />
        <polygon points="85,88 95,88 93,128 90,136 87,128" fill={theme.accent} />

        {/* Subtle lapel accents */}
        <path d="M73 84 L86 122 L66 112 Z" fill="rgba(255,255,255,0.12)" />
        <path d="M107 84 L94 122 L114 112 Z" fill="rgba(255,255,255,0.12)" />

        {/* Initials inside portrait head */}
        <text
          x="90"
          y="51"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="18"
          fontWeight="700"
          fontFamily="Georgia, serif"
          letterSpacing="0.8"
        >
          {initials}
        </text>
      </svg>
    </div>
  );
}

/**
 * Mark-style step-and-repeat municipal press-wall portrait placeholder.
 * Renders repeating municipality logos behind a tailored party-coloured councillor figure.
 * Falls back gracefully to party-themed boundary artwork for smaller municipalities.
 */
export function MunicipalBannerPortrait({
  municipalityId,
  municipalityName,
  wardNumber,
  initials,
  personDisplayName,
  partyName,
  theme,
  variant = "card",
  roleKind = "councillor",
  claimed = false,
}: {
  municipalityId?: string | null | undefined;
  municipalityName?: string | null | undefined;
  wardNumber: string;
  initials: string;
  personDisplayName?: string | undefined;
  partyName?: string | null | undefined;
  theme: PartyTheme;
  variant?: "card" | "compact" | "hero" | undefined;
  roleKind?: "councillor" | "candidate" | undefined;
  claimed?: boolean | undefined;
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const spec = getMunicipalBannerSpec(municipalityId, municipalityName);

  // Fallback for local municipalities outside the 9 metro/city banners
  if (!spec || logoFailed) {
    return (
      <div
        className={`relative h-full w-full flex flex-col justify-between text-white overflow-hidden ${
          variant === "hero" ? "p-5 sm:p-6" : variant === "compact" ? "p-2.5" : "p-3"
        }`}
        style={{
          background: `linear-gradient(155deg, ${theme.editorial.navy} 0%, ${theme.editorial.heroMid} 58%, ${theme.editorial.charcoal} 100%)`,
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 180 220"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M15 35 L78 18 L145 48 L162 118 L128 188 L42 195 L18 128 Z"
            fill="none"
            stroke={theme.editorial.sky}
            strokeWidth="1.2"
          />
          <path
            d="M36 58 L82 46 L124 68 L138 118 L112 162 L54 166 L36 118 Z"
            fill="none"
            stroke={theme.editorial.sky}
            strokeWidth="0.9"
            strokeDasharray="3 3"
          />
        </svg>

        <div className="relative flex items-center justify-between gap-1">
          {theme.logoImg && variant !== "compact" ? (
            <img
              src={theme.logoImg}
              alt={`${theme.abbrev} logo`}
              className="h-5 w-auto object-contain rounded-xs bg-white/95 px-1 py-0.5 !border-0"
            />
          ) : (
            <PartyEmblem theme={theme} compact />
          )}
          {variant === "hero" && (
            <span className="font-mono text-[11px] font-bold text-white/85">WARD {wardNumber}</span>
          )}
        </div>

        <div className="relative my-auto py-2 text-center">
          <span
            className={`ward115-font-serif block text-white leading-none tracking-tight ${
              variant === "compact"
                ? "text-2xl sm:text-3xl"
                : variant === "hero"
                  ? "text-6xl"
                  : "text-5xl sm:text-[54px]"
            }`}
          >
            {initials}
          </span>
          {variant === "hero" && personDisplayName && (
            <p className="mt-3 ward115-font-serif text-xl text-white/95">{personDisplayName}</p>
          )}
          {variant === "hero" && (
            <p className="font-mono text-[11px] mt-1 text-white/75">{partyName ?? theme.abbrev}</p>
          )}
        </div>

        <div className="relative pt-2 border-t border-white/15 flex items-center justify-between gap-1 font-mono text-[10px] text-white/85 tabular-nums">
          <span>
            {variant === "hero"
              ? roleKind === "candidate"
                ? "LGE 2026"
                : "WARD OFFICE"
              : `WARD ${wardNumber}`}
          </span>
          {variant !== "compact" && (
            <span className="truncate">
              {variant === "hero" && claimed ? "CLAIMED" : theme.abbrev}
            </span>
          )}
        </div>
      </div>
    );
  }

  const tileCount = variant === "hero" ? 9 : variant === "compact" ? 4 : 6;
  const isHero = variant === "hero";
  const isCompact = variant === "compact";

  return (
    <div
      className="relative h-full w-full overflow-hidden flex flex-col justify-between select-none"
      style={{ backgroundColor: spec.wallBg }}
    >
      {/* Top Municipal Step-and-Repeat Header (Echoes "City of Johannesburg" in Mark's image) */}
      <div
        className={`relative z-10 text-center font-display font-extrabold tracking-tight leading-none ${
          isHero
            ? "px-4 pt-3.5 pb-2 text-base sm:text-xl"
            : isCompact
              ? "px-1.5 pt-1.5 pb-1 text-[9px] truncate"
              : "px-2 pt-2.5 pb-1.5 text-[11px] sm:text-xs"
        }`}
        style={{
          color: spec.headerColor,
          borderBottom: `1px solid ${spec.accentRule}`,
        }}
      >
        {spec.title}
      </div>

      {/* Step-and-Repeat Repeating Municipal Logo Backdrop Wall */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-6 bottom-4 grid place-items-center ${
          isHero
            ? "grid-cols-3 gap-3 px-4 py-3"
            : isCompact
              ? "grid-cols-2 gap-1.5 px-1.5 py-2"
              : "grid-cols-2 gap-2.5 px-2.5 py-2"
        }`}
      >
        {Array.from({ length: tileCount }).map((_, idx) => {
          const stagger = idx % 2 === 1 ? "translate-y-1.5" : "-translate-y-0.5";
          return (
            <div key={idx} className={`flex items-center justify-center ${stagger}`}>
              <img
                src={spec.logoSrc}
                alt=""
                loading="lazy"
                onError={() => setLogoFailed(true)}
                className={`w-auto object-contain !border-0 !aspect-auto ${
                  spec.blendMultiply ? "mix-blend-multiply" : ""
                } ${
                  isHero
                    ? "h-14 sm:h-16 opacity-90"
                    : isCompact
                      ? "h-8 sm:h-9 opacity-85"
                      : "h-11 sm:h-12 opacity-90"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Subtle Bottom Scrim for Legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

      {/* Foreground Councillor Silhouette Standing Before Press Wall */}
      <div className="relative z-10 mt-auto flex flex-col items-center justify-end">
        <CouncillorFigureSilhouette initials={initials} theme={theme} variant={variant} />
      </div>

      {/* Crisp Footer Overlay matching Portrait Cards */}
      <div
        className={`relative z-20 flex items-center justify-between gap-1 text-white font-mono font-bold tracking-wider uppercase tabular-nums ${
          isHero
            ? "px-3.5 py-2 text-[11px] bg-black/60 backdrop-blur-[2px]"
            : isCompact
              ? "px-2 py-1 text-[9px] bg-black/55"
              : "px-2.5 py-1.5 text-[10px] bg-black/55"
        }`}
      >
        <span>Ward {wardNumber}</span>
        <span className="inline-flex items-center gap-1 truncate">
          {theme.logoImg && !isCompact ? (
            <img
              src={theme.logoImg}
              alt=""
              className="h-3.5 w-auto object-contain rounded-[1px] bg-white/90 px-0.5 !border-0"
            />
          ) : null}
          <span>{theme.abbrev}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Circular avatar badge with the municipality press-wall logo behind the councillor's silhouette/initials.
 */
export function MunicipalBannerAvatar({
  municipalityId,
  municipalityName,
  wardNumber,
  initials,
  theme,
  sizeClass,
  borderColor,
}: {
  municipalityId?: string | null | undefined;
  municipalityName?: string | null | undefined;
  wardNumber: string;
  initials: string;
  theme: PartyTheme;
  sizeClass: string;
  borderColor: string;
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const spec = getMunicipalBannerSpec(municipalityId, municipalityName);

  if (!spec || logoFailed) {
    return (
      <div
        aria-label={`Ward ${wardNumber} ${initials} portrait placeholder`}
        className={`${sizeClass} rounded-full border-2 text-white flex flex-col items-center justify-center shrink-0 shadow-inner relative overflow-hidden`}
        style={{
          borderColor,
          background: theme.bannerBg,
        }}
      >
        <span className="ward115-font-serif text-base sm:text-xl leading-none text-white">
          {initials}
        </span>
        <span className="text-[9px] font-bold tracking-wider text-white/85 leading-none mt-0.5 tabular-nums">
          W{wardNumber}
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label={`${spec.title} Ward ${wardNumber} portrait placeholder`}
      className={`${sizeClass} rounded-full border-[2.5px] shrink-0 shadow-inner relative overflow-hidden flex flex-col items-center justify-end`}
      style={{
        borderColor,
        backgroundColor: spec.wallBg,
      }}
    >
      {/* Tiled Municipal Logos Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-2 gap-1 p-1.5 place-items-center opacity-85"
      >
        <img
          src={spec.logoSrc}
          alt=""
          onError={() => setLogoFailed(true)}
          className={`h-5 sm:h-6 w-auto object-contain ${spec.blendMultiply ? "mix-blend-multiply" : ""}`}
        />
        <img
          src={spec.logoSrc}
          alt=""
          className={`h-5 sm:h-6 w-auto object-contain translate-y-1 ${spec.blendMultiply ? "mix-blend-multiply" : ""}`}
        />
        <img
          src={spec.logoSrc}
          alt=""
          className={`h-5 sm:h-6 w-auto object-contain -translate-y-0.5 ${spec.blendMultiply ? "mix-blend-multiply" : ""}`}
        />
        <img
          src={spec.logoSrc}
          alt=""
          className={`h-5 sm:h-6 w-auto object-contain ${spec.blendMultiply ? "mix-blend-multiply" : ""}`}
        />
      </div>

      {/* Bottom Scrim & Foreground Initials Pill */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <div className="relative z-10 mb-1 flex flex-col items-center">
        <span
          className="inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold text-white leading-none shadow"
          style={{ background: theme.editorial.navy }}
        >
          {initials}
        </span>
      </div>
    </div>
  );
}
