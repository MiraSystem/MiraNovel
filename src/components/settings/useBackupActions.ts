import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Project } from "../../types/project";
import { projectApi } from "../../api/projectApi";
import { isTauri } from "./isTauri";
import { downloadTextFile } from "./downloadTextFile";
import { StatusMessageData } from "./StatusMessage";

const errorText = (err: unknown) => (err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err));

const parentDirOf = (path: string | null): string | null => {
  if (!path) return null;
  const idx = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return idx > 0 ? path.substring(0, idx) : null;
};

export function useBackupActions(project: Project | null, projectPath: string | null) {
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [exportMessage, setExportMessage] = useState<StatusMessageData | null>(null);
  const [restoreMessage, setRestoreMessage] = useState<StatusMessageData | null>(null);

  const createBackup = async () => {
    if (!projectPath) {
      setExportMessage({ type: "error", text: t("settings.backup.noProjectPath", "Kein aktiver Projektpfad gefunden.") });
      return;
    }
    setIsExporting(true);
    setExportMessage(null);
    try {
      const result = await projectApi.createBackup(projectPath, undefined, project?.settings?.backup?.maxBackups || 10);
      if (!isTauri()) {
        // Browser-Modus: result ist der JSON-Inhalt des Projekts
        const date = new Date().toISOString().slice(0, 10);
        downloadTextFile(result, `${project?.title || "Projekt"}_Backup_${date}.miranovel`, "application/json");
        setExportMessage({ type: "success", text: t("settings.backup.exportSuccessDesc", "Vollständiges Projektarchiv wurde erfolgreich heruntergeladen.") });
      } else {
        setExportMessage({ type: "success", text: `${t("settings.backup.nativeSuccess", "Backup-Archiv erfolgreich erstellt:")} ${result}` });
      }
    } catch (err: unknown) {
      setExportMessage({ type: "error", text: `${t("settings.backup.exportError", "Fehler bei der Sicherung:")} ${errorText(err)}` });
    } finally {
      setIsExporting(false);
    }
  };

  const runRestore = async (source: () => Promise<{ content: string; parentDir: string } | null>) => {
    setIsRestoring(true);
    setRestoreMessage(null);
    try {
      const input = await source();
      if (!input) return; // abgebrochen
      const restoredPath = await projectApi.restoreBackup(input.content, input.parentDir);
      setRestoreMessage({ type: "success", text: `${t("settings.backup.restoreSuccess", "Projekt erfolgreich wiederhergestellt:")} ${restoredPath}` });
    } catch (err: unknown) {
      setRestoreMessage({ type: "error", text: `${t("settings.backup.restoreError", "Fehler bei der Wiederherstellung:")} ${errorText(err)}` });
    } finally {
      setIsRestoring(false);
    }
  };

  /** Tauri: Archiv per nativem Dialog wählen. Das Backend bekommt den PFAD, nicht den Dateiinhalt. */
  const restoreNative = () =>
    runRestore(async () => {
      const archivePath = await projectApi.pickProjectFile(t("settings.backup.pickArchive", "Backup-Archiv auswählen"));
      if (!archivePath) return null;
      const parentDir =
        parentDirOf(projectPath) ??
        (await projectApi.pickFolder(t("settings.backup.pickTarget", "Zielordner für das wiederhergestellte Projekt")));
      return parentDir ? { content: archivePath, parentDir } : null;
    });

  /** Browser: JSON-Backup aus einer gewählten Datei. ZIP-Archive gehen nur in der Desktop-App. */
  const restoreFromFile = (file: File) =>
    runRestore(async () => {
      if (file.name.toLowerCase().endsWith(".zip")) {
        throw new Error(t("settings.backup.zipDesktopOnly", "ZIP-Archive können nur in der Desktop-App wiederhergestellt werden."));
      }
      return { content: await file.text(), parentDir: parentDirOf(projectPath) ?? "restored" };
    });

  return { isExporting, isRestoring, exportMessage, restoreMessage, createBackup, restoreNative, restoreFromFile };
}
