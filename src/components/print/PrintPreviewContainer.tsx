import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";
import { PrintPageData, PrintSettings } from "../../types/print";
import { Project } from "../../types/project";
import { nextIndex, previousIndex, spreadIndices } from "./printSpreads";
import { BlankSheet, PrintSheet } from "./PrintSheet";
import { PrintPreviewToolbar } from "./PrintPreviewToolbar";

interface PrintPreviewContainerProps {
  pages: PrintPageData[];
  settings: PrintSettings;
  project: Project | null;
  zoom: number;
  onChangeZoom: (z: number) => void;
  currentPageIndex: number;
  onChangePageIndex: (idx: number) => void;
  isDoublePage: boolean;
  onToggleDoublePage: () => void;
  isUpdating?: boolean;
}

export const PrintPreviewContainer: React.FC<PrintPreviewContainerProps> = ({
  pages,
  settings,
  project,
  zoom,
  onChangeZoom,
  currentPageIndex,
  onChangePageIndex,
  isDoublePage,
  onToggleDoublePage,
  isUpdating,
}) => {
  const { t, i18n } = useTranslation();
  const total = pages.length;

  useEffect(() => {
    if (total > 0 && currentPageIndex >= total) onChangePageIndex(total - 1);
  }, [total, currentPageIndex, onChangePageIndex]);

  const spread = spreadIndices(currentPageIndex, total, isDoublePage);
  const prev = previousIndex(currentPageIndex, total, isDoublePage);
  const next = nextIndex(currentPageIndex, total, isDoublePage);
  const dateText = new Date().toLocaleDateString(i18n.language);

  const label =
    total === 0
      ? t("print.emptySpread", "0 von 0")
      : `${t("print.page", "Seite")} ${spread.map((i) => i + 1).join("–")} ${t("print.of", "von")} ${total}`;

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-200/70 dark:bg-slate-950 overflow-hidden">
      <PrintPreviewToolbar
        label={label}
        canPrev={prev !== null}
        canNext={next !== null}
        onPrev={() => prev !== null && onChangePageIndex(prev)}
        onNext={() => next !== null && onChangePageIndex(next)}
        isDoublePage={isDoublePage}
        onToggleDoublePage={onToggleDoublePage}
        zoom={zoom}
        onChangeZoom={onChangeZoom}
      />

      {/* Kein "justify-center": damit war bei großem Zoom der linke Seitenrand nicht mehr erreichbar. */}
      <div className={`flex-1 overflow-auto p-6 transition-opacity ${isUpdating ? "opacity-60" : ""}`}>
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400 dark:text-slate-500 max-w-sm text-center mx-auto">
            <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t("print.noPagesTitle", "Keine druckbaren Seiten vorhanden")}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t("print.noPagesDesc", "Prüfe den Manuskriptinhalt oder passe die Seiteneinstellungen im linken Bedienfeld an.")}
            </p>
          </div>
        ) : (
          // CSS "zoom" statt transform: scale – so stimmt die Scrollfläche mit der sichtbaren Größe überein.
          <div className="flex gap-6 w-max mx-auto" style={{ zoom }}>
            {isDoublePage && spread.length === 1 && spread[0] === 0 && <BlankSheet settings={settings} />}
            {spread.map((i) => (
              <PrintSheet key={i} page={pages[i]} pageIndex={i} settings={settings} project={project} dateText={dateText} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
