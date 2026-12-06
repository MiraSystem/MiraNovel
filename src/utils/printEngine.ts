/**
 * Druck-Engine. Die Funktionen liegen in eigenen Dateien; diese Datei sammelt sie,
 * damit bestehende Importe aus "utils/printEngine" weiter funktionieren.
 */
export { PAGE_DIMENSIONS_MM, computePageMetrics, pageSizeMm, sheetPaddingMm, cssFontFamily, isFontStack, isRectoIndex } from "./printLayout";
export { escapeHtml, interpolatePlaceholders, getSceneBreakHtml, htmlToPrintParagraphs } from "./printHtml";
export { getPrintPresetSettings } from "./printPresets";
export { collectPrintNodes, mergePrintDocs } from "./printNodes";
export { generatePrintPages } from "./printPagination";
export { executePrint, executePdfExport } from "./printOutput";
export type { PageMetrics } from "./printLayout";
export type { PrintParagraph } from "./printHtml";

/** @deprecated Ersetzt durch computePageMetrics. Bleibt für alte Aufrufer: grobe Wörter pro Seite. */
import { PrintSettings } from "../types/print";
import { computePageMetrics } from "./printLayout";
export function estimatePageWordCapacity(settings: PrintSettings): number {
  const m = computePageMetrics(settings);
  return Math.max(80, Math.round((m.linesPerPage * m.charsPerLine) / 6.5));
}
