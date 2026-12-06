import React, { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { DiffWord, SnapshotMeta } from "../../types/snapshot";
import { GitCompare, X, PlusCircle, MinusCircle, FileText, CheckCircle2 } from "lucide-react";
import { countDiffWords, groupDiffRuns } from "./groupDiffRuns";

interface Props {
  snapshot: SnapshotMeta;
  diffWords: DiffWord[];
  onClose: () => void;
  formatTimestamp: (ts: string) => string;
}

export const SnapshotDiffModal: React.FC<Props> = ({ snapshot, diffWords, onClose, formatTimestamp }) => {
  const { t } = useTranslation();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Nur beim Öffnen fokussieren. Vorher lief das bei jedem Render erneut,
  // weil onClose jedes Mal eine neue Funktion war.
  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const stats = useMemo(() => countDiffWords(diffWords), [diffWords]);
  const runs = useMemo(() => groupDiffRuns(diffWords), [diffWords]);
  const hasChanges = stats.added + stats.removed > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="diff-dialog-title"
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
    >
      <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <GitCompare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="diff-dialog-title" className="text-sm font-bold truncate">
                {t("snapshots.diffTitle", "Wort-Vergleich (Diff)")}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {formatTimestamp(snapshot.timestamp)} ↔ {t("snapshots.currentBody", "Aktueller Stand")}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-slate-100/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+{stats.added} {t("snapshots.wordsAdded", "hinzugefügt")}</span>
            </span>
            <span className="flex items-center gap-1 font-mono font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
              <MinusCircle className="w-3.5 h-3.5" />
              <span>-{stats.removed} {t("snapshots.wordsRemoved", "entfernt")}</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <FileText className="w-3 h-3 text-slate-400" />
            <span>
              {stats.unchanged} {t("snapshots.wordsUnchanged", "unverändert")}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 font-serif text-sm leading-relaxed select-text whitespace-pre-wrap break-words bg-white dark:bg-slate-900">
          {!hasChanges && (
            <div className="mb-4 flex items-center justify-center gap-1.5 font-sans text-xs text-emerald-600 dark:text-emerald-400 not-italic">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t("snapshots.noChanges", "Keine Textänderungen festgestellt.")}</span>
            </div>
          )}
          {runs.map((run, idx) => {
            if (run.type === "added") {
              return (
                <ins
                  key={idx}
                  title={t("snapshots.addedWord", "Hinzugefügt")}
                  className="no-underline bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold px-0.5 rounded"
                >
                  {run.text}
                </ins>
              );
            }
            if (run.type === "removed") {
              return (
                <del
                  key={idx}
                  title={t("snapshots.removedWord", "Entfernt")}
                  className="bg-rose-500/20 text-rose-700 dark:text-rose-300 line-through px-0.5 rounded"
                >
                  {run.text}
                </del>
              );
            }
            return <span key={idx}>{run.text}</span>;
          })}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-xs transition-colors cursor-pointer"
          >
            {t("common.close", "Schließen")}
          </button>
        </div>
      </div>
    </div>
  );
};
