import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FolderOpen, X, Loader2, FileUp, ShieldCheck, AlertCircle, Copy, Check } from "lucide-react";
import { pickNativeFolder, resolveSystemDirectory } from "../../utils/nativeDialogs";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImportScrivener: (scrivPath: string, parentDir: string) => Promise<void> | void;
  defaultParentDir?: string;
}

export const ScrivenerImportModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onImportScrivener,
  defaultParentDir = "",
}) => {
  const { t } = useTranslation();
  const [scrivPath, setScrivPath] = useState("");
  const [parentDir, setParentDir] = useState(defaultParentDir);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importStep, setImportStep] = useState<string | null>(null);
  const [errorReport, setErrorReport] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const scrivInputRef = useRef<HTMLInputElement>(null);
  const targetDirInputRef = useRef<HTMLInputElement>(null);

  // Platform-independent default document path resolution
  useEffect(() => {
    if (!parentDir) {
      resolveSystemDirectory("documents")
        .then((dir) => {
          if (dir) setParentDir(dir);
        })
        .catch(() => {});
    }
  }, [parentDir]);

  useEffect(() => {
    if (isOpen) {
      setIsSubmitting(false);
      setImportStep(null);
      setErrorReport(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validateScrivenerPath = (path: string): string | null => {
    const p = path.trim().toLowerCase();
    if (!p) {
      return t("scrivener.emptyPathError", "Bitte wähle eine Scrivener-Projektdatei (.scriv) aus.");
    }
    if (!p.includes(".scriv")) {
      return t("scrivener.invalidExtension", "Der ausgewählte Pfad endet nicht auf .scriv. Bitte einen echten Scrivener-Projektordner wählen.");
    }
    return null;
  };

  const handlePickScrivFolder = async () => {
    const picked = await pickNativeFolder(t("scrivener.pickFolderTitle", "Scrivener-Projektordner (.scriv) auswählen"));
    if (picked) {
      setScrivPath(picked);
      setErrorReport(null);
      return;
    }
    scrivInputRef.current?.click();
  };

  const handlePickTargetFolder = async () => {
    const picked = await pickNativeFolder(t("scrivener.pickTargetFolderTitle", "Ziel-Speicherort für MiraNovel auswählen"));
    if (picked) {
      setParentDir(picked);
      setErrorReport(null);
      return;
    }
    targetDirInputRef.current?.click();
  };

  const handleScrivFolderSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const p = (files[0] as File & { path?: string }).path?.replace(/\\/g, "/");
      if (p) {
        const idx = p.indexOf(".scriv");
        setScrivPath(idx !== -1 ? p.substring(0, idx + 6) : (p.lastIndexOf("/") > 0 ? p.substring(0, p.lastIndexOf("/")) : p));
        setErrorReport(null);
      }
    }
  };

  const handleTargetFolderSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const p = (files[0] as File & { path?: string }).path?.replace(/\\/g, "/");
      if (p) {
        const slash = p.lastIndexOf("/");
        setParentDir(slash > 0 ? p.substring(0, slash) : p);
        setErrorReport(null);
      }
    }
  };

  const handleCopyReport = () => {
    if (errorReport) {
      navigator.clipboard.writeText(errorReport);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorReport(null);

    const validationError = validateScrivenerPath(scrivPath);
    if (validationError) {
      setErrorReport(validationError);
      return;
    }

    if (!parentDir.trim()) {
      setErrorReport(t("scrivener.emptyTargetDir", "Bitte gib einen gültigen Zielordner an."));
      return;
    }

    setIsSubmitting(true);
    setImportStep(t("scrivener.stepAnalyzing", "Scrivener-Struktur wird analysiert (.scrivx)..."));

    try {
      // Small visual feedback intervals for progressive UX
      setTimeout(() => {
        setImportStep(t("scrivener.stepConverting", "Texte werden konvertiert und Binder rekonstruiert..."));
      }, 500);

      await onImportScrivener(scrivPath.trim(), parentDir.trim());
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const detailedReport = `[Scrivener-Importfehler]\nPfad: ${scrivPath}\nZiel: ${parentDir}\nZeitpunkt: ${new Date().toISOString()}\nFehler: ${msg}`;
      setErrorReport(detailedReport);
    } finally {
      setIsSubmitting(false);
      setImportStep(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-in fade-in duration-150" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4 text-slate-800 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 flex items-center justify-center">
              <FileUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{t("scrivener.modalTitle", "Scrivener-Projekt importieren")}</h2>
              <p className="text-[11px] text-slate-400">{t("scrivener.modalSubtitle", "Unterstützt .scriv 2 & 3 mit vollständiger Binder-Hierarchie")}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feature-Highlights */}
        <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-semibold text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t("scrivener.importGuarantee", "Sicherer & verlustfreier Import")}</span>
          </div>
          <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 pl-4 list-disc">
            <li>{t("scrivener.feature1", "Übernahme aller Ordner, Kapitel und Szenen in exakter Binder-Struktur")}</li>
            <li>{t("scrivener.feature2", "Automatische Konvertierung von RTF-Formaten in sauberen MiraMark-Fließtext")}</li>
            <li>{t("scrivener.feature3", "Import von Synopsen, Status, Labels und Forschungsnotizen")}</li>
          </ul>
        </div>

        {/* Fehlerbericht mit Kopierfunktion */}
        {errorReport && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-200">
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-500" />
                <span>{t("scrivener.importErrorTitle", "Import fehlgeschlagen")}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyReport}
                className="flex items-center gap-1 text-[10px] text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
              >
                {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{isCopied ? t("common.copied", "Kopiert") : t("scrivener.copyReport", "Bericht kopieren")}</span>
              </button>
            </div>
            <pre className="text-[10px] font-mono bg-white/60 dark:bg-black/40 p-2 rounded text-rose-900 dark:text-rose-100 max-h-24 overflow-y-auto whitespace-pre-wrap">
              {errorReport}
            </pre>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t("scrivener.scrivPathLabel", "Scrivener-Projektordner (.scriv):")}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={scrivPath}
                onChange={(e) => {
                  setScrivPath(e.target.value);
                  setErrorReport(null);
                }}
                disabled={isSubmitting}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder={t("scrivener.scrivPathPlaceholder", "Pfad zu MeinBuch.scriv...")}
                required
              />
              <button
                type="button"
                onClick={handlePickScrivFolder}
                disabled={isSubmitting}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{t("common.browse", "Durchsuchen")}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t("scrivener.targetDirLabel", "Zielordner für das neue MiraNovel-Projekt:")}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={parentDir}
                onChange={(e) => {
                  setParentDir(e.target.value);
                  setErrorReport(null);
                }}
                disabled={isSubmitting}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder={t("scrivener.targetDirPlaceholder", "Zielordner auswählen...")}
                required
              />
              <button
                type="button"
                onClick={handlePickTargetFolder}
                disabled={isSubmitting}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{t("common.browse", "Durchsuchen")}</span>
              </button>
            </div>
          </div>

          <input
            ref={scrivInputRef}
            type="file"
            // @ts-expect-error webkitdirectory is standard in browsers
            webkitdirectory=""
            directory=""
            className="hidden"
            onChange={handleScrivFolderSelected}
          />
          <input
            ref={targetDirInputRef}
            type="file"
            // @ts-expect-error webkitdirectory is standard in browsers
            webkitdirectory=""
            directory=""
            className="hidden"
            onChange={handleTargetFolderSelected}
          />

          <div className="pt-2 flex items-center justify-between">
            {isSubmitting && importStep && (
              <span className="text-[11px] text-purple-600 dark:text-purple-400 animate-pulse font-medium">
                {importStep}
              </span>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t("common.cancel", "Abbrechen")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t("scrivener.importing", "Import läuft...")}</span>
                  </>
                ) : (
                  <>
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{t("scrivener.startImport", "Import starten")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
