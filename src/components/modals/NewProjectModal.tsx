import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FolderPlus, FolderOpen, FileArchive, X, Loader2, BookOpen, AlertCircle } from "lucide-react";
import {
  pickNativeFolder,
  pickProjectFolder,
  pickProjectFile,
  resolveSystemDirectory,
} from "../../utils/nativeDialogs";

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (parentDir: string, title: string, author?: string) => Promise<void> | void;
  onOpenProject?: (projectDir: string) => Promise<void> | void;
  onOpenScrivener?: () => void;
  initialMode?: "create" | "open";
}

// Regex to validate cross-platform safe directory and filenames
const INVALID_FILENAME_CHARS = /[<>:"/\\|?*\x00-\x1F]/;
const RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  onOpenProject,
  onOpenScrivener,
  initialMode = "create",
}) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"create" | "open">(initialMode);
  const [title, setTitle] = useState(t("project.defaultTitle", "Mein Neuer Roman"));
  const [parentDir, setParentDir] = useState("");
  const [openDir, setOpenDir] = useState("");
  const [author, setAuthor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);

  // Cross-platform standard document directory resolution
  useEffect(() => {
    resolveSystemDirectory("documents")
      .then((dir) => {
        if (dir) {
          setParentDir((prev) => (prev ? prev : dir));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setIsSubmitting(false);
      setError(null);
      if (initialMode === "create") {
        setTimeout(() => titleInputRef.current?.select(), 50);
      }
    }
  }, [isOpen, initialMode]);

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

  const validateProjectTitle = (rawTitle: string): string | null => {
    const trimmed = rawTitle.trim();
    if (!trimmed) {
      return t("modal.newProject.errorEmptyTitle", "Bitte gib einen Projektnamen ein.");
    }
    if (INVALID_FILENAME_CHARS.test(trimmed)) {
      return t(
        "modal.newProject.errorInvalidChars",
        "Der Projektname darf keine unzulässigen Zeichen enthalten (< > : \" / \\ | ? *)."
      );
    }
    if (RESERVED_NAMES.test(trimmed)) {
      return t("modal.newProject.errorReservedName", "Dieser Name ist ein reservierter Systembegriff.");
    }
    return null;
  };

  const handlePickFolder = async (isForOpen = false) => {
    try {
      const picked = isForOpen
        ? await pickProjectFolder(t("project.selectProjectDir", "Projektordner auswählen (.miranovel)"), { defaultPath: openDir || undefined })
        : await pickNativeFolder(t("modal.newProject.pickSaveTitle", "Speicherort für neues Projekt auswählen"), { defaultPath: parentDir || undefined });
      if (!picked) return;
      if (isForOpen) {
        const clean = picked.replace(/[/\\](project|binder)\.json$/, "");
        setOpenDir(clean);
        if (onOpenProject) {
          await onOpenProject(clean);
          return;
        }
      } else {
        setParentDir(picked);
      }
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePickFile = async () => {
    try {
      const picked = await pickProjectFile(
        t("projectFile.choose", "MiraNovel-Projektdatei auswählen (*.miranovel)"),
        openDir || undefined
      );
      if (!picked) return;
      const clean = picked.replace(/[/\\](project|binder)\.json$/, "");
      setOpenDir(clean);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const titleError = validateProjectTitle(title);
    if (titleError) {
      setError(titleError);
      return;
    }

    if (!parentDir.trim()) {
      setError(t("modal.newProject.errorEmptyDir", "Bitte wähle einen gültigen Speicherort aus."));
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateProject(parentDir.trim(), title.trim(), author.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || t("modal.newProject.createFailed", "Fehler beim Erstellen des Projekts."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPath = openDir.trim().replace(/[/\\](project|binder)\.json$/, "");
    if (!targetPath || !onOpenProject) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onOpenProject(targetPath);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || t("modal.newProject.openFailed", "Fehler beim Öffnen des Projekts."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col text-slate-800 dark:text-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200 dark:border-indigo-800">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                {mode === "create"
                  ? t("modal.newProject.title", "Neues Projekt anlegen")
                  : t("modal.newProject.titleOpen", "Projekt öffnen")}
              </h2>
              <p className="text-[11px] text-slate-400">
                {t("modal.newProject.subtitle", "MiraNovel Roman- und Buchprojekt")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/20 px-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setError(null);
            }}
            className={`py-2.5 px-3 border-b-2 transition-colors cursor-pointer ${
              mode === "create"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {t("modal.newProject.tabCreate", "Neues Projekt")}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("open");
              setError(null);
            }}
            className={`py-2.5 px-3 border-b-2 transition-colors cursor-pointer ${
              mode === "open"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {t("modal.newProject.tabOpen", "Projekt öffnen")}
          </button>
        </div>

        {error && (
          <div className="m-4 mb-0 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === "create" ? (
          <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t("modal.newProject.nameLabel", "Buchtitel / Projektname:")}
              </label>
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                disabled={isSubmitting}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                placeholder={t("modal.newProject.namePlaceholder", "z. B. Der Schatten des Meeres")}
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t("modal.newProject.authorLabel", "Autor / Pseudonym (optional):")}
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                placeholder={t("modal.newProject.authorPlaceholder", "z. B. Kemal Cenk")}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t("modal.newProject.folderLabel", "Speicherort (Ordner):")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={parentDir}
                  onChange={(e) => {
                    setParentDir(e.target.value);
                    setError(null);
                  }}
                  disabled={isSubmitting}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={t("modal.newProject.folderPlaceholder", "Speicherort auswählen...")}
                  required
                />
                <button
                  type="button"
                  onClick={() => handlePickFolder(false)}
                  disabled={isSubmitting}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>{t("common.browse", "Durchsuchen")}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              {onOpenScrivener && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenScrivener();
                  }}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {t("modal.newProject.importScrivenerLink", "Scrivener-Projekt importieren?")}
                </button>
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
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{t("common.creating", "Wird erstellt...")}</span>
                    </>
                  ) : (
                    <>
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>{t("modal.newProject.createBtn", "Projekt erstellen")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleOpenSubmit} className="p-5 space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t("projectFile.selected", "Projektordner oder Archiv (*.miranovel):")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={openDir}
                  onChange={(e) => {
                    setOpenDir(e.target.value);
                    setError(null);
                  }}
                  disabled={isSubmitting}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={t("projectFile.placeholder", "Pfad eingeben oder Durchsuchen klicken...")}
                  required
                />
                <button
                  type="button"
                  onClick={() => handlePickFolder(true)}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                  title={t("project.selectProjectDir", "Projektordner auswählen (.miranovel)")}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{t("projectFile.browseFolderBtn", "Projektordner auswählen (.miranovel)")}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePickFile}
                  disabled={isSubmitting}
                  className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center gap-1 transition-colors cursor-pointer"
                  title={t("projectFile.chooseArchive", ".miranovel-Backup-Archiv auswählen (.zip)")}
                >
                  <FileArchive className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t("projectFile.importArchive", "Archiv importieren")}</span>
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t(
                  "projectFile.folderHint",
                  "MiraNovel-Projekte sind Ordner mit der Endung .miranovel (z. B. „Kara Biber.miranovel“). Verwende „Projektordner auswählen“, um dein Projekt zu laden."
                )}
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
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
                disabled={isSubmitting || !openDir.trim()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t("common.loading", "Wird geladen...")}</span>
                  </>
                ) : (
                  <>
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{t("modal.newProject.openBtn", "Projekt öffnen")}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
