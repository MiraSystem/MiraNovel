import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, ArrowRight, Clock, AlertCircle, Loader2 } from "lucide-react";
import { RecentProject } from "../../utils/recentProjects";
import { useProjectOpenLock } from "../../hooks/useProjectOpenLock";
import { StartupActions } from "./StartupActions";
import { RecentProjectList } from "./RecentProjectList";

interface StartupModalProps {
  isOpen: boolean;
  lastProject: RecentProject | null;
  recentProjects: RecentProject[];
  onContinueProject: (path: string) => Promise<void> | void;
  onNewProject: () => void;
  onOpenProject: (path?: string) => Promise<void> | void;
  onImportScrivener: () => void;
  onRemoveRecent?: (path: string) => void;
}

const DEMO_PATH = "Dokumente/Demo-Roman.miranovel";

export const StartupModal: React.FC<StartupModalProps> = ({
  isOpen,
  lastProject,
  recentProjects,
  onContinueProject,
  onNewProject,
  onOpenProject,
  onImportScrivener,
  onRemoveRecent,
}) => {
  const { t, i18n } = useTranslation();
  const { busyKey, isBusy } = useProjectOpenLock();
  const [openError, setOpenError] = useState<{ path: string; message: string } | null>(null);

  if (!isOpen) return null;

  const formatDate = (iso: string): string => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const time = d.toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" });
      if (d.toDateString() === now.toDateString()) {
        return `${t("common.today", "Heute")} ${t("common.atTime", "um")} ${time}`;
      }
      return `${d.toLocaleDateString(i18n.language, { day: "2-digit", month: "2-digit" })} ${t("common.atTime", "um")} ${time}`;
    } catch {
      return "";
    }
  };

  const otherRecents = recentProjects.filter((p) => p.path !== lastProject?.path);

  // Die Sperre sitzt in der Elternkomponente (runProjectExclusive), hier nur Anzeige + Fehler.
  const handleOpenTargetPath = async (path: string) => {
    if (isBusy) return;
    setOpenError(null);
    try {
      await onContinueProject(path);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setOpenError({
        path,
        message: msg || t("startup.projectNotFound", "Projekt wurde verschoben, umbenannt oder gelöscht."),
      });
    }
  };

  const handleOpenProject = async () => {
    if (isBusy) return;
    setOpenError(null);
    await onOpenProject();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 select-none animate-in fade-in duration-150">
      <div
        aria-busy={isBusy}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl p-6 sm:p-7 space-y-5"
      >
        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">MiraNovel</h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                {t("startup.badge", "Autoren-Studio")}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lastProject
                ? t("startup.welcomeBack", "Willkommen zurück! Was möchtest du heute schreiben?")
                : t("startup.welcomeNew", "Willkommen! Erstelle oder öffne dein Roman-Projekt.")}
            </p>
          </div>
        </div>

        {/* Fehleranzeige mit Bereinigungsaktion */}
        {openError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start justify-between gap-3 animate-in fade-in">
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-semibold block">{t("startup.errorTitle", "Projekt konnte nicht geöffnet werden")}</span>
                <p className="text-[11px] text-rose-700 dark:text-rose-300 break-all">{openError.message}</p>
              </div>
            </div>
            {openError.path && onRemoveRecent && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  onRemoveRecent(openError.path);
                  setOpenError(null);
                }}
                className="shrink-0 px-2.5 py-1 rounded bg-rose-200/80 dark:bg-rose-900/60 hover:bg-rose-300 dark:hover:bg-rose-800 text-rose-900 dark:text-rose-100 font-medium text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("startup.removeRecentBtn", "Aus Liste entfernen")}
              </button>
            )}
          </div>
        )}

        {/* Highlight Card: Zuletzt geöffnetes Projekt */}
        {lastProject && (
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{t("startup.continueLastProject", "Zuletzt geöffnetes Projekt fortsetzen")}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{lastProject.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-sm">{lastProject.path}</p>
              {lastProject.lastOpened && (
                <p className="text-[11px] text-slate-400">
                  {t("startup.lastModified", "Zuletzt bearbeitet:")} {formatDate(lastProject.lastOpened)}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleOpenTargetPath(lastProject.path)}
              className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-md shadow-indigo-600/25 transition-all cursor-pointer hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {busyKey === lastProject.path ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("common.loading", "Wird geladen...")}</span>
                </>
              ) : (
                <>
                  <span>{t("startup.continueButton", "Projekt fortsetzen")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}

        <StartupActions
          hasLastProject={Boolean(lastProject)}
          disabled={isBusy}
          onNewProject={onNewProject}
          onOpenProject={handleOpenProject}
          onOpenDemo={() => handleOpenTargetPath(DEMO_PATH)}
          onImportScrivener={onImportScrivener}
        />

        <RecentProjectList
          items={otherRecents}
          busyKey={busyKey}
          isBusy={isBusy}
          formatDate={formatDate}
          onOpen={handleOpenTargetPath}
          onRemove={onRemoveRecent}
        />
      </div>
    </div>
  );
};
