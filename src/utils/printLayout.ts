import { PrintSettings } from "../types/print";

export const PAGE_DIMENSIONS_MM: Record<string, { width: number; height: number }> = {
  A4: { width: 210, height: 297 },
  A5: { width: 148, height: 210 },
  B5: { width: 176, height: 250 },
  Letter: { width: 215.9, height: 279.4 },
  Legal: { width: 215.9, height: 355.6 },
  Trade_6x9: { width: 152.4, height: 228.6 },
  Pocket_5x8: { width: 127, height: 203.2 },
};

const PT_TO_MM = 0.3528;

export function pageSizeMm(settings: PrintSettings): { width: number; height: number } {
  if (settings.pageSize === "Custom") {
    return { width: settings.customPageSizeMm?.width ?? 148, height: settings.customPageSizeMm?.height ?? 210 };
  }
  return PAGE_DIMENSIONS_MM[settings.pageSize] ?? PAGE_DIMENSIONS_MM.A4;
}

/** Seite 1, 3, 5 … ist im Buch die rechte Seite (recto). Index 0 = Seite 1. */
export const isRectoIndex = (index: number): boolean => index % 2 === 0;

/**
 * Ränder einer Seite. Bei Duplex gilt "links" als Innenrand und wird auf linken Seiten gespiegelt.
 * Der Bundsteg kommt immer auf die Bindungsseite.
 */
export function sheetPaddingMm(settings: PrintSettings, pageIndex: number) {
  const m = settings.marginsMm;
  const gutter = m.gutter ?? 0;
  const recto = isRectoIndex(pageIndex);
  const mirror = !recto && settings.duplexMode;
  const left = mirror ? m.right : m.left;
  const right = mirror ? m.left : m.right;
  return { top: m.top, bottom: m.bottom, left: recto ? left + gutter : left, right: recto ? right : right + gutter };
}

export const isFontStack = (font: string): boolean => font.includes(",");

/** Schrift sicher für CSS. Schriftlisten bleiben, Einzelnamen bekommen Anführungszeichen + Fallback. */
export function cssFontFamily(font: string): string {
  const clean = (font ?? "").replace(/["<>;]/g, "").trim();
  if (!clean) return "Georgia, serif";
  if (isFontStack(clean)) return clean;
  return `"${clean}", Georgia, "Times New Roman", serif`;
}

export interface PageMetrics {
  linesPerPage: number;
  charsPerLine: number;
  lineMm: number;
}

/**
 * Schätzt Zeilen pro Seite und Zeichen pro Zeile aus Format, Rändern, Schrift und Zeilenabstand.
 * Vorher gab es nur eine feste Wörter-Tabelle pro Format, Ränder wurden ignoriert.
 */
export function computePageMetrics(settings: PrintSettings): PageMetrics {
  const size = pageSizeMm(settings);
  const m = settings.marginsMm;
  const fontMm = (settings.fontSizePt || 11) * PT_TO_MM;
  const lineMm = fontMm * (settings.lineHeight || 1.4);
  const mono = /mono|courier/i.test(settings.fontFamily || "");
  const charMm = fontMm * (mono ? 0.6 : 0.5);
  const reserved = (settings.includeHeader ? 9 : 0) + (settings.includeFooter ? 8 : 0);
  const textHeight = size.height - m.top - m.bottom - reserved;
  const textWidth = size.width - m.left - m.right - (m.gutter ?? 0) - (settings.lineNumbers ? 10 : 0);
  return {
    // 8 % Reserve, weil Umbrüche nur geschätzt sind und sonst Text abgeschnitten wird.
    linesPerPage: Math.max(5, Math.floor((textHeight / lineMm) * 0.92)),
    charsPerLine: Math.max(20, Math.floor(textWidth / charMm)),
    lineMm,
  };
}
