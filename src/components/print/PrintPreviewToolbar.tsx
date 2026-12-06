import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, ChevronLeft, ChevronRight, FileText, ZoomIn, ZoomOut } from "lucide-react";

interface PrintPreviewToolbarProps {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  isDoublePage: boolean;
  onToggleDoublePage: () => void;
  zoom: number;
  onChangeZoom: (zoom: number) => void;
}

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.8;
const NAV_BTN = "p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed";

export const PrintPreviewToolbar: React.FC<PrintPreviewToolbarProps> = (p) => {
  const { t } = useTranslation();
  const setZoom = (z: number) => p.onChangeZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 10) / 10)));

  return (
    <div className="h-11 px-4 border-b border-slate-300 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur flex items-center justify-between text-xs shrink-0">
      <div className="flex items-center gap-2">
        <button type="button" onClick={p.onPrev} disabled={!p.canPrev} className={NAV_BTN} aria-label={t("print.previousPage", "Vorherige Seite")}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span aria-live="polite" className="font-medium text-slate-700 dark:text-slate-300 min-w-28 text-center font-mono">
          {p.label}
        </span>
        <button type="button" onClick={p.onNext} disabled={!p.canNext} className={NAV_BTN} aria-label={t("print.nextPage", "Nächste Seite")}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={p.onToggleDoublePage}
          aria-pressed={p.isDoublePage}
          className={`flex items-center gap-1 px-2.5 py-1 rounded border transition-colors cursor-pointer text-xs font-medium ${
            p.isDoublePage
              ? "bg-indigo-50 border-indigo-400 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"
              : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          {p.isDoublePage ? <BookOpen className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          <span>{p.isDoublePage ? t("print.doublePage", "Doppelseite") : t("print.singlePage", "Einzelseite")}</span>
        </button>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setZoom(p.zoom - 0.1)}
            disabled={p.zoom <= ZOOM_MIN}
            className="p-0.5 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer disabled:opacity-30"
            aria-label={t("print.zoomOut", "Verkleinern")}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="w-12 text-center font-mono text-[11px]">{Math.round(p.zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom(p.zoom + 0.1)}
            disabled={p.zoom >= ZOOM_MAX}
            className="p-0.5 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer disabled:opacity-30"
            aria-label={t("print.zoomIn", "Vergrößern")}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
