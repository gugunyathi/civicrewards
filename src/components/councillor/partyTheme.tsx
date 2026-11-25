export const MUNICIPALITY_BADGES: Record<string, string> = {
  coj: "JOBURG",
  coct: "CAPE TOWN",
  ethekwini: "ETHEKWINI",
  tshwane: "TSHWANE",
  ekurhuleni: "EKURHULENI",
  "nelson-mandela-bay": "NMBM",
  "buffalo-city": "BUFFALO CITY",
  mangaung: "MANGAUNG",
  msunduzi: "MSUNDUZI",
};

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

export const DEFAULT_THEME: PartyTheme = {
  abbrev: "IND",
  slogan: "SERVING OUR COMMUNITY",
  bannerBg: "linear-gradient(135deg, #0d2b56 0%, #164b96 100%)",
  accent: "#0d2b56",
  darkAccent: "#93c5fd",
  badgeText: "#0d2b56",
  emblemColors: ["#0d2b56", "#2563eb", "#ffffff"],
};

export function getPartyTheme(party: string | null): PartyTheme {
  const normalized = (party ?? "").trim().toLowerCase();
  if (normalized === "democratic alliance" || normalized === "da") return DA_THEME;
  if (normalized === "african national congress" || normalized === "anc") return ANC_THEME;
  if (normalized === "inkatha freedom party" || normalized === "ifp") return IFP_THEME;
  if (normalized === "patriotic alliance" || normalized === "pa") return PA_THEME;
  if (normalized === "al jama-ah") return AL_JAMAAH_THEME;
  if (normalized === "economic freedom fighters" || normalized === "eff") return EFF_THEME;
  if (normalized === "independent") {
    return { ...DEFAULT_THEME, abbrev: "INDEPENDENT", slogan: "INDEPENDENT WARD LEADERSHIP" };
  }
  return party
    ? { ...DEFAULT_THEME, abbrev: party.trim().toUpperCase().slice(0, 12) }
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
