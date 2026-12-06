import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Archive, Download, Upload, Loader2, FolderCheck, HardDrive, AlertCircle } from "lucide-react";
import { Project } from "../../types/project";
import { useBackupActions } from "./useBackupActions";
import { isTauri } from "./isTauri";
import { StatusMessage } from "./StatusMessage";

interface Props {
  project: Project | null;
  projectPath: string | null;
  onUpdateProject?: (patch: Partial<Project>) => Promise<void> | void;
}

const CARD = "p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-3 flex flex-col justify-between";
const RESTORE_BTN =
  "w-full py-2 bg-slate-200 hover:bg-slate-300 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-200 font-semibold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50";

export const BackupTab: React.FC<Props> = ({ project, projectPath, onUpdateProject }) => {
  const { t } = useTranslation();
  const backup = useBackupActions(project, projectPath);
  const native = isTauri();

  const currentBackup = project?.settings?.backup || {
    enabled: true,
    intervalMinutes: 30,
    maxBackups: 10,
  };

  const [intervalVal, setIntervalVal] = useState(currentBackup.intervalMinutes || 30);
  const [maxVal, setMaxVal] = useState(currentBackup.maxBackups || 10);

  const handleToggleEnabled = (enabled: boolean) => {
    if (!project || !onUpdateProject) return;
    const nextSettings = {
      ...project.settings,
      backup: {
        ...currentBackup,
        enabled,
      },
    };
    onUpdateProject({ settings: nextSettings });
  };

  const handleCommitInterval = () => {
    if (!project || !onUpdateProject) return;
    const clamped = Math.max(5, Math.min(240, Number(intervalVal) || 30));
    setIntervalVal(clamped);
    const nextSettings = {
      ...project.settings,
      backup: {
        ...currentBackup,
        intervalMinutes: clamped,
      },
    };
    onUpdateProject({ settings: nextSettings });
  };

  const handleCommitMax = () => {
    if (!project || !onUpdateProject) return;
    const clamped = Math.max(3, Math.min(50, Number(maxVal) || 10));
    setMaxVal(clamped);
    const nextSettings = {
      ...project.settings,
      backup: {
        ...currentBackup,
        maxBackups: clamped,
      },
    };
    onUpdateProject({ settings: nextSettings });
  };

  const restoreLabel = backup.isRestoring ? (
    <>
      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
      <span>{t("settings.backup.restoring", "Wird entpackt...")}</span>
    </>
  ) : (
    <>
      <Upload className="w-3.5 h-3.5 text-emerald-500" />
      <span>{t("settings.backup.restoreBtn", "Archiv wählen...")}</span>
    </>
  );

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 mb-1 flex items-center gap-2">
          <Archive className="w-4 h-4 text-emerald-500" />
          <span>{t("settings.backup.title", "Datensicherung & Projekt-Archiv")}</span>
        </h3>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-4">
          {t("settings.backup.desc", "Erstelle vollständige Sicherungskopien deines Romans inklusive aller Szenen, Notizen, Metadaten und Codex-Einträge.")}
        </p>

        <StatusMessage message={backup.exportMessage} />
        <StatusMessage
          message={backup.restoreMessage}
          icon={backup.restoreMessage?.type === "success" ? <FolderCheck className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={CARD}>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-800 dark:text-neutral-200 font-semibold text-xs">
                <Download className="w-4 h-4 text-amber-500" />
                <span>{t("settings.backup.exportTitle", "Komplettes Backup erstellen")}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-neutral-500 leading-relaxed">
                {t("settings.backup.exportDesc", "Packt alle Manuskriptszenen, Kapitel, Metadaten und die Story Bible in ein sicheres Archiv.")}
              </p>
            </div>
            <button
              type="button"
              onClick={backup.createBackup}
              disabled={backup.isExporting}
              className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-neutral-950 font-bold rounded-lg text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {backup.isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{backup.isExporting ? t("settings.backup.backingUp", "Sichere Projekt...") : t("settings.backup.exportBtn", "Jetzt sichern")}</span>
            </button>
          </div>

          <div className={CARD}>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-800 dark:text-neutral-200 font-semibold text-xs">
                <Upload className="w-4 h-4 text-emerald-500" />
                <span>{t("settings.backup.restoreTitle", "Aus Backup wiederherstellen")}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-neutral-500 leading-relaxed">
                {t("settings.backup.restoreDesc", "Stellt ein zuvor erstelltes .miranovel oder .zip-Backup vollständig als neues Projekt wieder her.")}
              </p>
            </div>
            {native ? (
              <button type="button" onClick={backup.restoreNative} disabled={backup.isRestoring} className={RESTORE_BTN}>
                {restoreLabel}
              </button>
            ) : (
              <label className={`${RESTORE_BTN} ${backup.isRestoring ? "pointer-events-none opacity-50" : ""}`}>
                {restoreLabel}
                <input
                  type="file"
                  disabled={backup.isRestoring}
                  accept=".miranovel,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) backup.restoreFromFile(file);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </div>

        <div className="mt-4 p-3.5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="font-semibold text-xs text-slate-800 dark:text-neutral-200">
                {t("settings.backup.autoConfigTitle", "Automatische Schnappsicherung")}
              </span>
            </div>
            {onUpdateProject && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentBackup.enabled}
                  onChange={(e) => handleToggleEnabled(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>
            )}
          </div>

          <p className="text-[11px] text-slate-600 dark:text-neutral-400 leading-relaxed">
            {t(
              "settings.backup.autoConfigDesc",
              "MiraNovel sichert deinen Fortschritt im Projektordner unter .miranovel_backups. Intervall: alle {{interval}} Minuten, maximale Archive: {{max}}.",
              {
                interval: currentBackup.intervalMinutes || 30,
                max: currentBackup.maxBackups || 10,
              },
            )}
          </p>

          {onUpdateProject && currentBackup.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-neutral-800/60">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-neutral-300 mb-1">
                  {t("settings.backup.intervalLabel", "Intervall (Minuten):")}
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={intervalVal}
                  onChange={(e) => setIntervalVal(Number(e.target.value))}
                  onBlur={handleCommitInterval}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-neutral-300 mb-1">
                  {t("settings.backup.maxBackupsLabel", "Maximale Backups:")
                  }
                </label>
                <input
                  type="number"
                  min={3}
                  max={50}
                  value={maxVal}
                  onChange={(e) => setMaxVal(Number(e.target.value))}
                  onBlur={handleCommitMax}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-mono"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
