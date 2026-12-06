import { ThemeFamilyDefinition } from "./types";

export const neutralTheme: ThemeFamilyDefinition = {
  id: "neutral",
  name: "Neutral",
  labelKey: "theme.family.neutral",
  light: {
    surface: "#F7F8FA",
    panel: "#EDEFF2",
    paper: "#FDFDFD",
    textPrimary: "#1E2024",
    textSecondary: "#5E6470",
    accent: "#5C6C82",
    selection: "#E2E8F0",
    hover: "#E6E9EE",
    border: "#DCE0E6",
    input: "#FDFDFD",
  },
  dark: {
    surface: "#1A1B1E",
    panel: "#232529",
    paper: "#1A1B1E",
    textPrimary: "#E8E9EC",
    textSecondary: "#A3A7AF",
    accent: "#8CA2BE",
    selection: "#2F3742",
    hover: "#2A2D33",
    border: "#373A42",
    input: "#232529",
  },
};
