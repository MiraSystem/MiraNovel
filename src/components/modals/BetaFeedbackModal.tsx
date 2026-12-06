import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { invoke } from "@tauri-apps/api/core";
import { X, Upload, MessageSquare, User, Calendar, FileText } from "lucide-react";
import { projectApi, isTauriRuntime } from "../../api/projectApi";
import { BetaFeedbackBatch } from "../../types/beta";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectPath: string | null;
}

export const BetaFeedbackModal: React.FC<Props> = ({
  isOpen,
  onClose,
  projectPath,
}) => {
  const { t } = useTranslation();
  const [batches, setBatches] = useState<BetaFeedbackBatch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<BetaFeedbackBatch | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBatches = async () => {
    if (!projectPath) return;
    setLoading(true);
    try {
      const list = await projectApi.listBetaFeedback(projectPath);
      setBatches(list);
      if (list.length > 0 && !selectedBatch) {
        setSelectedBatch(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && projectPath) {
      void loadBatches();
    }
  }, [isOpen, projectPath]);

  if (!isOpen) return null;

  const handleImport = async () => {
    if (!projectPath) return;
    setStatusMsg(null);
    setErrorMsg(null);

    if (isTauriRuntime()) {
      try {
        const selected = await invoke<string | null>("plugin:dialog|open", {
          options: {
            directory: false,
            multiple: false,
            title: t("beta.pickFeedbackFile", "Feedback-Datei auswählen"),
            filters: [{ name: "Markdown", extensions: ["md", "markdown", "txt"] }],
          },
        });
        if (selected && typeof selected === "string") {
          setImporting(true);
          const report = await projectApi.importBetaFeedback(projectPath, selected);
          setStatusMsg(
            t("beta.importSuccess", "{{count}} Feedback-Einträge erfolgreich importiert.", {
              count: report.importedEntries,
            })
          );
          await loadBatches();
        }
      } catch (err) {
        setErrorMsg(t("beta.importError", "Import fehlgeschlagen: {{err}}", { err: String(err) }));
      } finally {
        setImporting(false);
      }
    } else {
      setErrorMsg(t("beta.onlyDesktop", "Dateidialog ist nur in der Desktop-App verfügbar."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl max-w-4xl w-full h-[85vh] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-neutral-100">
                {t("beta.modalTitle", "Beta-Leser Feedback")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                {t("beta.modalSubtitle", "Rückmeldungen deiner Testleser kapitelweise auswerten")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleImport}
              disabled={importing}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{importing ? t("common.loading", "Importiere...") : t("beta.importBtn", "Feedback importieren")}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Batches Sidebar */}
          <div className="w-64 border-r border-slate-200 dark:border-neutral-800 flex flex-col bg-slate-50/50 dark:bg-neutral-950/30">
            <div className="p-3 border-b border-slate-200 dark:border-neutral-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t("beta.importedBatches", "Importierte Rückmeldungen")} ({batches.length})
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {batches.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 italic">
                  {loading ? t("common.loading", "Lade...") : t("beta.noBatches", "Noch kein Feedback importiert.")}
                </div>
              ) : (
                batches.map((batch) => (
                  <button
                    key={batch.importedAt}
                    onClick={() => setSelectedBatch(batch)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition cursor-pointer ${
                      selectedBatch?.importedAt === batch.importedAt
                        ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold"
                        : "hover:bg-slate-100 dark:hover:bg-neutral-800/60 text-slate-700 dark:text-neutral-300"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs truncate">
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{batch.reader || t("beta.anonymous", "Anonymer Leser")}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(batch.importedAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>{batch.entries.length} Einträge</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Feedback Detail Pane */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {statusMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
                {errorMsg}
              </div>
            )}

            {selectedBatch ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-neutral-800">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                      <User className="w-4 h-4 text-indigo-500" />
                      <span>{selectedBatch.reader || t("beta.anonymous", "Anonymer Leser")}</span>
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Quelle: {selectedBatch.sourceFile} • Importiert: {new Date(selectedBatch.importedAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {selectedBatch.entries.length === 0 ? (
                  <div className="text-xs text-slate-400 italic">
                    {t("beta.noEntriesInBatch", "Keine Kommentare in dieser Datei hinterlegt.")}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedBatch.entries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 shadow-xs space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-neutral-200">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-indigo-500" />
                            {entry.chapterTitle}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">[{entry.nodeId}]</span>
                        </div>
                        <div className="text-xs text-slate-700 dark:text-neutral-300 whitespace-pre-wrap leading-relaxed font-sans">
                          {entry.text}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                {t("beta.selectBatch", "Wähle eine Rückmeldung links aus oder importiere eine neue Datei.")}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
