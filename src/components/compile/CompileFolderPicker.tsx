/**
 * CompileFolderPicker.tsx
 *
 * Komponente zur Auswahl des Export-Zielordners mit nativer Tauri-Ordnerauswahl,
 * Schnellwahl für Projekt-, Desktop- und Download-Ordner sowie Pfadvalidierung.
 */

import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FolderOpen, FileOutput, Sparkles, AlertTriangle } from "lucide-react";
import { pickNativeFolder, resolveSystemDirectory } from "../../utils/nativeDialogs";
import { ExportDirValidationError } from "./compilePresets";

interface Props {
  exportDir: string;
  onChangeExportDir: (dir: string) => void;
  outputPath: string;
  extension: string;
  projectPath?: string;
  validationError?: ExportDirValidationError;
}

const isNativeEnvironment = (): boolean =>
  typeof window !== "undefined" &&
  ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

export const CompileFolderPicker: React.FC<Props> = ({
  exportDir,
  onChangeExportDir,
  outputPath,
  extension,
  projectPath,
  validationError,
}) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // B1: Vor dem Aufruf native Umgebung prüfen; kein zweiter Dialog bei Abbruch
  const handlePickNativeDir = async () => {
    setNotice(null);

    if (!isNativeEnvironment()) {
      inputRef.current?.focus();
      setNotice(
        t(
          "compile.pickerUnavailable",
          "Ordnerauswahl im Browser nicht verfügbar. Bitte Pfad manuell eingeben."
        )
      );
      return;
    }

    try {
      const picked = await pickNativeFolder(
        t("compile.pickFolderTitle", "Zielordner für Manuskript-Export auswählen")
      );
      // Nativ und Ergebnis null: Benutzer hat abgebrochen -> nichts tun
      if (picked) {
        onChangeExportDir(picked);
      }
    } catch {
      setNotice(
        t("compile.pickerFailed", "Ordnerauswahl konnte nicht geöffnet werden.")
      );
    }
  };

  // B2: Schnellwahl ohne fehlerhaften HTML-Input-Fallback
  const setQuickDir = async (type: "project" | "desktop" | "downloads") => {
    setNotice(null);

    if (type === "project") {
      if (projectPath) {
        onChangeExportDir(`${projectPath}/export`);
      }
      return;
    }

    try {
      const resolved = await resolveSystemDirectory(type);
      if (resolved) {
        onChangeExportDir(resolved);
      } else {
        setNotice(
          t("compile.quickDirUnavailable", "Systemordner konnte nicht ermittelt werden.")
        );
      }
    } catch {
      setNotice(
        t("compile.quickDirUnavailable", "Systemordner konnte nicht ermittelt werden.")
      );
    }
  };

  const getValidationErrorMessage = () => {
    switch (validationError) {
      case "empty":
        return t("compile.exportDirEmpty", "Bitte gib einen Zielordner an.");
      case "relative":
        return t(
          "compile.exportDirRelative",
          "Der Pfad muss absolut sein (z. B. /home/... oder C:\\...)."
        );
      case "invalidChars":
        return t("compile.exportDirInvalidChars", "Der Pfad enthält ungültige Zeichen.");
      default:
        return null;
    }
  };

  const validationMessage = getValidationErrorMessage();
  const isValid = !validationError;

  return (
    <div className="space-y-2 pt-2 border-t border-border/60">
      <div className="flex items-center justify-between">
        <label
          htmlFor="compile_export_dir_input"
          className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block"
        >
          {t("compile.exportTargetFolderOptional", "Export-Zielordner (optional)")}
        </label>
        <div className="flex items-center space-x-1 text-[11px] text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary/70" />
          <span>{t("compile.quickSelect", "Schnellwahl")}:</span>
          {/* B7: Projekt-Schnellwahl nur anzeigen, wenn projectPath vorhanden */}
          {projectPath && (
            <>
              <button
                type="button"
                onClick={() => setQuickDir("project")}
                className="hover:text-primary hover:underline px-1 py-0.5 rounded cursor-pointer"
              >
                {t("compile.quickProject", "Projekt")}
              </button>
              <span>•</span>
            </>
          )}
          <button
            type="button"
            onClick={() => setQuickDir("desktop")}
            className="hover:text-primary hover:underline px-1 py-0.5 rounded cursor-pointer"
          >
            {t("compile.quickDesktop", "Desktop")}
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setQuickDir("downloads")}
            className="hover:text-primary hover:underline px-1 py-0.5 rounded cursor-pointer"
          >
            {t("compile.quickDownloads", "Downloads")}
          </button>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <input
          id="compile_export_dir_input"
          ref={inputRef}
          type="text"
          value={exportDir}
          onChange={(e) => {
            setNotice(null);
            onChangeExportDir(e.target.value);
          }}
          placeholder={projectPath ? `${projectPath}/export` : "/pfad/zum/export"}
          className={`flex-1 px-2.5 py-1.5 text-xs bg-muted/40 border rounded-md focus:ring-1 focus:ring-primary font-mono text-foreground ${
            !isValid ? "border-destructive ring-1 ring-destructive/40" : "border-border"
          }`}
        />
        <button
          type="button"
          onClick={handlePickNativeDir}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-muted flex items-center space-x-1.5 shrink-0 transition-colors shadow-2xs cursor-pointer"
          title={t("compile.browseTooltip", "Ordner im Dateisystem auswählen")}
        >
          <FolderOpen className="w-3.5 h-3.5 text-primary" />
          <span>{t("compile.browse", "Durchsuchen")}</span>
        </button>
      </div>

      {notice && (
        <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-md text-[11px] flex items-center space-x-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {validationMessage && (
        <div className="flex items-center space-x-1.5 text-[11px] text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{validationMessage}</span>
        </div>
      )}

      {!exportDir.trim() && (
        <p className="text-[11px] text-muted-foreground">
          {t(
            "compile.exportDirOptionalHint",
            "Der Speicherort wird beim Export im Dateidialog festgelegt."
          )}
        </p>
      )}

      {/* C1: Zieldatei wird direkt aus dem vom Modal berechneten outputPath dargestellt */}
      <div className="p-2 bg-muted/30 border border-border/50 rounded-md flex items-center space-x-2 text-[11px]">
        <FileOutput className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="text-muted-foreground shrink-0">{t("compile.targetFile", "Zieldatei")}:</span>
        <span className="font-mono text-foreground truncate select-all">{outputPath}</span>
        {/* B6: py-0.5 statt fehlerhaftem py-0.2 */}
        <span className="ml-auto uppercase px-1.5 py-0.5 bg-primary/15 text-primary text-[10px] font-bold rounded">
          .{extension}
        </span>
      </div>
    </div>
  );
};
