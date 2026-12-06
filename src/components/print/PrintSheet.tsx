import React, { useMemo } from "react";
import { PrintPageData, PrintSettings } from "../../types/print";
import { Project } from "../../types/project";
import { interpolatePlaceholders } from "../../utils/printEngine";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { cssFontFamily, pageSizeMm, sheetPaddingMm } from "./printPageGeometry";

interface PrintSheetProps {
  page: PrintPageData;
  pageIndex: number;
  settings: PrintSettings;
  project: Project | null;
  dateText: string;
}

export const PrintSheet: React.FC<PrintSheetProps> = ({ page, pageIndex, settings, project, dateText }) => {
  const size = pageSizeMm(settings);
  const pad = sheetPaddingMm(settings, pageIndex);
  const html = useMemo(() => sanitizeHtml(page.contentHtml), [page.contentHtml]);

  const vars = {
    title: project?.title || "Roman",
    author: project?.author || "",
    chapter: page.chapterTitle || "",
    scene: page.sceneTitle || "",
    page: page.pageNumber,
    totalPages: page.totalPages,
    date: dateText,
  };
  // Leerseiten (z. B. vor einem Kapitel auf der rechten Seite) bleiben ganz leer.
  const isBlank = page.contentHtml === "";
  const showHeader = !isBlank && settings.includeHeader && !(page.isChapterStart && settings.suppressHeaderOnChapterStart);

  return (
    <div
      className={`print-virtual-sheet ${settings.pageSize.toLowerCase()} rounded shadow-lg border border-slate-300 dark:border-slate-700 bg-white relative flex flex-col shrink-0`}
      style={{
        width: `${size.width}mm`,
        height: `${size.height}mm`,
        fontFamily: cssFontFamily(settings.fontFamily),
        padding: `${pad.top}mm ${pad.right}mm ${pad.bottom}mm ${pad.left}mm`,
      }}
    >
      {settings.watermarkText && !isBlank && (
        <div className="print-watermark-overlay" style={{ opacity: settings.watermarkOpacity }}>
          {settings.watermarkText}
        </div>
      )}

      {showHeader && (
        <div className="flex justify-between items-center text-[10px] text-slate-400 border-b border-slate-200 pb-1 mb-4">
          <span className="truncate max-w-[40%]">{page.chapterTitle}</span>
          {settings.headerCenter && <span className="truncate max-w-[30%]">{interpolatePlaceholders(settings.headerCenter, vars)}</span>}
          <span className="truncate max-w-[40%]">{interpolatePlaceholders(settings.headerRight, vars)}</span>
        </div>
      )}

      {/* Kein "font-serif" mehr: die Klasse überschrieb die gewählte Schrift im Fließtext. */}
      <div
        className="flex-1 text-slate-900 overflow-hidden"
        style={{ fontSize: `${settings.fontSizePt}pt`, lineHeight: settings.lineHeight }}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {settings.includeFooter && !isBlank && (
        <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
          {interpolatePlaceholders(settings.footerCenter, vars)}
        </div>
      )}
    </div>
  );
};

/** Unsichtbarer Platzhalter links neben Seite 1, damit sie wie im Buch rechts steht. */
export const BlankSheet: React.FC<{ settings: PrintSettings }> = ({ settings }) => {
  const size = pageSizeMm(settings);
  return <div aria-hidden="true" className="shrink-0" style={{ width: `${size.width}mm`, height: `${size.height}mm` }} />;
};
