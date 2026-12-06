import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Loader2, AlertCircle, FileText, HardDrive, RefreshCw } from "lucide-react";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface StatusBarProps {
  activeNodeTitle: string | null;
  wordCount: number;
  charCount: number;
  saveStatus: SaveStatus;
  lastSavedTime: string | null;
  onManualSave?: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  activeNodeTitle,
  wordCount,
  charCount,
  saveStatus,
  lastSavedTime,
  onManualSave,
}) => {
  const { t, i18n } = useTranslation();

  // Approximation der Normseiten (1800 Zeichen inkl. Leerzeichen). 0 Zeichen = 0 Seiten.
  const approxNormPages =
    charCount === 0
      ? "0"
      : (charCount / 1800).toLocaleString(i18n.language, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });

  return (
    <footer className="h-7 border-t border-[var(--mn-border)] bg-[var(--mn-panel)] px-4 flex items-center justify-between text-[11px] font-mono tabular-nums select-none shrink-0 z-20">
      <div className="flex items-center gap-4 text-[var(--mn-text-400)] overflow-hidden">
        <div className="flex items-center gap-1.5 text-[var(--mn-text-200)] min-w-0">
          <FileText className="w-3 h-3 text-[var(--mn-accent)] shrink-0" />
          <span className="font-sans font-medium truncate max-w-xs">
            {activeNodeTitle || t("editor.noActiveDocument", "Kein Dokument aktiv")}
          </span>
        </div>

        <span className="text-[var(--mn-divider)] shrink-0">|</span>

        <span className="shrink-0">{wordCount.toLocaleString(i18n.language)} {t("editor.words", "Wörter")}</span>
        <span className="shrink-0">{charCount.toLocaleString(i18n.language)} {t("editor.chars", "Zeichen")}</span>
        <span className="hidden sm:inline text-[var(--mn-text-500)] shrink-0" title={t("editor.normPagesTooltip", "Näherungswert: 1800 Zeichen pro Normseite")}>
          (≈ {approxNormPages} {t("editor.normPages", "Normseiten")})
        </span>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {/* Klarer und nicht-irreführender AutoSave-Indikator */}
        <div className="hidden md:flex items-center gap-1.5 text-[10px]">
          {saveStatus === "saving" ? (
            <span className="flex items-center gap-1 text-amber-500">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{t("editor.autoSaving", "Auto-Save läuft...")}</span>
            </span>
          ) : saveStatus === "error" ? (
            <span className="flex items-center gap-1 text-rose-500">
              <AlertCircle className="w-3 h-3" />
              <span>{t("editor.autoSaveFailed", "Auto-Save fehlgeschlagen")}</span>
            </span>
          ) : saveStatus === "unsaved" ? (
            <span className="flex items-center gap-1 text-amber-500/80">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>{t("editor.autoSavePending", "Auto-Save ausstehend")}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-slate-400">
              <HardDrive className="w-3 h-3 text-emerald-500/80" />
              <span>{t("editor.autoSave", "Auto-Save aktiv")}</span>
            </span>
          )}
        </div>

        {/* Speicherstatus-Aktionen */}
        <div className="flex items-center gap-2">
          {saveStatus === "unsaved" && (
            <button
              onClick={onManualSave}
              title={t("project.clickToSaveTooltip", "Ungespeicherte Änderungen. Jetzt speichern (Strg+S)")}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>{t("project.unsaved", "Ungespeichert")}</span>
            </button>
          )}

          {saveStatus === "saving" && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 text-amber-500 font-medium">
              <Loader2 className="w-3 h-3 animate-spin text-amber-500" />
              <span>{t("project.saving", "Wird gespeichert...")}</span>
            </span>
          )}

          {saveStatus === "saved" && (
            <span
              className="flex items-center gap-1.5 px-2 py-0.5 text-emerald-600 dark:text-emerald-400 font-bold"
              title={lastSavedTime ? `${t("project.savedAt", "Gespeichert um")} ${lastSavedTime}` : t("project.saved", "Gespeichert")}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t("project.saved", "Gespeichert")}{lastSavedTime ? ` (${lastSavedTime})` : ""}</span>
            </span>
          )}

          {saveStatus === "error" && (
            <button
              onClick={onManualSave}
              title={t("project.saveErrorRetryTooltip", "Speichern fehlgeschlagen! Klicken zum erneuten Versuch")}
              className="flex items-center gap-1.5 px-2 py-0.5 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 rounded cursor-pointer transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{t("project.saveErrorRetry", "Speicherfehler (Wiederholen)")}</span>
              <RefreshCw className="w-3 h-3 ml-0.5" />
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
