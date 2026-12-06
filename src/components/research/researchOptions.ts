import { ResearchSourceType } from "../../types/entityProfiles";

export type ResearchStatus = "draft" | "to_check" | "verified";
export type ResearchTab = "source" | "notes";

export const STATUS_OPTIONS: { value: ResearchStatus; i18nKey: string; fallback: string }[] = [
  { value: "draft", i18nKey: "entities.researchStatus.draft", fallback: "Entwurf" },
  { value: "to_check", i18nKey: "entities.researchStatus.to_check", fallback: "Zu prüfen" },
  { value: "verified", i18nKey: "entities.researchStatus.verified", fallback: "Verifiziert" },
];

export const STATUS_COLORS: Record<ResearchStatus, string> = {
  verified: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  to_check: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  draft: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
};

/** Unbekannte Werte (z. B. aus alten Projekten) fallen auf "draft" zurück. */
export function toResearchStatus(value: unknown): ResearchStatus {
  return value === "verified" || value === "to_check" ? value : "draft";
}

export const SOURCE_TYPE_OPTIONS: { value: ResearchSourceType; i18nKey: string; fallback: string }[] = [
  { value: "web", i18nKey: "entities.sourceTypes.web", fallback: "Webseite / Internet" },
  { value: "book", i18nKey: "entities.sourceTypes.book", fallback: "Fachbuch / Monographie" },
  { value: "paper", i18nKey: "entities.sourceTypes.paper", fallback: "Wissenschaftlicher Aufsatz / Paper" },
  { value: "interview", i18nKey: "entities.sourceTypes.interview", fallback: "Interview / Expertenbefragung" },
  { value: "archive", i18nKey: "entities.sourceTypes.archive", fallback: "Historisches Archiv / Akte" },
  { value: "note", i18nKey: "entities.sourceTypes.note", fallback: "Eigene Feldnotiz / Beobachtung" },
  { value: "other", i18nKey: "entities.sourceTypes.other", fallback: "Sonstige Quelle" },
];

export const FIELD_LABEL_CLASS =
  "text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1";

export const FIELD_INPUT_CLASS =
  "w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200";
