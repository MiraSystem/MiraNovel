import { ThemeFamilyDefinition } from "./types";

export const erdeTheme: ThemeFamilyDefinition = {
  id: "erde",
  name: "Erde",
  labelKey: "theme.family.erde",
  light: {
    surface: "#F8F7F2",
    panel: "#EDECE4",
    paper: "#FCFBF7",
    textPrimary: "#262820",
    textSecondary: "#636756",
    accent: "#647048",
    selection: "#E3E9D5",
    hover: "#E8E6DC",
    border: "#D8D6C7",
    input: "#FCFBF7",
  },
  dark: {
    surface: "#1E2219",
    panel: "#282D22",
    paper: "#1E2219",
    textPrimary: "#EEF2E6",
    textSecondary: "#B8C0AA",
    accent: "#A2B37E",
    selection: "#38442E",
    hover: "#31382A",
    border: "#444E3B",
    input: "#282D22",
  },
};
