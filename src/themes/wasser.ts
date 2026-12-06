import { ThemeFamilyDefinition } from "./types";

export const wasserTheme: ThemeFamilyDefinition = {
  id: "wasser",
  name: "Wasser",
  labelKey: "theme.family.wasser",
  light: {
    surface: "#F6FAF9",
    panel: "#EBF3F2",
    paper: "#FCFEFD",
    textPrimary: "#1B2828",
    textSecondary: "#4E6665",
    accent: "#2A7A7D",
    selection: "#D8EBE9",
    hover: "#E1EEEC",
    border: "#CCDEDC",
    input: "#FCFEFD",
  },
  dark: {
    surface: "#122023",
    panel: "#1A2E32",
    paper: "#122023",
    textPrimary: "#ECF7F6",
    textSecondary: "#A7C2C0",
    accent: "#5CAEB0",
    selection: "#234346",
    hover: "#1F383B",
    border: "#2F5054",
    input: "#1A2E32",
  },
};
