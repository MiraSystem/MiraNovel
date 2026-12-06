/**
 * CompilePreviewPane.tsx
 *
 * Echtzeit-Vorschau des Kompilierungsergebnisses ohne Flackern,
 * mit Preset-spezifischem Layout (z. B. 60-Anschläge-Normseite)
 * und barrierefreiem Screenreader-Support.
 */

import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { CompilePreset, CompileResult } from "../../types/compile";
import { BookOpen, FileText, Layers, AlertCircle, Info } from "lucide-react";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { PREVIEW_CHAPTER_COUNT } from "./compilePresets";

interface Props {
  result: CompileResult | null;
  loading: boolean;
  preset: CompilePreset;
  error?: string | null;
  chapterCount?: number;
}

// V4: Styles als typisiertes Dictionary statt switch-Statement
const PRESET_STYLES: Record<CompilePreset, { page: string; content?: string }> = {
  normseite: {
    page: "font-mono text-[13px] leading-loose bg-amber-50/20 text-neutral-900 border-neutral-300 dark:bg-neutral-900 dark:text-neutral-100 p-8 shadow-sm",
    // V2: Verlagsnormseite: Monospace mit exakt max. 60 Anschlägen pro Zeile
    content: "max-w-[60ch] mx-auto",
  },
  paperback_kdp: {
    page: "font-serif text-[14px] leading-relaxed bg-[#fdfbf7] text-neutral-900 border-amber-200/40 dark:bg-neutral-900 dark:text-neutral-100 p-10 shadow-md max-w-lg mx-auto",
  },
  ebook_epub: {
    page: "font-serif text-[15px] leading-relaxed bg-card text-foreground p-8 shadow-sm",
  },
  clean_markdown: {
    page: "font-mono text-xs bg-muted/30 text-foreground p-6",
  },
  rtf_manuscript: {
    page: "font-serif text-[14px] leading-relaxed bg-white text-neutral-900 border-neutral-300 dark:bg-neutral-900 dark:text-neutral-100 p-8 shadow-sm",
  },
};

export const CompilePreviewPane: React.FC<Props> = ({
  result,
  loading,
  preset,
  error,
  chapterCount = PREVIEW_CHAPTER_COUNT,
}) => {
  const { t, i18n } = useTranslation();

  const safeHtml = useMemo(() => {
    if (!result?.preview_html) return "";
    return sanitizeHtml(result.preview_html);
  }, [result?.preview_html]);

  // V4: Zahlenformatierung über Intl.NumberFormat
  const numberFormatter = useMemo(() => {
    return new Intl.NumberFormat(i18n.language || "de");
  }, [i18n.language]);

  const currentStyles = PRESET_STYLES[preset] || PRESET_STYLES.clean_markdown;

  return (
    <div className="flex flex-col h-full bg-muted/20 border-l border-border">
      {/* Header mit Statistiken und Aktualisierungs-Indikator */}
      <div className="p-3 bg-card border-b border-border/80 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <BookOpen className="w-4 h-4 text-primary" />
          <span className="text-xs font-semibold">
            {t("compile.realtimePreview", "Echtzeit-Vorschau")}
          </span>
          {/* V4: Kapitelanzahl dynamisch über t() mit Parametern */}
          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
            {t("compile.firstChapters", "Erste {{count}} Kapitel", { count: chapterCount })}
          </span>
        </div>

        {/* V1: Bei vorhandener Vorschau dezentes Aktualisierungs-Badge statt leerem Spinner */}
        {loading && safeHtml ? (
          <div className="flex items-center space-x-1.5 text-[10px] text-primary bg-primary/10 px-2 py-0.5 rounded-full font-medium animate-pulse">
            <div className="w-2.5 h-2.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>{t("compile.updatingPreview", "Aktualisiere Vorschau...")}</span>
          </div>
        ) : (
          result &&
          !error && (
            <div className="flex items-center space-x-4 text-xs">
              <span className="flex items-center space-x-1 text-muted-foreground">
                <FileText className="w-3.5 h-3.5" />
                <span>
                  {numberFormatter.format(result.total_words)} {t("editor.words", "Wörter")}
                </span>
              </span>
              <span className="flex items-center space-x-1 text-muted-foreground">
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {t("compile.approxPages", "ca. {{pages}} Seiten", {
                    pages: numberFormatter.format(result.estimated_pages),
                  })}
                </span>
              </span>
            </div>
          )
        )}
      </div>

      {/* V1: Barrierefreier Vorschau-Inhaltsbereich mit aria-live und aria-busy */}
      <div
        aria-live="polite"
        aria-busy={loading}
        className="flex-1 overflow-y-auto p-6 flex flex-col items-center"
      >
        {/* V3: Markdown-Hinweis für clean_markdown */}
        {preset === "clean_markdown" && (
          <div className="w-full mb-3 p-2 bg-muted/40 border border-border/60 rounded text-[11px] text-muted-foreground flex items-center space-x-1.5">
            <Info className="w-3.5 h-3.5 text-primary/70 shrink-0" />
            <span>
              {t(
                "compile.markdownPreviewNote",
                "Gerenderte Ansicht. Die exportierte Datei enthält reinen Markdown-Text."
              )}
            </span>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-center justify-center h-48 text-destructive text-xs space-y-2 p-4 text-center my-auto">
            <AlertCircle className="w-6 h-6 text-destructive shrink-0" />
            <span className="font-semibold">
              {t("compile.previewError", "Fehler bei der Vorschau-Erstellung")}
            </span>
            <span className="text-muted-foreground text-[11px] max-w-sm">{error}</span>
          </div>
        ) : !safeHtml && loading ? (
          /* V1: Spinner NUR dann, wenn noch überhaupt keine Vorschau vorliegt */
          <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-xs space-y-2 my-auto">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>{t("compile.updatingPreview", "Aktualisiere Vorschau...")}</span>
          </div>
        ) : safeHtml ? (
          /* V1: Vorhandene Vorschau bleibt sichtbar und wird während des Ladens leicht abgedunkelt */
          <div
            className={`w-full rounded-md border min-h-[500px] transition-opacity duration-150 ${
              loading ? "opacity-60" : "opacity-100"
            } ${currentStyles.page}`}
          >
            <div
              className={`compile-rendered-content select-text ${currentStyles.content || ""}`}
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-xs my-auto">
            {t("compile.noData", "Keine Daten vorhanden.")}
          </div>
        )}
      </div>
    </div>
  );
};
