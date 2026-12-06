import { useEffect, useRef } from "react";
import { Project } from "../types/project";
import { projectApi } from "../api/projectApi";
import { isTauri } from "../utils/isTauri";
import { SaveStatus } from "../components/StatusBar";

/**
 * Hook für periodische automatische Backups im Hintergrund basierend auf project.settings.backup.
 * Führt nur Sicherungen durch, wenn saveStatus === "saved".
 */
export function useAutoBackup(
  project: Project | null,
  projectPath: string | null,
  saveStatus: SaveStatus = "saved"
) {
  const lastBackupTimeMapRef = useRef<Record<string, number>>({});
  const initialBackupDoneRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    if (!project || !projectPath || !isTauri()) return;

    const backupConfig = project.settings?.backup;
    if (!backupConfig || !backupConfig.enabled) return;

    const intervalMs = Math.max(backupConfig.intervalMinutes || 30, 5) * 60 * 1000;
    const maxBackups = backupConfig.maxBackups || 10;

    // Einmaliges Initial-Backup nach erstem erfolgreichen Speichern
    if (saveStatus === "saved" && !initialBackupDoneRef.current[projectPath]) {
      initialBackupDoneRef.current[projectPath] = true;
      projectApi
        .createBackup(projectPath, undefined, maxBackups)
        .then(() => {
          lastBackupTimeMapRef.current[projectPath] = Date.now();
        })
        .catch((err) => {
          console.warn("[MiraNovel] Initiales Backup fehlgeschlagen:", err);
        });
    }

    const timer = setInterval(async () => {
      // Nur sichern, wenn der aktuelle Stand vollkommen gespeichert ist
      if (saveStatus !== "saved") return;

      try {
        const now = Date.now();
        const lastTime = lastBackupTimeMapRef.current[projectPath] || 0;
        if (now - lastTime >= intervalMs) {
          await projectApi.createBackup(projectPath, undefined, maxBackups);
          // Zeitstempel erst nach erfolgreichem Backup setzen
          lastBackupTimeMapRef.current[projectPath] = Date.now();
        }
      } catch (err) {
        console.warn("[MiraNovel] Automatisches Backup im Hintergrund fehlgeschlagen:", err);
      }
    }, 60 * 1000);

    return () => {
      clearInterval(timer);
    };
  }, [project, projectPath, saveStatus]);
}
