import type { CSSProperties } from "react";

export const MUNICIPALITY_BADGES: Record<string, string> = {
  coj: "JOBURG",
  "city-of-johannesburg-jhb": "JOBURG",
  coct: "CAPE TOWN",
  "city-of-cape-town-cpt": "CAPE TOWN",
  ethekwini: "ETHEKWINI",
  "ethekwini-eth": "ETHEKWINI",
  tshwane: "TSHWANE",
  "city-of-tshwane-tsh": "TSHWANE",
  ekurhuleni: "EKURHULENI",
  "ekurhuleni-eku": "EKURHULENI",
  "nelson-mandela-bay": "NMBM",
  "nelson-mandela-bay-nma": "NMBM",
  "buffalo-city": "BUFFALO CITY",
  "buffalo-city-buf": "BUFFALO CITY",
  mangaung: "MANGAUNG",
  "mangaung-man": "MANGAUNG",
  msunduzi: "MSUNDUZI",
  "the-msunduzi-kzn225": "MSUNDUZI",
};

export function getMunicipalityBadge(
  municipalitySlugOrId: string,
  municipalityName?: string | null,
): string {
  const mapped = MUNICIPALITY_BADGES[municipalitySlugOrId];
  if (mapped) return mapped;
  if (municipalityName) {
    const cleaned = municipalityName
      .replace(/^(City of|The)\s+/i, "")
      .replace(/\s+(Metropolitan|Local|District)?\s*Municipality$/i, "")
      .trim()
      .toUpperCase();
    if (cleaned) return cleaned.slice(0, 18);
  }
  return municipalitySlugOrId.toUpperCase().slice(0, 18);
}

export interface PartyEditorialPalette {
  navy: string;
  royal: string;
  sapphire: string;
  charcoal: string;
  heroMid: string;
  heroEnd: string;
  infraEnd: string;
  tabHeroEnd: string;
  pagerBg: string;
  ivory: string;
  snow: string;
  secondary: string;
  sky: string;
  mist: string;
  muted: string;
  border: string;
  water: string;
  power: string;
  sceneLand: string;
  sceneEarth: string;
  sceneTree: string;
  piePalette: [string, string, string, string, string, string];
}

export interface PartyTheme {
  abbrev: string;
  slogan: string;
  bannerBg: string;
  accent: string;
  darkAccent: string;
  badgeText: string;
  logoImg?: string;
  emblemColors?: [string, string, string];
  editorial: PartyEditorialPalette;
}

export function getPartyEditorialStyle(theme: PartyTheme): CSSProperties {
  const e = theme.editorial;
  return {
    "--ward-navy": e.navy,
    "--ward-royal": e.royal,
    "--ward-sapphire": e.sapphire,
    "--ward-charcoal": e.charcoal,
    "--ward-hero-mid": e.heroMid,
    "--ward-hero-end": e.heroEnd,
    "--ward-infra-end": e.infraEnd,
    "--ward-tab-hero-end": e.tabHeroEnd,
    "--ward-pager-bg": e.pagerBg,
    "--ward-ivory": e.ivory,
    "--ward-snow": e.snow,
    "--ward-secondary": e.secondary,
    "--ward-sky": e.sky,
    "--ward-mist": e.mist,
    "--ward-muted": e.muted,
    "--ward-border": e.border,
    "--ward-water": e.water,
    "--ward-power": e.power,
    "--ward-scene-land": e.sceneLand,
    "--ward-scene-earth": e.sceneEarth,
    "--ward-scene-tree": e.sceneTree,
  } as CSSProperties;
}

export const DA_THEME: PartyTheme = {
  abbrev: "DA",
  slogan: "ONE NATION. ONE FUTURE.",
  bannerBg: "#001993",
  accent: "#001993",
  darkAccent: "#7CC4FA",
  badgeText: "#001993",
  logoImg: "/assets/aistudio/image_1e4c908b.png",
  editorial: {
    navy: "#051438",
    royal: "#001993",
    sapphire: "#1D4ED8",
    charcoal: "#030D26",
    heroMid: "#0C2B73",
    heroEnd: "#030C24",
    infraEnd: "#071E52",
    tabHeroEnd: "#092059",
    pagerBg: "#061844",
    ivory: "#F4F7FC",
    snow: "#FFFFFF",
    secondary: "#E3ECFA",
    sky: "#7CC4FA",
    mist: "#9CC2F2",
    muted: "#3B547E",
    border: "#C7D6EE",
    water: "#38BDF8",
    power: "#60A5FA",
    sceneLand: "#0D2C7A",
    sceneEarth: "#183D8F",
    sceneTree: "#2563EB",
    piePalette: ["#001993", "#1D4ED8", "#38BDF8", "#051438", "#60A5FA", "#3B547E"],
  },
};

export const ANC_THEME: PartyTheme = {
  abbrev: "ANC",
  slogan: "A BETTER LIFE FOR ALL",
  bannerBg: "linear-gradient(135deg, #005a2b 0%, #007a3d 65%, #111827 100%)",
  accent: "#006834",
  darkAccent: "#FACC15",
  badgeText: "#005a2b",
  emblemColors: ["#111827", "#007a3d", "#eab308"],
  editorial: {
    navy: "#071D12",
    royal: "#006834",
    sapphire: "#15803D",
    charcoal: "#04120B",
    heroMid: "#0A3A21",
    heroEnd: "#030F09",
    infraEnd: "#092B19",
    tabHeroEnd: "#0C3520",
    pagerBg: "#092416",
    ivory: "#F5F8F4",
    snow: "#FFFFFF",
    secondary: "#E3EFE6",
    sky: "#FACC15",
    mist: "#A7DFC0",
    muted: "#2F5C43",
    border: "#C3DEC9",
    water: "#34D399",
    power: "#FACC15",
    sceneLand: "#0D4728",
    sceneEarth: "#14532D",
    sceneTree: "#16A34A",
    piePalette: ["#006834", "#15803D", "#D97706", "#071D12", "#22C55E", "#374151"],
  },
};

export const MK_THEME: PartyTheme = {
  abbrev: "MK",
  slogan: "UMKHONTO WESIZWE",
  bannerBg: "linear-gradient(135deg, #14532d 0%, #15803d 65%, #111827 100%)",
  accent: "#15803D",
  darkAccent: "#FACC15",
  badgeText: "#14532D",
  emblemColors: ["#14532d", "#111827", "#facc15"],
  editorial: {
    navy: "#0A1E11",
    royal: "#157536",
    sapphire: "#16A34A",
    charcoal: "#06130A",
    heroMid: "#133C22",
    heroEnd: "#050F09",
    infraEnd: "#0E2D19",
    tabHeroEnd: "#123820",
    pagerBg: "#0D2717",
    ivory: "#F4F8F4",
    snow: "#FFFFFF",
    secondary: "#E2EFE5",
    sky: "#FDE047",
    mist: "#A8DFBA",
    muted: "#335B40",
    border: "#C2DDC9",
    water: "#4ADE80",
    power: "#FDE047",
    sceneLand: "#144926",
    sceneEarth: "#166534",
    sceneTree: "#22C55E",
    piePalette: ["#157536", "#16A34A", "#CA8A04", "#0A1E11", "#4ADE80", "#3F6212"],
  },
};

export const IFP_THEME: PartyTheme = {
  abbrev: "IFP",
  slogan: "UNITY IN DIVERSITY",
  bannerBg: "linear-gradient(135deg, #991b1b 0%, #b91c1c 65%, #14532d 100%)",
  accent: "#991B1B",
  darkAccent: "#FCD34D",
  badgeText: "#991B1B",
  emblemColors: ["#b91c1c", "#14532d", "#facc15"],
  editorial: {
    navy: "#26090B",
    royal: "#991B1B",
    sapphire: "#15803D",
    charcoal: "#190507",
    heroMid: "#4C1116",
    heroEnd: "#150405",
    infraEnd: "#360B0F",
    tabHeroEnd: "#410E12",
    pagerBg: "#310A0E",
    ivory: "#FBF6F5",
    snow: "#FFFFFF",
    secondary: "#F8E5E3",
    sky: "#FCD34D",
    mist: "#F3B6B8",
    muted: "#703639",
    border: "#E8C6C6",
    water: "#34D399",
    power: "#FCD34D",
    sceneLand: "#5C141A",
    sceneEarth: "#14532D",
    sceneTree: "#DC2626",
    piePalette: ["#991B1B", "#15803D", "#D97706", "#26090B", "#EF4444", "#6B7280"],
  },
};

export const PA_THEME: PartyTheme = {
  abbrev: "PA",
  slogan: "PUTTING COMMUNITIES FIRST",
  bannerBg: "linear-gradient(135deg, #065f46 0%, #047857 65%, #064e3b 100%)",
  accent: "#047857",
  darkAccent: "#6EE7B7",
  badgeText: "#047857",
  emblemColors: ["#064e3b", "#10b981", "#ffffff"],
  editorial: {
    navy: "#052119",
    royal: "#047857",
    sapphire: "#059669",
    charcoal: "#031510",
    heroMid: "#0A4232",
    heroEnd: "#02100C",
    infraEnd: "#073024",
    tabHeroEnd: "#093B2C",
    pagerBg: "#062A1F",
    ivory: "#F3FAF7",
    snow: "#FFFFFF",
    secondary: "#DFF2EA",
    sky: "#6EE7B7",
    mist: "#9CE6CB",
    muted: "#2D5F4E",
    border: "#BCE0D1",
    water: "#34D399",
    power: "#A7F3D0",
    sceneLand: "#0C503D",
    sceneEarth: "#065F46",
    sceneTree: "#10B981",
    piePalette: ["#047857", "#059669", "#10B981", "#052119", "#34D399", "#2D5F4E"],
  },
};

export const AL_JAMAAH_THEME: PartyTheme = {
  abbrev: "AL JAMA-AH",
  slogan: "JUSTICE & COMPASSION",
  bannerBg: "linear-gradient(135deg, #0f766e 0%, #115e59 100%)",
  accent: "#0F766E",
  darkAccent: "#5EEAD4",
  badgeText: "#0F766E",
  emblemColors: ["#0f766e", "#14b8a6", "#ffffff"],
  editorial: {
    navy: "#05211F",
    royal: "#0F766E",
    sapphire: "#0D9488",
    charcoal: "#031413",
    heroMid: "#0C4440",
    heroEnd: "#020F0E",
    infraEnd: "#07302D",
    tabHeroEnd: "#0A3A36",
    pagerBg: "#072B28",
    ivory: "#F3FAFA",
    snow: "#FFFFFF",
    secondary: "#DFF2F1",
    sky: "#5EEAD4",
    mist: "#9CE6DF",
    muted: "#2E5E5A",
    border: "#BBDEDC",
    water: "#2DD4BF",
    power: "#5EEAD4",
    sceneLand: "#11534E",
    sceneEarth: "#0F766E",
    sceneTree: "#14B8A6",
    piePalette: ["#0F766E", "#0D9488", "#14B8A6", "#05211F", "#2DD4BF", "#2E5E5A"],
  },
};

export const EFF_THEME: PartyTheme = {
  abbrev: "EFF",
  slogan: "ECONOMIC FREEDOM IN OUR LIFETIME",
  bannerBg: "linear-gradient(135deg, #991b1b 0%, #dc2626 100%)",
  accent: "#B91C1C",
  darkAccent: "#FCA5A5",
  badgeText: "#B91C1C",
  emblemColors: ["#b91c1c", "#111827", "#facc15"],
  editorial: {
    navy: "#29070B",
    royal: "#B91C1C",
    sapphire: "#DC2626",
    charcoal: "#1B0407",
    heroMid: "#570D14",
    heroEnd: "#140305",
    infraEnd: "#3B090E",
    tabHeroEnd: "#490B12",
    pagerBg: "#34080C",
    ivory: "#FDF6F6",
    snow: "#FFFFFF",
    secondary: "#FBE5E5",
    sky: "#FDE047",
    mist: "#F7B7BC",
    muted: "#763339",
    border: "#EDC4C7",
    water: "#FCA5A5",
    power: "#FDE047",
    sceneLand: "#681119",
    sceneEarth: "#991B1B",
    sceneTree: "#EF4444",
    piePalette: ["#B91C1C", "#DC2626", "#D97706", "#29070B", "#EF4444", "#4B5563"],
  },
};

export const ACTIONSA_THEME: PartyTheme = {
  abbrev: "ACTIONSA",
  slogan: "FIX SOUTH AFRICA",
  bannerBg: "linear-gradient(135deg, #047857 0%, #16a34a 100%)",
  accent: "#15803D",
  darkAccent: "#4ADE80",
  badgeText: "#15803D",
  emblemColors: ["#16a34a", "#065f46", "#ffffff"],
  editorial: {
    navy: "#042113",
    royal: "#15803D",
    sapphire: "#16A34A",
    charcoal: "#02140B",
    heroMid: "#0B4629",
    heroEnd: "#020F08",
    infraEnd: "#07311C",
    tabHeroEnd: "#093B22",
    pagerBg: "#062A18",
    ivory: "#F3FAF5",
    snow: "#FFFFFF",
    secondary: "#DFF3E6",
    sky: "#86EFAC",
    mist: "#A7E8BE",
    muted: "#2D5F3F",
    border: "#BEE2CA",
    water: "#34D399",
    power: "#86EFAC",
    sceneLand: "#0E5733",
    sceneEarth: "#15803D",
    sceneTree: "#22C55E",
    piePalette: ["#15803D", "#16A34A", "#22C55E", "#042113", "#4ADE80", "#2D5F3F"],
  },
};

export const FF_PLUS_THEME: PartyTheme = {
  abbrev: "FF PLUS",
  slogan: "BUILD A BETTER FUTURE",
  bannerBg: "linear-gradient(135deg, #c2410c 0%, #ea580c 70%, #15803d 100%)",
  accent: "#C2410C",
  darkAccent: "#FDBA74",
  badgeText: "#C2410C",
  emblemColors: ["#ea580c", "#16a34a", "#ffffff"],
  editorial: {
    navy: "#291105",
    royal: "#C2410C",
    sapphire: "#EA580C",
    charcoal: "#1B0B03",
    heroMid: "#53230A",
    heroEnd: "#140802",
    infraEnd: "#3B1807",
    tabHeroEnd: "#461D09",
    pagerBg: "#331506",
    ivory: "#FCF7F3",
    snow: "#FFFFFF",
    secondary: "#FAE8DC",
    sky: "#FDBA74",
    mist: "#F5C49E",
    muted: "#754125",
    border: "#ECD0BC",
    water: "#34D399",
    power: "#FDBA74",
    sceneLand: "#682C0D",
    sceneEarth: "#9A3412",
    sceneTree: "#16A34A",
    piePalette: ["#C2410C", "#EA580C", "#15803D", "#291105", "#FB923C", "#754125"],
  },
};

export const ACDP_THEME: PartyTheme = {
  abbrev: "ACDP",
  slogan: "INTEGRITY & SERVICE",
  bannerBg: "linear-gradient(135deg, #7f1d1d 0%, #1d4ed8 100%)",
  accent: "#991B1B",
  darkAccent: "#93C5FD",
  badgeText: "#7F1D1D",
  emblemColors: ["#991b1b", "#1d4ed8", "#ffffff"],
  editorial: {
    navy: "#1F0B1A",
    royal: "#881337",
    sapphire: "#1D4ED8",
    charcoal: "#130610",
    heroMid: "#421436",
    heroEnd: "#0E040C",
    infraEnd: "#2E0E26",
    tabHeroEnd: "#38112E",
    pagerBg: "#280C21",
    ivory: "#FAF5F8",
    snow: "#FFFFFF",
    secondary: "#F3E2EC",
    sky: "#93C5FD",
    mist: "#DFBED5",
    muted: "#653756",
    border: "#E1C4D6",
    water: "#60A5FA",
    power: "#FDA4AF",
    sceneLand: "#4F1740",
    sceneEarth: "#1E3A8A",
    sceneTree: "#BE123C",
    piePalette: ["#881337", "#1D4ED8", "#BE123C", "#1F0B1A", "#60A5FA", "#653756"],
  },
};

export const BOSA_THEME: PartyTheme = {
  abbrev: "BOSA",
  slogan: "BUILD ONE SOUTH AFRICA",
  bannerBg: "linear-gradient(135deg, #0369a1 0%, #0284c7 65%, #f59e0b 100%)",
  accent: "#0369A1",
  darkAccent: "#7DD3FC",
  badgeText: "#0369A1",
  emblemColors: ["#0284c7", "#f59e0b", "#ffffff"],
  editorial: {
    navy: "#061F36",
    royal: "#0369A1",
    sapphire: "#0284C7",
    charcoal: "#041322",
    heroMid: "#0B3B66",
    heroEnd: "#030E1A",
    infraEnd: "#082A4A",
    tabHeroEnd: "#0A3359",
    pagerBg: "#072541",
    ivory: "#F3F8FC",
    snow: "#FFFFFF",
    secondary: "#E0EEF8",
    sky: "#7DD3FC",
    mist: "#A4D5F4",
    muted: "#315879",
    border: "#BDD9ED",
    water: "#38BDF8",
    power: "#FBBF24",
    sceneLand: "#0C487D",
    sceneEarth: "#0369A1",
    sceneTree: "#0EA5E9",
    piePalette: ["#0369A1", "#0284C7", "#D97706", "#061F36", "#38BDF8", "#315879"],
  },
};

export const RISE_THEME: PartyTheme = {
  abbrev: "RISE MZANSI",
  slogan: "WE NEED NEW LEADERS",
  bannerBg: "linear-gradient(135deg, #047857 0%, #0d9488 60%, #eab308 100%)",
  accent: "#0F766E",
  darkAccent: "#5EEAD4",
  badgeText: "#0F766E",
  emblemColors: ["#0d9488", "#eab308", "#ffffff"],
  editorial: {
    navy: "#062121",
    royal: "#0F766E",
    sapphire: "#0D9488",
    charcoal: "#041414",
    heroMid: "#0C4242",
    heroEnd: "#030F0F",
    infraEnd: "#083030",
    tabHeroEnd: "#0A3A3A",
    pagerBg: "#072A2A",
    ivory: "#F4FAFA",
    snow: "#FFFFFF",
    secondary: "#E0F2F1",
    sky: "#FDE047",
    mist: "#9FE2DE",
    muted: "#2E5E5B",
    border: "#BDE0DD",
    water: "#2DD4BF",
    power: "#FDE047",
    sceneLand: "#105452",
    sceneEarth: "#0F766E",
    sceneTree: "#14B8A6",
    piePalette: ["#0F766E", "#0D9488", "#CA8A04", "#062121", "#2DD4BF", "#2E5E5B"],
  },
};

export const GOOD_THEME: PartyTheme = {
  abbrev: "GOOD",
  slogan: "HONEST GOVERNMENT",
  bannerBg: "linear-gradient(135deg, #ea580c 0%, #f97316 100%)",
  accent: "#C2410C",
  darkAccent: "#FDBA74",
  badgeText: "#C2410C",
  emblemColors: ["#f97316", "#111827", "#ffffff"],
  editorial: {
    navy: "#261105",
    royal: "#C2410C",
    sapphire: "#EA580C",
    charcoal: "#190B03",
    heroMid: "#4E230B",
    heroEnd: "#130802",
    infraEnd: "#381808",
    tabHeroEnd: "#421D09",
    pagerBg: "#301507",
    ivory: "#FCF7F3",
    snow: "#FFFFFF",
    secondary: "#FAE9DD",
    sky: "#FDBA74",
    mist: "#F5C6A4",
    muted: "#724328",
    border: "#ECD2BE",
    water: "#FB923C",
    power: "#FDBA74",
    sceneLand: "#612A0D",
    sceneEarth: "#9A3412",
    sceneTree: "#F97316",
    piePalette: ["#C2410C", "#EA580C", "#F97316", "#261105", "#FB923C", "#724328"],
  },
};

export const UDM_THEME: PartyTheme = {
  abbrev: "UDM",
  slogan: "PROSPERITY FOR ALL",
  bannerBg: "linear-gradient(135deg, #b45309 0%, #15803d 100%)",
  accent: "#B45309",
  darkAccent: "#FDE047",
  badgeText: "#B45309",
  emblemColors: ["#d97706", "#15803d", "#111827"],
  editorial: {
    navy: "#1F1806",
    royal: "#92400E",
    sapphire: "#15803D",
    charcoal: "#140F04",
    heroMid: "#3E300C",
    heroEnd: "#0E0A02",
    infraEnd: "#2C2208",
    tabHeroEnd: "#35290A",
    pagerBg: "#261D07",
    ivory: "#FBF9F2",
    snow: "#FFFFFF",
    secondary: "#F5EED8",
    sky: "#FDE047",
    mist: "#E9D99B",
    muted: "#665222",
    border: "#E5D8B0",
    water: "#34D399",
    power: "#FDE047",
    sceneLand: "#4C3B0E",
    sceneEarth: "#15803D",
    sceneTree: "#D97706",
    piePalette: ["#92400E", "#15803D", "#D97706", "#1F1806", "#22C55E", "#665222"],
  },
};

export const ATM_THEME: PartyTheme = {
  abbrev: "ATM",
  slogan: "PUTTING SOUTH AFRICANS FIRST",
  bannerBg: "linear-gradient(135deg, #065f46 0%, #0891b2 100%)",
  accent: "#0E7490",
  darkAccent: "#67E8F9",
  badgeText: "#0E7490",
  emblemColors: ["#0891b2", "#065f46", "#facc15"],
  editorial: {
    navy: "#062028",
    royal: "#0E7490",
    sapphire: "#0891B2",
    charcoal: "#041419",
    heroMid: "#0B3F4F",
    heroEnd: "#030E12",
    infraEnd: "#082D39",
    tabHeroEnd: "#0A3745",
    pagerBg: "#072832",
    ivory: "#F3FAFC",
    snow: "#FFFFFF",
    secondary: "#DFF1F6",
    sky: "#67E8F9",
    mist: "#9EDEEB",
    muted: "#2E5B68",
    border: "#BBDCE5",
    water: "#22D3EE",
    power: "#FACC15",
    sceneLand: "#0E4F63",
    sceneEarth: "#065F46",
    sceneTree: "#06B6D4",
    piePalette: ["#0E7490", "#0891B2", "#047857", "#062028", "#22D3EE", "#2E5B68"],
  },
};

export const PAC_THEME: PartyTheme = {
  abbrev: "PAC",
  slogan: "SERVE THE PEOPLE",
  bannerBg: "linear-gradient(135deg, #166534 0%, #ca8a04 100%)",
  accent: "#166534",
  darkAccent: "#FDE047",
  badgeText: "#166534",
  emblemColors: ["#166534", "#eab308", "#111827"],
  editorial: {
    navy: "#0B200F",
    royal: "#166534",
    sapphire: "#15803D",
    charcoal: "#071409",
    heroMid: "#153E1D",
    heroEnd: "#050E07",
    infraEnd: "#0F2D15",
    tabHeroEnd: "#123719",
    pagerBg: "#0D2712",
    ivory: "#F6F9F4",
    snow: "#FFFFFF",
    secondary: "#E5EFE2",
    sky: "#FDE047",
    mist: "#B1DEAE",
    muted: "#385E3B",
    border: "#C7DEC4",
    water: "#4ADE80",
    power: "#FDE047",
    sceneLand: "#194C23",
    sceneEarth: "#166534",
    sceneTree: "#CA8A04",
    piePalette: ["#166534", "#15803D", "#CA8A04", "#0B200F", "#4ADE80", "#385E3B"],
  },
};

export const COPE_THEME: PartyTheme = {
  abbrev: "COPE",
  slogan: "DEFEND DEMOCRACY",
  bannerBg: "linear-gradient(135deg, #b45309 0%, #0f172a 100%)",
  accent: "#B45309",
  darkAccent: "#FDE047",
  badgeText: "#B45309",
  emblemColors: ["#d97706", "#1e293b", "#ffffff"],
  editorial: {
    navy: "#161B26",
    royal: "#B45309",
    sapphire: "#D97706",
    charcoal: "#0E1119",
    heroMid: "#2D3445",
    heroEnd: "#0A0C12",
    infraEnd: "#1E2534",
    tabHeroEnd: "#252C3D",
    pagerBg: "#1B212E",
    ivory: "#FAF8F3",
    snow: "#FFFFFF",
    secondary: "#F3EDE0",
    sky: "#FDE047",
    mist: "#D0D7E5",
    muted: "#545B6E",
    border: "#DFD7C4",
    water: "#93C5FD",
    power: "#FDE047",
    sceneLand: "#333B50",
    sceneEarth: "#92400E",
    sceneTree: "#D97706",
    piePalette: ["#B45309", "#D97706", "#334155", "#161B26", "#FBBF24", "#64748B"],
  },
};

export const DEFAULT_THEME: PartyTheme = {
  abbrev: "IND",
  slogan: "SERVING OUR COMMUNITY",
  bannerBg: "linear-gradient(135deg, #0d2b56 0%, #164b96 100%)",
  accent: "#0D2B56",
  darkAccent: "#93C5FD",
  badgeText: "#0D2B56",
  emblemColors: ["#0d2b56", "#2563eb", "#ffffff"],
  editorial: {
    navy: "#0B1E38",
    royal: "#164B96",
    sapphire: "#2563EB",
    charcoal: "#071324",
    heroMid: "#133666",
    heroEnd: "#050E1B",
    infraEnd: "#0E294D",
    tabHeroEnd: "#11315B",
    pagerBg: "#0C2342",
    ivory: "#F4F7FC",
    snow: "#FFFFFF",
    secondary: "#E3ECF9",
    sky: "#93C5FD",
    mist: "#AFCBEE",
    muted: "#3B5478",
    border: "#C7D6EA",
    water: "#38BDF8",
    power: "#93C5FD",
    sceneLand: "#14427D",
    sceneEarth: "#1E4D8C",
    sceneTree: "#3B82F6",
    piePalette: ["#164B96", "#2563EB", "#38BDF8", "#0B1E38", "#60A5FA", "#3B5478"],
  },
};

const OTHER_PARTY_PALETTES: PartyEditorialPalette[] = [
  {
    navy: "#07212E",
    royal: "#0369A1",
    sapphire: "#0284C7",
    charcoal: "#04141C",
    heroMid: "#0E3E56",
    heroEnd: "#030E14",
    infraEnd: "#092D3F",
    tabHeroEnd: "#0C374D",
    pagerBg: "#082737",
    ivory: "#F4F8FA",
    snow: "#FFFFFF",
    secondary: "#E2EFF5",
    sky: "#7DD3FC",
    mist: "#A6D4EA",
    muted: "#33596E",
    border: "#C1DAE6",
    water: "#38BDF8",
    power: "#7DD3FC",
    sceneLand: "#104A67",
    sceneEarth: "#0369A1",
    sceneTree: "#0EA5E9",
    piePalette: ["#0369A1", "#0284C7", "#38BDF8", "#07212E", "#7DD3FC", "#33596E"],
  },
  {
    navy: "#1F132C",
    royal: "#6D28D9",
    sapphire: "#7C3AED",
    charcoal: "#130B1B",
    heroMid: "#3B2256",
    heroEnd: "#0E0814",
    infraEnd: "#2A183E",
    tabHeroEnd: "#331E4B",
    pagerBg: "#241536",
    ivory: "#F8F5FC",
    snow: "#FFFFFF",
    secondary: "#EDE6F8",
    sky: "#DDD6FE",
    mist: "#CEBFEA",
    muted: "#563E75",
    border: "#D8C8EC",
    water: "#A78BFA",
    power: "#DDD6FE",
    sceneLand: "#472969",
    sceneEarth: "#5B21B6",
    sceneTree: "#8B5CF6",
    piePalette: ["#6D28D9", "#7C3AED", "#A78BFA", "#1F132C", "#C4B5FD", "#563E75"],
  },
  {
    navy: "#0A2218",
    royal: "#0F766E",
    sapphire: "#0D9488",
    charcoal: "#06150E",
    heroMid: "#13422F",
    heroEnd: "#040E0A",
    infraEnd: "#0D3022",
    tabHeroEnd: "#103A29",
    pagerBg: "#0B291D",
    ivory: "#F4FAF7",
    snow: "#FFFFFF",
    secondary: "#E2F2EB",
    sky: "#6EE7B7",
    mist: "#A6E2CA",
    muted: "#315E4B",
    border: "#C0E0D3",
    water: "#34D399",
    power: "#6EE7B7",
    sceneLand: "#165039",
    sceneEarth: "#0F766E",
    sceneTree: "#10B981",
    piePalette: ["#0F766E", "#0D9488", "#10B981", "#0A2218", "#34D399", "#315E4B"],
  },
];

function makePartyAbbrev(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned.length <= 12) return cleaned;
  const words = cleaned
    .split(/[\s-]+/)
    .filter((w) => w.length > 0 && !["OF", "THE", "AND", "FOR"].includes(w));
  if (words.length >= 2) {
    return words
      .map((w) => w[0])
      .join("")
      .slice(0, 8);
  }
  return cleaned.slice(0, 12);
}

function hashParty(party: string): number {
  let h = 0;
  for (let i = 0; i < party.length; i++) {
    h = (h * 31 + party.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getPartyTheme(party: string | null): PartyTheme {
  const normalized = (party ?? "").trim().toLowerCase();
  if (normalized === "democratic alliance" || normalized === "da") return DA_THEME;
  if (normalized === "african national congress" || normalized === "anc") return ANC_THEME;
  if (
    normalized === "mk" ||
    normalized === "m.k." ||
    normalized.includes("umkhonto wesizwe") ||
    normalized.includes("umkhonto we sizwe")
  ) {
    return MK_THEME;
  }
  if (normalized === "inkatha freedom party" || normalized === "ifp") return IFP_THEME;
  if (normalized === "patriotic alliance" || normalized === "pa") return PA_THEME;
  if (normalized === "al jama-ah" || normalized.includes("al jama")) return AL_JAMAAH_THEME;
  if (normalized === "economic freedom fighters" || normalized === "eff") return EFF_THEME;
  if (normalized === "actionsa" || normalized === "action sa") return ACTIONSA_THEME;
  if (
    normalized === "freedom front plus" ||
    normalized === "vf plus" ||
    normalized === "ff plus" ||
    normalized === "ff+" ||
    normalized.includes("vryheidsfront")
  ) {
    return FF_PLUS_THEME;
  }
  if (normalized === "african christian democratic party" || normalized === "acdp") {
    return ACDP_THEME;
  }
  if (normalized === "build one south africa" || normalized === "bosa") return BOSA_THEME;
  if (normalized === "rise mzansi" || normalized === "rise") return RISE_THEME;
  if (normalized === "good") return GOOD_THEME;
  if (normalized === "united democratic movement" || normalized === "udm") return UDM_THEME;
  if (normalized === "african transformation movement" || normalized === "atm") return ATM_THEME;
  if (normalized.startsWith("pan africanist congress") || normalized === "pac") return PAC_THEME;
  if (normalized === "congress of the people" || normalized === "cope") return COPE_THEME;
  if (normalized.includes("independent")) {
    return { ...DEFAULT_THEME, abbrev: "INDEPENDENT", slogan: "INDEPENDENT WARD LEADERSHIP" };
  }
  if (!party) {
    return { ...DEFAULT_THEME, abbrev: "WARD" };
  }
  const editorial = OTHER_PARTY_PALETTES[hashParty(normalized) % OTHER_PARTY_PALETTES.length]!;
  return {
    ...DEFAULT_THEME,
    abbrev: makePartyAbbrev(party),
    bannerBg: `linear-gradient(135deg, ${editorial.navy} 0%, ${editorial.royal} 100%)`,
    accent: editorial.royal,
    darkAccent: editorial.sky,
    badgeText: editorial.royal,
    emblemColors: [editorial.navy, editorial.royal, editorial.sky],
    editorial,
  };
}

export function getCouncillorInitials(name: string | null, wardNumber: string): string {
  if (!name) return `W${wardNumber}`;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return `W${wardNumber}`;
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function PartyEmblem({ theme, compact = false }: { theme: PartyTheme; compact?: boolean }) {
  const [c1, c2, c3] = theme.emblemColors ?? ["#0d2b56", "#2563eb", "#ffffff"];
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-md bg-white/10 border border-white/25 shrink-0 ${
        compact ? "px-1.5 py-0.5" : "px-2 py-1"
      }`}
    >
      <span
        className={`${compact ? "size-3" : "size-4"} rounded-full border border-white/70 shrink-0`}
        style={{
          background: `linear-gradient(135deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`,
        }}
      />
      <span
        className={`${compact ? "text-[10px]" : "text-[11px]"} font-black tracking-wider text-white whitespace-nowrap`}
      >
        {theme.abbrev}
      </span>
    </div>
  );
}
