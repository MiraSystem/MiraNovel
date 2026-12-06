import { ThemeFamilyDefinition } from "./types";

export const luftTheme: ThemeFamilyDefinition = {
  id: "luft",
  name: "Luft",
  labelKey: "theme.family.luft",
  light: {
    surface: "#F6F9FC",
    panel: "#EBF1F7",
    paper: "#FBFCFE",
    textPrimary: "#1B242C",
    textSecondary: "#526372",
    accent: "#3F7596",
    selection: "#D9E8F3",
    hover: "#E3ECF4",
    border: "#D0DDE8",
    input: "#FBFCFE",
  },
  dark: {
    surface: "#141E26",
    panel: "#1C2934",
    paper: "#141E26",
    textPrimary: "#ECF4FA",
    textSecondary: "#A5B9C8",
    accent: "#6CA6C8",
    selection: "#273D4F",
    hover: "#223342",
    border: "#32495C",
    input: "#1C2934",
  },
};
