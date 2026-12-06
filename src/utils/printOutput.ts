import { Project } from "../types/project";
import { PrintPageData, PrintSettings } from "../types/print";
import { cssFontFamily, pageSizeMm, sheetPaddingMm } from "./printLayout";
import { escapeHtml, interpolatePlaceholders } from "./printHtml";

const ROOT_ID = "miranovel-active-print-root";
const STYLE_ID = "miranovel-print-dynamic-page-style";
const META = "font-size: 9pt; color: #64748b;";

/** Platzhalter einsetzen: Vorlage UND Werte werden maskiert, damit kein HTML eingeschleust wird. */
const fill = (template: string, vars: Record<string, string | number>) => interpolatePlaceholders(escapeHtml(template ?? ""), vars);

function renderPage(page: PrintPageData, index: number, isLast: boolean, settings: PrintSettings, project: Project | null): string {
  const size = pageSizeMm(settings);
  const pad = sheetPaddingMm(settings, index);
  const isBlank = page.contentHtml === "";
  const vars = {
    title: escapeHtml(project?.title || "Roman"),
    author: escapeHtml(project?.author || ""),
    chapter: escapeHtml(page.chapterTitle || ""),
    scene: escapeHtml(page.sceneTitle || ""),
    page: page.pageNumber,
    totalPages: page.totalPages,
    date: escapeHtml(new Date().toLocaleDateString()),
  };
  const showHeader = !isBlank && settings.includeHeader && !(page.isChapterStart && settings.suppressHeaderOnChapterStart);
  const showFooter = !isBlank && settings.includeFooter;

  const header = showHeader
    ? `<div style="display:flex;justify-content:space-between;gap:8px;${META}border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:16px;">
         <span>${escapeHtml(page.chapterTitle || "")}</span>
         ${settings.headerCenter ? `<span>${fill(settings.headerCenter, vars)}</span>` : ""}
         <span>${fill(settings.headerRight, vars)}</span>
       </div>`
    : "";
  const footer = showFooter
    ? `<div style="position:absolute;bottom:${settings.marginsMm.bottom / 2}mm;left:0;right:0;text-align:center;${META}">${fill(settings.footerCenter, vars)}</div>`
    : "";
  const watermark = settings.watermarkText && !isBlank
    ? `<div class="print-watermark-overlay" style="opacity:${Number(settings.watermarkOpacity) || 0.1};">${escapeHtml(settings.watermarkText)}</div>`
    : "";

  // Seitenhöhe fest, Ränder nur als Innenabstand (vorher doppelt: @page-Rand + Innenabstand).
  return `<section class="miranovel-print-page" style="font-family:${escapeHtml(cssFontFamily(settings.fontFamily))};width:${size.width}mm;height:${size.height}mm;overflow:hidden;padding:${pad.top}mm ${pad.right}mm ${pad.bottom}mm ${pad.left}mm;box-sizing:border-box;position:relative;${isLast ? "" : "break-after:page;page-break-after:always;"}">
    ${watermark}${header}
    <div style="font-size:${settings.fontSizePt}pt;line-height:${settings.lineHeight};">${page.contentHtml}</div>
    ${footer}
  </section>`;
}

export function executePrint(pages: PrintPageData[], settings: PrintSettings, project: Project | null): void {
  document.getElementById(ROOT_ID)?.remove();
  const size = pageSizeMm(settings);

  let pageStyle = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!pageStyle) {
    pageStyle = document.createElement("style");
    pageStyle.id = STYLE_ID;
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = `@page { size: ${size.width}mm ${size.height}mm; margin: 0; }`;

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.innerHTML = pages.map((p, i) => renderPage(p, i, i === pages.length - 1, settings, project)).join("");
  document.body.appendChild(root);

  const cleanup = () => {
    root.remove();
    pageStyle?.remove();
  };
  // Vor print() registrieren: Manche Browser lösen afterprint aus, bevor print() zurückkehrt.
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

/**
 * "PDF-Export" öffnet denselben Druckdialog; dort wählt man "Als PDF speichern".
 * Der Dokumenttitel wird zum Dateinamen-Vorschlag.
 */
export function executePdfExport(pages: PrintPageData[], settings: PrintSettings, project: Project | null): void {
  const originalTitle = document.title;
  document.title = `${project?.title || "Manuskript"}_Druckausgabe`;
  window.addEventListener("afterprint", () => (document.title = originalTitle), { once: true });
  executePrint(pages, settings, project);
}
