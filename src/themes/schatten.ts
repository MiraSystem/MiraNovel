import { ThemeFamilyDefinition } from "./types";

export const schattenTheme: ThemeFamilyDefinition = {
  id: "schatten",
  name: "Schatten",
  labelKey: "theme.family.schatten",
  light: {
    surface: "#F8F6FA",
    panel: "#EFEBF3",
    paper: "#FCFBFD",
    textPrimary: "#251F2C",
    textSecondary: "#63586C",
    accent: "#6C588C",
    selection: "#E6DCF0",
    hover: "#EBE3F2",
    border: "#DCD2E6",
    input: "#FCFBFD",
  },
  dark: {
    surface: "#18141F",
    panel: "#221C2B",
    paper: "#18141F",
    textPrimary: "#F2EDF7",
    textSecondary: "#B3A5C2",
    accent: "#A587CF",
    selection: "#342844",
    hover: "#2A2235",
    border: "#443456",
    input: "#221C2B",
  },
};
