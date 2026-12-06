import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, FolderOpen, Plus, Download, Loader2, AlertCircle } from "lucide-react";
import { pickNativeFolder, resolveSystemDirectory } from "../utils/nativeDialogs";

interface WelcomeModalProps {
  onCreateProject: (parentDir: string, title: string, author?: string) => void | Promise<void>;
  onOpenProject: (projectDir: string) => void | Promise<void>;
  onImportScrivener: (scrivPath: string, targetParentDir: string) => void | Promise<void>;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  onCreateProject,
  onOpenProject,
  onImportScrivener,
}) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"create" | "open" | "scrivener">("create");
  const [title, setTitle] = useState(t("project.defaultNewProjectTitle", "Mein Neuer Roman"));
  const [author, setAuthor] = useState("");
  const [parentDir, setParentDir] = useState("");
  const [openPath, setOpenPath] = useState("");
  const [scrivPath, setScrivPath] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cross-platform default directory resolution (Windows, Linux, macOS)
  useEffect(() => {
    resolveSystemDirectory("documents").then((dir) => {
      if (dir) {
        setParentDir(dir);
      }
    }).catch(() => {
      // fallback to empty or user-selected
    });
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !parentDir.trim() || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await onCreateProject(parentDir.trim(), title.trim(), author.trim() || undefined);
    } catch (err: unknown) {
      console.error("Failed to create project:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg || t("project.createFailed", "Fehler beim Erstellen des Projekts."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openPath.trim() || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await onOpenProject(openPath.trim());
    } catch (err: unknown) {
      console.error("Failed to open project:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg || t("project.openFailed", "Fehler beim Öffnen des Projekts."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrivPath.trim() || !parentDir.trim() || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await onImportScrivener(scrivPath.trim(), parentDir.trim());
    } catch (err: unknown) {
      console.error("Failed to import Scrivener project:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg || t("project.importFailed", "Fehler beim Importieren des Scrivener-Projekts."));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickParentDir = async () => {
    const picked = await pickNativeFolder(t("project.selectParentDir", "Speicherort auswählen"));
    if (picked) {
      setParentDir(picked);
      setErrorMessage(null);
    }
  };

  const handlePickOpenDir = async () => {
    const picked = await pickNativeFolder(t("project.selectProjectDir", "Projektordner auswählen (.miranovel)"));
    if (picked) {
      setOpenPath(picked);
      setErrorMessage(null);
    }
  };

  const handlePickScrivPath = async () => {
    const picked = await pickNativeFolder(t("project.selectScrivDir", "Scrivener-Projektordner auswählen (.scriv)"));
    if (picked) {
      setScrivPath(picked);
      setErrorMessage(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">MiraNovel</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t("app.tagline", "Professionelle Schreibsoftware")}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 mb-5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab("create");
              setErrorMessage(null);
            }}
            className={`pb-2 px-3 border-b-2 transition-colors cursor-pointer ${
              tab === "create"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t("welcome.tabCreate", "Neues Projekt")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("open");
              setErrorMessage(null);
            }}
            className={`pb-2 px-3 border-b-2 transition-colors cursor-pointer ${
              tab === "open"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t("welcome.tabOpen", "Öffnen")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("scrivener");
              setErrorMessage(null);
            }}
            className={`pb-2 px-3 border-b-2 transition-colors cursor-pointer ${
              tab === "scrivener"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t("welcome.tabScrivener", "Scrivener Import")}
          </button>
        </div>

        {/* Fehleranzeige */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {tab === "create" && (
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              value={title}
              disabled={isLoading}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("project.namePlaceholder", "Buchtitel eingeben...")}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              required
            />
            <input
              type="text"
              value={author}
              disabled={isLoading}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={t("project.authorPlaceholder", "Autor / Name (optional)...")}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={parentDir}
                disabled={isLoading}
                onChange={(e) => setParentDir(e.target.value)}
                placeholder={t("project.parentDirPlaceholder", "Speicherort auswählen...")}
                className="flex-1 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                required
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={handlePickParentDir}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                title={t("common.browse", "Ordner durchsuchen")}
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("common.loading", "Wird erstellt...")}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{t("project.createButton", "Projekt anlegen")}</span>
                </>
              )}
            </button>
          </form>
        )}

        {tab === "open" && (
          <form onSubmit={handleOpen} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={openPath}
                disabled={isLoading}
                onChange={(e) => setOpenPath(e.target.value)}
                placeholder={t("project.openPathPlaceholder", "Pfad zum Projektordner...")}
                className="flex-1 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                required
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={handlePickOpenDir}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                title={t("common.browse", "Projektordner durchsuchen")}
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("common.loading", "Wird geladen...")}</span>
                </>
              ) : (
                <>
                  <FolderOpen className="w-4 h-4" />
                  <span>{t("project.open", "Projekt öffnen")}</span>
                </>
              )}
            </button>
          </form>
        )}

        {tab === "scrivener" && (
          <form onSubmit={handleImport} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={scrivPath}
                disabled={isLoading}
                onChange={(e) => setScrivPath(e.target.value)}
                placeholder={t("project.scrivPathPlaceholder", "Pfad zur .scriv Datei...")}
                className="flex-1 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                required
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={handlePickScrivPath}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                title={t("common.browse", "Scrivener-Ordner durchsuchen")}
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={parentDir}
                disabled={isLoading}
                onChange={(e) => setParentDir(e.target.value)}
                placeholder={t("project.targetParentDirPlaceholder", "Zielordner für das neue MiraNovel-Projekt...")}
                className="flex-1 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                required
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={handlePickParentDir}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                title={t("common.browse", "Zielordner durchsuchen")}
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("common.loading", "Wird importiert...")}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>{t("project.importScrivenerButton", "Scrivener-Projekt importieren")}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
