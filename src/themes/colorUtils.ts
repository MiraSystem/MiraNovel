import { ThemeColorPalette, ThemeMode, ComputedThemeColors } from "./types";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("")}`;
}

export function blendColors(c1: string, c2: string, weight: number): string {
  const rgb1 = hexToRgb(c1);
  const rgb2 = hexToRgb(c2);
  const factor = Math.max(0, Math.min(1, weight));
  return rgbToHex({
    r: rgb1.r + (rgb2.r - rgb1.r) * factor,
    g: rgb1.g + (rgb2.g - rgb1.g) * factor,
    b: rgb1.b + (rgb2.b - rgb1.b) * factor,
  });
}

export function adjustLightness(color: string, amount: number): string {
  return amount >= 0 ? blendColors(color, "#FFFFFF", amount) : blendColors(color, "#000000", -amount);
}

export function computeThemeColors(palette: ThemeColorPalette, mode: ThemeMode): ComputedThemeColors {
  const isDark = mode === "dark";
  return {
    colorScheme: mode,
    surface: palette.surface,
    panel: palette.panel,
    paper: palette.paper,
    input: palette.input,
    accent: palette.accent,
    selection: palette.selection,
    elevated: palette.hover,
    hover: isDark ? adjustLightness(palette.hover, 0.07) : adjustLightness(palette.hover, -0.05),
    hoverStrong: isDark ? adjustLightness(palette.hover, 0.14) : adjustLightness(palette.hover, -0.11),
    border: palette.border,
    borderStrong: isDark ? adjustLightness(palette.border, 0.12) : adjustLightness(palette.border, -0.09),
    divider: palette.border,
    text100: palette.textPrimary,
    text200: blendColors(palette.textPrimary, palette.textSecondary, 0.28),
    text300: blendColors(palette.textPrimary, palette.textSecondary, 0.6),
    text400: palette.textSecondary,
    text500: blendColors(palette.textSecondary, palette.panel, 0.4),
    text600: blendColors(palette.textSecondary, palette.panel, 0.62),
    scrollbar: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.15)",
    scrollbarHover: isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)",
    cork: isDark ? adjustLightness(palette.panel, 0.06) : adjustLightness(palette.panel, -0.1),
    corkDot1: isDark ? adjustLightness(palette.panel, 0.12) : adjustLightness(palette.panel, -0.16),
    corkDot2: isDark ? adjustLightness(palette.panel, 0.09) : adjustLightness(palette.panel, -0.13),
    corkInk: isDark ? blendColors(palette.textSecondary, palette.panel, 0.35) : blendColors(palette.textSecondary, palette.panel, 0.25),
  };
}
