export type ThemeMode = "light" | "dark";

export interface ThemeColorPalette {
  surface: string;
  panel: string;
  paper: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  selection: string;
  hover: string;
  border: string;
  input: string;
}

export interface ComputedThemeColors {
  colorScheme: ThemeMode;
  surface: string;
  panel: string;
  paper: string;
  input: string;
  accent: string;
  selection: string;
  elevated: string;
  hover: string;
  hoverStrong: string;
  border: string;
  borderStrong: string;
  divider: string;
  text100: string;
  text200: string;
  text300: string;
  text400: string;
  text500: string;
  text600: string;
  scrollbar: string;
  scrollbarHover: string;
  cork: string;
  corkDot1: string;
  corkDot2: string;
  corkInk: string;
}

export interface ThemeFamilyDefinition {
  id: string;
  name: string;
  labelKey: string;
  light: ThemeColorPalette;
  dark: ThemeColorPalette;
}

export interface ClassicThemeDefinition {
  id: string;
  name: string;
  desc: string;
  mode: ThemeMode;
  bg: string;
  border: string;
  palette: ThemeColorPalette;
}

export type ThemeId =
  | "dark"
  | "obsidian"
  | "sepia"
  | "light"
  | "nord"
  | "neutral-light"
  | "neutral-dark"
  | "luft-light"
  | "luft-dark"
  | "wasser-light"
  | "wasser-dark"
  | "feuer-light"
  | "feuer-dark"
  | "erde-light"
  | "erde-dark"
  | "nebel-light"
  | "nebel-dark"
  | "schatten-light"
  | "schatten-dark";
