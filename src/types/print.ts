import type { SectionType } from "./compile";

export type PrintScope = "current_scene" | "current_chapter" | "manuscript" | "custom";

export type PrintPreset = "normseite" | "proof" | "paperback" | "compact" | "custom";

export type SceneBreakStyle = "blank" | "asterisks" | "ornament" | "numbered";

export type ChapterBreakStyle = "always" | "recto" | "continuous";

export type PrintPageSize =
  | "A4"
  | "A5"
  | "B5"
  | "Letter"
  | "Legal"
  | "Trade_6x9"
  | "Pocket_5x8"
  | "Custom";

export interface PrintMarginsMm {
  top: number;
  bottom: number;
  left: number;
  right: number;
  gutter?: number;
}

export interface PrintSettings {
  scope: PrintScope;
  preset: PrintPreset;
  pageSize: PrintPageSize;
  customPageSizeMm?: { width: number; height: number };
  fontFamily: string;
  fontSizePt: number;
  lineHeight: number;
  marginsMm: PrintMarginsMm;
  sceneBreak: SceneBreakStyle;
  chapterBreak: ChapterBreakStyle;
  includeHeader: boolean;
  includeFooter: boolean;
  headerLeft: string;
  headerCenter: string;
  headerRight: string;
  footerLeft?: string;
  footerCenter: string;
  footerRight?: string;
  pageNumberStartOffset?: number;
  suppressHeaderOnChapterStart: boolean;
  suppressFooterOnChapterStart?: boolean;
  duplexMode: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  includeMetadata: boolean;
  lineNumbers: boolean;
  blackAndWhiteOnly: boolean;
}

/**
 * Gemeinsames Dokument- und Seitendatenmodell für Druckstudio und Kompilierung.
 */
export interface PrintPageData {
  pageNumber: number;
  totalPages: number;
  chapterTitle?: string;
  sceneTitle?: string;
  sectionType?: SectionType;
  isChapterStart?: boolean;
  isFrontMatter?: boolean;
  isBackMatter?: boolean;
  isRightPage: boolean;
  contentHtml: string;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  scope: "manuscript",
  preset: "normseite",
  pageSize: "A4",
  fontFamily: "Courier Prime, Courier New, monospace",
  fontSizePt: 12,
  lineHeight: 1.5,
  marginsMm: { top: 30, bottom: 30, left: 30, right: 30 },
  sceneBreak: "blank",
  chapterBreak: "always",
  includeHeader: true,
  includeFooter: true,
  headerLeft: "",
  headerCenter: "",
  headerRight: "{{author}} / {{title}} / S. {{page}}",
  footerLeft: "",
  footerCenter: "{{page}}",
  footerRight: "",
  pageNumberStartOffset: 1,
  suppressHeaderOnChapterStart: true,
  suppressFooterOnChapterStart: false,
  duplexMode: false,
  watermarkText: "",
  watermarkOpacity: 0.15,
  includeMetadata: false,
  lineNumbers: false,
  blackAndWhiteOnly: false,
};

/**
 * Validiert Druckeinstellungen und stellt sichere Mindest- und Grenzwerte sicher.
 */
export function validatePrintSettings(settings: Partial<PrintSettings>): PrintSettings {
  const merged: PrintSettings = { ...DEFAULT_PRINT_SETTINGS, ...settings };

  // Mindestschriftgröße 6pt, Maximal 36pt
  merged.fontSizePt = Math.max(6, Math.min(36, merged.fontSizePt || 12));

  // Zeilenabstand zwischen 1.0 und 3.0
  merged.lineHeight = Math.max(1.0, Math.min(3.0, merged.lineHeight || 1.5));

  // Mindestränder 5mm, Maximal 80mm
  merged.marginsMm = {
    top: Math.max(5, Math.min(80, merged.marginsMm?.top ?? 25)),
    bottom: Math.max(5, Math.min(80, merged.marginsMm?.bottom ?? 25)),
    left: Math.max(5, Math.min(80, merged.marginsMm?.left ?? 25)),
    right: Math.max(5, Math.min(80, merged.marginsMm?.right ?? 25)),
    gutter: Math.max(0, Math.min(40, merged.marginsMm?.gutter ?? 0)),
  };

  return merged;
}
