import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Printer, X } from "lucide-react";
import { BinderNode, DocumentMeta, Project } from "../../types/project";
import { DEFAULT_PRINT_SETTINGS } from "../../types/print";
import { PrintStudio, PrintViewState } from "./PrintStudio";

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  nodes: BinderNode[];
  docs: Record<string, string>;
  metas?: Record<string, DocumentMeta>;
  activeNodeId: string | null;
}

export const PrintModal: React.FC<PrintModalProps> = ({ isOpen, onClose, project, nodes, docs, metas, activeNodeId }) => {
  const { t } = useTranslation();
  // Bleibt zwischen zwei Öffnungen erhalten (wie vorher).
  const [view, setView] = useState<PrintViewState>({ settings: DEFAULT_PRINT_SETTINGS, zoom: 0.85, isDoublePage: true });
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previous?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-studio-title"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950 select-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="print-studio-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t("print.studioTitle", "Druckstudio")} — {project?.title || t("app.title", "Manuskript")}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {t("print.studioSubtitle", "Typografischer Buchsatz, Normseiten & Lektorats-Druck")}
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <PrintStudio
          project={project}
          nodes={nodes}
          docs={docs}
          metas={metas}
          activeNodeId={activeNodeId}
          view={view}
          onChangeView={(patch) => setView((v) => ({ ...v, ...patch }))}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
