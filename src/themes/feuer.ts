import { ThemeFamilyDefinition } from "./types";

export const feuerTheme: ThemeFamilyDefinition = {
  id: "feuer",
  name: "Feuer",
  labelKey: "theme.family.feuer",
  light: {
    surface: "#FAF6F3",
    panel: "#F0E8E2",
    paper: "#FDFBF9",
    textPrimary: "#29211C",
    textSecondary: "#6E5B50",
    accent: "#B85B32",
    selection: "#F3DFD3",
    hover: "#EAE0D8",
    border: "#DFD2C7",
    input: "#FDFBF9",
  },
  dark: {
    surface: "#221A17",
    panel: "#2D221F",
    paper: "#221A17",
    textPrimary: "#F8ECE5",
    textSecondary: "#C7ACA1",
    accent: "#E28B61",
    selection: "#48322B",
    hover: "#392A25",
    border: "#543F37",
    input: "#2D221F",
  },
};
