import type { ThemeId } from "../types/database";

export const THEME_STORAGE_KEY = "lockin_theme";
export const DEFAULT_THEME_ID: ThemeId = "obsidian-violet";

export interface ThemeDefinition {
  id: ThemeId;
  mode: "dark" | "light";
  themeColor: string;
  logoSecondary: string;
  swatches: {
    bg: string;
    surface: string;
    raised: string;
    primary: string;
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "obsidian-violet",
    mode: "dark",
    themeColor: "#121216",
    logoSecondary: "#f3f3f5",
    swatches: {
      bg: "#121216",
      surface: "#18181f",
      raised: "#1f1f28",
      primary: "#8b87ff",
    },
  },
  {
    id: "warm-alabaster",
    mode: "light",
    themeColor: "#f5f4f1",
    logoSecondary: "#18181b",
    swatches: {
      bg: "#f5f4f1",
      surface: "#fcfbf9",
      raised: "#ffffff",
      primary: "#635bff",
    },
  },
  {
    id: "frost-porcelain",
    mode: "light",
    themeColor: "#f1f4f9",
    logoSecondary: "#0f172a",
    swatches: {
      bg: "#f1f4f9",
      surface: "#fafcff",
      raised: "#ffffff",
      primary: "#2563eb",
    },
  },
  {
    id: "midnight-carbon",
    mode: "dark",
    themeColor: "#0a0a0c",
    logoSecondary: "#f4f4f6",
    swatches: {
      bg: "#0a0a0c",
      surface: "#111115",
      raised: "#19191f",
      primary: "#38bdf8",
    },
  },
  {
    id: "solar-cobalt",
    mode: "dark",
    themeColor: "#0b111c",
    logoSecondary: "#f0f5ff",
    swatches: {
      bg: "#0b111c",
      surface: "#111a2b",
      raised: "#182338",
      primary: "#5b8def",
    },
  },
  {
    id: "twilight-indigo",
    mode: "dark",
    themeColor: "#0f121d",
    logoSecondary: "#f1f4fc",
    swatches: {
      bg: "#0f121d",
      surface: "#161a29",
      raised: "#1e2438",
      primary: "#f4718f",
    },
  },
];

const THEME_BY_ID = new Map<ThemeId, ThemeDefinition>(THEMES.map((item) => [item.id, item]));

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_BY_ID.has(value as ThemeId);
}

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEME_BY_ID.get(id) ?? THEMES[0];
}

export function buildThemeFaviconDataUri(def: ThemeDefinition): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">` +
    `<rect width="512" height="512" rx="112" fill="${def.swatches.bg}"/>` +
    `<path d="M124 202V150C124 135.6 135.6 124 150 124H202" stroke="${def.logoSecondary}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M310 124H362C376.4 124 388 135.6 388 150V202" stroke="${def.logoSecondary}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M388 310V362C388 376.4 376.4 388 362 388H310" stroke="${def.logoSecondary}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M202 388H150C135.6 388 124 376.4 124 362V310" stroke="${def.logoSecondary}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="256" cy="256" r="56" fill="${def.swatches.primary}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
