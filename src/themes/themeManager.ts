import { ThemeId, ThemeMode, ThemeFamilyDefinition, ClassicThemeDefinition, ComputedThemeColors } from "./types";
import { computeThemeColors } from "./colorUtils";
import { neutralTheme } from "./neutral";
import { luftTheme } from "./luft";
import { wasserTheme } from "./wasser";
import { feuerTheme } from "./feuer";
import { erdeTheme } from "./erde";
import { nebelTheme } from "./nebel";
import { schattenTheme } from "./schatten";
import { darkTheme } from "./dark";
import { obsidianTheme } from "./obsidian";
import { sepiaTheme } from "./sepia";
import { lightTheme } from "./light";
import { nordTheme } from "./nord";

export const THEME_FAMILIES: ThemeFamilyDefinition[] = [
  neutralTheme, luftTheme, wasserTheme, feuerTheme, erdeTheme, nebelTheme, schattenTheme,
];

export const CLASSIC_THEMES: ClassicThemeDefinition[] = [
  darkTheme, obsidianTheme, sepiaTheme, lightTheme, nordTheme,
];

const FAMILY_IDS = THEME_FAMILIES.map((f) => f.id);
const ALL_THEME_CLASSES = [
  ...CLASSIC_THEMES.map((c) => `theme-${c.id}`),
  ...FAMILY_IDS.flatMap((id) => [`theme-${id}-light`, `theme-${id}-dark`]),
];

export function getFamilyId(themeId: string): string | null {
  const dashIdx = themeId.lastIndexOf("-");
  if (dashIdx <= 0) return null;
  const prefix = themeId.slice(0, dashIdx);
  return FAMILY_IDS.includes(prefix) ? prefix : null;
}

export function isFamilyTheme(themeId: string): boolean {
  return getFamilyId(themeId) !== null;
}

export function getThemeMode(themeId: string): ThemeMode {
  if (isFamilyTheme(themeId)) {
    return themeId.endsWith("-dark") ? "dark" : "light";
  }
  const classic = CLASSIC_THEMES.find((c) => c.id === themeId);
  return classic ? classic.mode : "dark";
}

export function isDarkTheme(themeId: string): boolean {
  return getThemeMode(themeId) === "dark";
}

export function toggleThemeMode(themeId: string): ThemeId {
  const family = getFamilyId(themeId);
  if (family) {
    const nextMode: ThemeMode = themeId.endsWith("-dark") ? "light" : "dark";
    return `${family}-${nextMode}` as ThemeId;
  }
  if (themeId === "dark" || themeId === "obsidian" || themeId === "nord") {
    return "light";
  }
  return "dark";
}

export function getStoredTheme(): string {
  try {
    return localStorage.getItem("mira_novel_theme") || "dark";
  } catch {
    return "dark";
  }
}

export function setStoredTheme(themeId: string): void {
  try {
    localStorage.setItem("mira_novel_theme", themeId);
  } catch {
    // ignore
  }
}

function resolvePalette(themeId: string) {
  const familyId = getFamilyId(themeId);
  if (familyId) {
    const family = THEME_FAMILIES.find((f) => f.id === familyId);
    if (family) {
      const mode = getThemeMode(themeId);
      return { palette: family[mode], mode };
    }
  }
  const classic = CLASSIC_THEMES.find((c) => c.id === themeId) || darkTheme;
  return { palette: classic.palette, mode: classic.mode };
}

function generateThemeCss(computed: ComputedThemeColors, mode: ThemeMode): string {
  const isDark = mode === "dark";
  const common = `
    color-scheme: ${computed.colorScheme};
    --mn-surface: ${computed.surface}; --mn-panel: ${computed.panel}; --mn-paper: ${computed.paper};
    --mn-input: ${computed.input}; --mn-accent: ${computed.accent}; --mn-selection: ${computed.selection};
    --mn-elevated: ${computed.elevated}; --mn-hover: ${computed.hover}; --mn-hover-strong: ${computed.hoverStrong};
    --mn-border: ${computed.border}; --mn-border-strong: ${computed.borderStrong};
    --mn-text-primary: ${computed.text100}; --mn-text-secondary: ${computed.text200}; --mn-text-muted: ${computed.text400};
    --mn-scrollbar: ${computed.scrollbar}; --mn-scrollbar-hover: ${computed.scrollbarHover};
    --color-indigo-600: ${computed.accent}; --color-indigo-500: ${computed.accent}; --color-indigo-400: ${computed.accent};
    --color-primary: ${computed.accent}; --color-border: ${computed.border}; --color-muted: ${computed.hover};
    --color-muted-foreground: ${computed.text400};
  `;

  if (isDark) {
    return `
      :root, :root.dark, body.dark {
        ${common}
        --color-background: ${computed.surface}; --color-foreground: ${computed.text100};
        --color-card: ${computed.panel}; --color-card-foreground: ${computed.text100};
        --color-primary-foreground: ${computed.surface};
        --color-slate-950: ${computed.surface}; --color-slate-900: ${computed.surface};
        --color-slate-850: ${computed.elevated}; --color-slate-800: ${computed.panel};
        --color-slate-700: ${computed.borderStrong}; --color-slate-600: ${computed.text600};
        --color-slate-500: ${computed.text500}; --color-slate-400: ${computed.text400};
        --color-slate-300: ${computed.text300}; --color-slate-200: ${computed.text200};
        --color-slate-100: ${computed.text100}; --color-slate-50: ${computed.panel};
        --color-neutral-950: ${computed.surface}; --color-neutral-900: ${computed.surface};
        --color-neutral-800: ${computed.panel}; --color-neutral-700: ${computed.borderStrong};
        --color-neutral-400: ${computed.text400}; --color-neutral-200: ${computed.text200};
        --color-neutral-100: ${computed.text100};
      }
      .dark .dark\\:bg-slate-900 { background-color: var(--mn-surface) !important; }
      .dark .dark\\:bg-slate-800 { background-color: var(--mn-panel) !important; }
      .dark .dark\\:border-slate-800 { border-color: var(--mn-border) !important; }
      .dark .dark\\:border-slate-700 { border-color: var(--mn-border-strong) !important; }
      .dark .dark\\:text-slate-100, .dark .dark\\:text-slate-200 { color: var(--mn-text-primary) !important; }
      .dark .dark\\:text-slate-300, .dark .dark\\:text-slate-400 { color: var(--mn-text-secondary) !important; }
      .dark .dark\\:text-indigo-400, .dark .text-indigo-600, .dark .text-indigo-500 { color: var(--mn-accent) !important; }
      .dark .dark\\:bg-indigo-600, .dark .bg-indigo-600 { background-color: var(--mn-accent) !important; }
    `;
  }

  return `
    :root, body {
      ${common}
      --color-white: ${computed.paper}; --color-background: ${computed.surface};
      --color-foreground: ${computed.text100}; --color-card: ${computed.paper};
      --color-card-foreground: ${computed.text100}; --color-primary-foreground: #ffffff;
      --color-slate-50: ${computed.surface}; --color-slate-100: ${computed.panel};
      --color-slate-200: ${computed.border}; --color-slate-300: ${computed.borderStrong};
      --color-slate-400: ${computed.text500}; --color-slate-500: ${computed.text400};
      --color-slate-600: ${computed.text300}; --color-slate-700: ${computed.text200};
      --color-slate-800: ${computed.text100}; --color-slate-900: ${computed.text100};
      --color-slate-950: ${computed.text100};
      --color-neutral-50: ${computed.surface}; --color-neutral-100: ${computed.panel};
      --color-neutral-200: ${computed.border}; --color-neutral-800: ${computed.text100};
      --color-neutral-900: ${computed.text100};
    }
    :root:not(.dark) .bg-white { background-color: var(--mn-paper) !important; }
    :root:not(.dark) .bg-slate-50 { background-color: var(--mn-surface) !important; }
    :root:not(.dark) .bg-slate-100 { background-color: var(--mn-panel) !important; }
    :root:not(.dark) .border-slate-200 { border-color: var(--mn-border) !important; }
    :root:not(.dark) .border-slate-300 { border-color: var(--mn-border-strong) !important; }
    :root:not(.dark) .text-slate-900, :root:not(.dark) .text-slate-800 { color: var(--mn-text-primary) !important; }
    :root:not(.dark) .text-slate-700, :root:not(.dark) .text-slate-600 { color: var(--mn-text-secondary) !important; }
    :root:not(.dark) .text-slate-500, :root:not(.dark) .text-slate-400 { color: var(--mn-text-muted) !important; }
    :root:not(.dark) .text-indigo-600, :root:not(.dark) .text-indigo-500 { color: var(--mn-accent) !important; }
    :root:not(.dark) .bg-indigo-600 { background-color: var(--mn-accent) !important; }
  `;
}

export function applyTheme(themeId: string): void {
  if (typeof document === "undefined") return;
  const docEl = document.documentElement;
  const body = document.body;

  // 1. Remove all old theme classes
  ALL_THEME_CLASSES.forEach((cls) => {
    docEl.classList.remove(cls);
    body.classList.remove(cls);
  });
  docEl.classList.remove("mn-themed");
  body.classList.remove("mn-themed");

  // 2. Add current theme class
  docEl.classList.add(`theme-${themeId}`, "mn-themed");
  body.classList.add(`theme-${themeId}`, "mn-themed");

  // 3. Toggle .dark class for Tailwind and color-scheme
  const mode = getThemeMode(themeId);
  if (mode === "dark") {
    docEl.classList.add("dark");
    body.classList.add("dark");
  } else {
    docEl.classList.remove("dark");
    body.classList.remove("dark");
  }

  // 4. Inject computed CSS variables
  const { palette } = resolvePalette(themeId);
  const computed = computeThemeColors(palette, mode);

  let styleTag = document.getElementById("mn-theme-styles") as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = "mn-theme-styles";
    document.head.appendChild(styleTag);
  }

  styleTag.textContent = generateThemeCss(computed, mode);
  setStoredTheme(themeId);
}
