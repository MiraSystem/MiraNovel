import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Download, Printer } from "lucide-react";
import { BinderNode, DocumentMeta, Project } from "../../types/project";
import { PrintPreset, PrintSettings } from "../../types/print";
import { collectPrintNodes, executePdfExport, executePrint, generatePrintPages, getPrintPresetSettings } from "../../utils/printEngine";
import { PrintSettingsPanel } from "./PrintSettingsPanel";
import { PrintPreviewContainer } from "./PrintPreviewContainer";

export interface PrintViewState {
  settings: PrintSettings;
  zoom: number;
  isDoublePage: boolean;
}

interface PrintStudioProps {
  project: Project | null;
  nodes: BinderNode[];
  docs: Record<string, string>;
  metas?: Record<string, DocumentMeta>;
  activeNodeId: string | null;
  view: PrintViewState;
  onChangeView: (patch: Partial<PrintViewState>) => void;
  onClose: () => void;
}

/** Wird nur gerendert, wenn das Druckstudio offen ist. Vorher wurden die Druckseiten auch bei
 *  geschlossenem Modal bei jeder Textänderung neu berechnet. */
export const PrintStudio: React.FC<PrintStudioProps> = ({ project, nodes, docs, metas, activeNodeId, view, onChangeView, onClose }) => {
  const { t } = useTranslation();
  const { settings, zoom, isDoublePage } = view;
  const [pageIndex, setPageIndex] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  // Vorschau rechnet mit leichter Verzögerung, damit Schieberegler flüssig bleiben.
  const deferredSettings = useDeferredValue(settings);
  const isUpdating = deferredSettings !== settings;

  const printableNodes = useMemo(() => collectPrintNodes(nodes, deferredSettings.scope, activeNodeId), [nodes, deferredSettings.scope, activeNodeId]);
  const pages = useMemo(
    () => generatePrintPages({ project, nodes: printableNodes, docs, metas, settings: deferredSettings }),
    [project, printableNodes, docs, metas, deferredSettings],
  );

  // Nur Änderungen, die den Umbruch verschieben, springen zurück auf Seite 1.
  const layoutKey = JSON.stringify([
    settings.scope, settings.preset, settings.pageSize, settings.customPageSizeMm, settings.fontSizePt,
    settings.lineHeight, settings.chapterBreak, settings.sceneBreak, settings.fontFamily, settings.marginsMm,
    settings.includeMetadata,
  ]);
  useEffect(() => setPageIndex(0), [layoutKey]);

  const setSettings = (next: PrintSettings) => onChangeView({ settings: next });
  const applyPreset = (preset: PrintPreset) => setSettings({ ...settings, ...getPrintPresetSettings(preset), preset });

  const runOutput = (fn: typeof executePrint) => {
    setActionError(null);
    try {
      // Mit den aktuellen (nicht verzögerten) Einstellungen drucken.
      fn(generatePrintPages({ project, nodes: collectPrintNodes(nodes, settings.scope, activeNodeId), docs, metas, settings }), settings, project);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  };

  const disabled = pages.length === 0 || isUpdating;
  const pagesLabel = pages.length === 1 ? t("print.pageSingular", "Druckseite") : t("print.pagePlural", "Druckseiten");
  const nodesLabel = printableNodes.length === 1 ? t("print.sectionSingular", "Textabschnitt") : t("print.sectionPlural", "Textabschnitte");

  return (
    <>
      <div className="flex-1 flex overflow-hidden">
        <PrintSettingsPanel settings={settings} onChangeSettings={setSettings} onApplyPreset={applyPreset} nodesCount={printableNodes.length} />
        <PrintPreviewContainer
          pages={pages}
          settings={deferredSettings}
          project={project}
          zoom={zoom}
          onChangeZoom={(z) => onChangeView({ zoom: z })}
          currentPageIndex={pageIndex}
          onChangePageIndex={setPageIndex}
          isDoublePage={isDoublePage}
          onToggleDoublePage={() => onChangeView({ isDoublePage: !isDoublePage })}
          isUpdating={isUpdating}
        />
      </div>

      <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3 text-xs">
        <div className="text-slate-500 dark:text-slate-400 min-w-0">
          {actionError ? (
            <span role="alert" className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 select-text">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate" title={actionError}>{actionError}</span>
            </span>
          ) : (
            <>
              <strong>{pages.length}</strong> {pagesLabel} • <strong>{printableNodes.length}</strong> {nodesLabel}
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            {t("common.cancel", "Abbrechen")}
          </button>
          <button
            type="button"
            onClick={() => runOutput(executePdfExport)}
            disabled={disabled}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer disabled:opacity-50"
            title={t("print.pdfExportTooltip", "Als druckfähige PDF-Datei exportieren")}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t("print.pdfExport", "PDF-Export")}</span>
          </button>
          <button
            type="button"
            onClick={() => runOutput(executePrint)}
            disabled={disabled}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t("print.printNow", "Jetzt Drucken")}</span>
          </button>
        </div>
      </div>
    </>
  );
};
