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

export function getMunicipalityBadge(municipalitySlugOrId: string, municipalityName?: string | null): string {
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

export interface PartyTheme {
  abbrev: string;
  slogan: string;
  bannerBg: string;
  accent: string;
  darkAccent: string;
  badgeText: string;
  logoImg?: string;
  emblemColors?: [string, string, string];
}

export const DA_THEME: PartyTheme = {
  abbrev: "DA",
  slogan: "ONE NATION. ONE FUTURE.",
  bannerBg: "#001993",
  accent: "#001993",
  darkAccent: "#60a5fa",
  badgeText: "#001993",
  logoImg: "/assets/aistudio/image_1e4c908b.png",
};

export const ANC_THEME: PartyTheme = {
  abbrev: "ANC",
  slogan: "A BETTER LIFE FOR ALL",
  bannerBg: "linear-gradient(135deg, #005a2b 0%, #007a3d 65%, #111827 100%)",
  accent: "#005a2b",
  darkAccent: "#34d399",
  badgeText: "#005a2b",
  emblemColors: ["#111827", "#007a3d", "#eab308"],
};

export const MK_THEME: PartyTheme = {
  abbrev: "MK",
  slogan: "UMKHONTO WESIZWE",
  bannerBg: "linear-gradient(135deg, #14532d 0%, #15803d 65%, #111827 100%)",
  accent: "#15803d",
  darkAccent: "#4ade80",
  badgeText: "#14532d",
  emblemColors: ["#14532d", "#111827", "#facc15"],
};

export const IFP_THEME: PartyTheme = {
  abbrev: "IFP",
  slogan: "UNITY IN DIVERSITY",
  bannerBg: "linear-gradient(135deg, #991b1b 0%, #b91c1c 65%, #14532d 100%)",
  accent: "#991b1b",
  darkAccent: "#f87171",
  badgeText: "#991b1b",
  emblemColors: ["#b91c1c", "#14532d", "#facc15"],
};

export const PA_THEME: PartyTheme = {
  abbrev: "PA",
  slogan: "PUTTING COMMUNITIES FIRST",
  bannerBg: "linear-gradient(135deg, #065f46 0%, #047857 65%, #064e3b 100%)",
  accent: "#047857",
  darkAccent: "#34d399",
  badgeText: "#047857",
  emblemColors: ["#064e3b", "#10b981", "#ffffff"],
};

export const AL_JAMAAH_THEME: PartyTheme = {
  abbrev: "AL JAMA-AH",
  slogan: "JUSTICE & COMPASSION",
  bannerBg: "linear-gradient(135deg, #0f766e 0%, #115e59 100%)",
  accent: "#0f766e",
  darkAccent: "#2dd4bf",
  badgeText: "#0f766e",
  emblemColors: ["#0f766e", "#14b8a6", "#ffffff"],
};

export const EFF_THEME: PartyTheme = {
  abbrev: "EFF",
  slogan: "ECONOMIC FREEDOM IN OUR LIFETIME",
  bannerBg: "linear-gradient(135deg, #991b1b 0%, #dc2626 100%)",
  accent: "#b91c1c",
  darkAccent: "#f87171",
  badgeText: "#b91c1c",
  emblemColors: ["#b91c1c", "#111827", "#facc15"],
};

export const ACTIONSA_THEME: PartyTheme = {
  abbrev: "ACTIONSA",
  slogan: "FIX SOUTH AFRICA",
  bannerBg: "linear-gradient(135deg, #047857 0%, #16a34a 100%)",
  accent: "#15803d",
  darkAccent: "#4ade80",
  badgeText: "#15803d",
  emblemColors: ["#16a34a", "#065f46", "#ffffff"],
};

export const FF_PLUS_THEME: PartyTheme = {
  abbrev: "FF PLUS",
  slogan: "BUILD A BETTER FUTURE",
  bannerBg: "linear-gradient(135deg, #c2410c 0%, #ea580c 70%, #15803d 100%)",
  accent: "#c2410c",
  darkAccent: "#fb923c",
  badgeText: "#c2410c",
  emblemColors: ["#ea580c", "#16a34a", "#ffffff"],
};

export const ACDP_THEME: PartyTheme = {
  abbrev: "ACDP",
  slogan: "INTEGRITY & SERVICE",
  bannerBg: "linear-gradient(135deg, #7f1d1d 0%, #1d4ed8 100%)",
  accent: "#991b1b",
  darkAccent: "#fca5a5",
  badgeText: "#7f1d1d",
  emblemColors: ["#991b1b", "#1d4ed8", "#ffffff"],
};

export const BOSA_THEME: PartyTheme = {
  abbrev: "BOSA",
  slogan: "BUILD ONE SOUTH AFRICA",
  bannerBg: "linear-gradient(135deg, #0369a1 0%, #0284c7 65%, #f59e0b 100%)",
  accent: "#0369a1",
  darkAccent: "#38bdf8",
  badgeText: "#0369a1",
  emblemColors: ["#0284c7", "#f59e0b", "#ffffff"],
};

export const RISE_THEME: PartyTheme = {
  abbrev: "RISE MZANSI",
  slogan: "WE NEED NEW LEADERS",
  bannerBg: "linear-gradient(135deg, #047857 0%, #0d9488 60%, #eab308 100%)",
  accent: "#0f766e",
  darkAccent: "#2dd4bf",
  badgeText: "#0f766e",
  emblemColors: ["#0d9488", "#eab308", "#ffffff"],
};

export const GOOD_THEME: PartyTheme = {
  abbrev: "GOOD",
  slogan: "HONEST GOVERNMENT",
  bannerBg: "linear-gradient(135deg, #ea580c 0%, #f97316 100%)",
  accent: "#c2410c",
  darkAccent: "#fb923c",
  badgeText: "#c2410c",
  emblemColors: ["#f97316", "#111827", "#ffffff"],
};

export const UDM_THEME: PartyTheme = {
  abbrev: "UDM",
  slogan: "PROSPERITY FOR ALL",
  bannerBg: "linear-gradient(135deg, #b45309 0%, #15803d 100%)",
  accent: "#b45309",
  darkAccent: "#fbbf24",
  badgeText: "#b45309",
  emblemColors: ["#d97706", "#15803d", "#111827"],
};

export const ATM_THEME: PartyTheme = {
  abbrev: "ATM",
  slogan: "PUTTING SOUTH AFRICANS FIRST",
  bannerBg: "linear-gradient(135deg, #065f46 0%, #0891b2 100%)",
  accent: "#0e7490",
  darkAccent: "#22d3ee",
  badgeText: "#0e7490",
  emblemColors: ["#0891b2", "#065f46", "#facc15"],
};

export const PAC_THEME: PartyTheme = {
  abbrev: "PAC",
  slogan: "SERVE THE PEOPLE",
  bannerBg: "linear-gradient(135deg, #166534 0%, #ca8a04 100%)",
  accent: "#166534",
  darkAccent: "#4ade80",
  badgeText: "#166534",
  emblemColors: ["#166534", "#eab308", "#111827"],
};

export const COPE_THEME: PartyTheme = {
  abbrev: "COPE",
  slogan: "DEFEND DEMOCRACY",
  bannerBg: "linear-gradient(135deg, #b45309 0%, #0f172a 100%)",
  accent: "#b45309",
  darkAccent: "#fbbf24",
  badgeText: "#b45309",
  emblemColors: ["#d97706", "#1e293b", "#ffffff"],
};

export const DEFAULT_THEME: PartyTheme = {
  abbrev: "IND",
  slogan: "SERVING OUR COMMUNITY",
  bannerBg: "linear-gradient(135deg, #0d2b56 0%, #164b96 100%)",
  accent: "#0d2b56",
  darkAccent: "#93c5fd",
  badgeText: "#0d2b56",
  emblemColors: ["#0d2b56", "#2563eb", "#ffffff"],
};

function makePartyAbbrev(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned.length <= 12) return cleaned;
  const words = cleaned.split(/[\s-]+/).filter((w) => w.length > 0 && !["OF", "THE", "AND", "FOR"].includes(w));
  if (words.length >= 2) {
    return words
      .map((w) => w[0])
      .join("")
      .slice(0, 8);
  }
  return cleaned.slice(0, 12);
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
  if (normalized === "al jama-ah") return AL_JAMAAH_THEME;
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
  return party
    ? { ...DEFAULT_THEME, abbrev: makePartyAbbrev(party) }
    : { ...DEFAULT_THEME, abbrev: "WARD" };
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
