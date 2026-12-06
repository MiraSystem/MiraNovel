import { ThemeFamilyDefinition } from "./types";

export const nebelTheme: ThemeFamilyDefinition = {
  id: "nebel",
  name: "Nebel",
  labelKey: "theme.family.nebel",
  light: {
    surface: "#F6F8F9",
    panel: "#ECEFF2",
    paper: "#FCFDFD",
    textPrimary: "#1D2329",
    textSecondary: "#5A6572",
    accent: "#5E7188",
    selection: "#DFE5EC",
    hover: "#E4E8EE",
    border: "#D3D9E0",
    input: "#FCFDFD",
  },
  dark: {
    surface: "#1E2227",
    panel: "#282D34",
    paper: "#1E2227",
    textPrimary: "#EDEFF2",
    textSecondary: "#A7B0BA",
    accent: "#8EA3BC",
    selection: "#343E4B",
    hover: "#2D343E",
    border: "#414B57",
    input: "#282D34",
  },
};
