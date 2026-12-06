/**
 * Ansichtsmodi und Modul-Konfiguration für MiraNovel.
 *
 * Verwaltet Arbeitsansichten (Editor, Verbund, Pinnwand, Gliederung etc.)
 * inklusive konfigurierbarer Metadaten und unterstützter Features.
 */

export type StandardViewMode =
  | "editor"
  | "composite"
  | "corkboard"
  | "outliner"
  | "codex"
  | "atlas"
  | "timeline"
  | "dashboard"
  | "intelligence";

/**
 * Unterstützt Standard-Ansichten und bleibt für zukünftige Plugins
 * und benutzerdefinierte Ansichtsmodule flexibel erweiterbar.
 */
export type ViewMode = StandardViewMode | (string & {});

export type ViewModeFeature =
  | "split_screen"
  | "typewriter"
  | "focus_mode"
  | "ai_assistant"
  | "filtering"
  | "reordering";

export interface ViewModeConfig {
  id: ViewMode;
  labelKey: string;
  defaultLabel: string;
  iconName: string;
  order: number;
  supportedFeatures: ViewModeFeature[];
}

export const DEFAULT_VIEW_MODES: ViewModeConfig[] = [
  {
    id: "editor",
    labelKey: "views.editor",
    defaultLabel: "Editor",
    iconName: "FileText",
    order: 10,
    supportedFeatures: ["split_screen", "typewriter", "focus_mode", "ai_assistant"],
  },
  {
    id: "composite",
    labelKey: "views.composite",
    defaultLabel: "Verbund",
    iconName: "BookOpen",
    order: 20,
    supportedFeatures: ["typewriter", "focus_mode"],
  },
  {
    id: "corkboard",
    labelKey: "views.corkboard",
    defaultLabel: "Pinnwand",
    iconName: "LayoutGrid",
    order: 30,
    supportedFeatures: ["filtering", "reordering"],
  },
  {
    id: "outliner",
    labelKey: "views.outliner",
    defaultLabel: "Gliederung",
    iconName: "List",
    order: 40,
    supportedFeatures: ["filtering", "reordering"],
  },
  {
    id: "codex",
    labelKey: "views.codex",
    defaultLabel: "Codex",
    iconName: "Bookmark",
    order: 50,
    supportedFeatures: ["filtering"],
  },
  {
    id: "atlas",
    labelKey: "views.atlas",
    defaultLabel: "Atlas",
    iconName: "Network",
    order: 55,
    supportedFeatures: ["filtering"],
  },
  {
    id: "timeline",
    labelKey: "views.timeline",
    defaultLabel: "Zeitachse",
    iconName: "Calendar",
    order: 60,
    supportedFeatures: ["filtering"],
  },
  {
    id: "intelligence",
    labelKey: "views.sceneIntelligence",
    defaultLabel: "Intelligenz",
    iconName: "BrainCircuit",
    order: 70,
    supportedFeatures: ["ai_assistant"],
  },
];
