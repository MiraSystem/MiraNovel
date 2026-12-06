import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Minimize2, Moon, Sun, Coffee } from "lucide-react";
import { TipTapEditor } from "./TipTapEditor";
import { AppSettings } from "../types/settings";
import { CodexEntry } from "../types/codex";

interface CompositionModeOverlayProps {
  title: string;
  body: string;
  documentId?: string;
  onChangeBody: (newBody: string, counts?: { words: number; chars: number }) => void;
  onExit: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  words: number;
  settings?: AppSettings;
  codexEntries?: CodexEntry[];
  onSaveCodex?: (entry: CodexEntry) => void | Promise<void>;
  onOpenEntity?: (entry: CodexEntry) => void;
  onLookupDictionary?: (word: string) => void;
}

type ZenTheme = "dark" | "sepia" | "light";

export const CompositionModeOverlay: React.FC<CompositionModeOverlayProps> = ({
  title,
  body,
  documentId,
  onChangeBody,
  onExit,
  isTypewriterMode,
  onToggleTypewriter,
  words,
  settings,
  codexEntries,
  onSaveCodex,
  onOpenEntity,
  onLookupDictionary,
}) => {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<ZenTheme>("dark");

  // Reliable escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onExit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onExit]);

  const getThemeClasses = () => {
    switch (theme) {
      case "sepia":
        return "bg-[#fbf0d9] text-[#433422] selection:bg-[#ecd9b5]";
      case "light":
        return "bg-white text-slate-900 selection:bg-indigo-100";
      case "dark":
      default:
        return "bg-[#111827] text-slate-100 selection:bg-indigo-900";
    }
  };

  const getButtonClasses = (active: boolean) => {
    if (theme === "sepia") {
      return active
        ? "bg-[#433422]/20 text-[#433422]"
        : "text-[#433422]/70 hover:bg-[#433422]/10";
    }
    if (theme === "light") {
      return active
        ? "bg-slate-200 text-slate-900"
        : "text-slate-500 hover:bg-slate-100";
    }
    return active
      ? "bg-white/20 text-white"
      : "text-slate-400 hover:bg-white/10";
  };

  const getExitButtonClasses = () => {
    if (theme === "sepia") {
      return "bg-[#433422]/10 hover:bg-[#433422]/20 text-[#433422]";
    }
    if (theme === "light") {
      return "bg-slate-100 hover:bg-slate-200 text-slate-800";
    }
    return "bg-white/10 hover:bg-white/20 text-slate-200";
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col transition-colors duration-300 ${getThemeClasses()}`}
      data-zen-theme={theme}
    >
      {/* Schwebende obere Leiste */}
      <div className="h-12 px-6 flex items-center justify-between opacity-30 hover:opacity-100 transition-opacity select-none shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setTheme("dark")}
            className={`p-1.5 rounded transition-colors ${getButtonClasses(theme === "dark")}`}
            title={t("composition.themeDark", "Dunkel")}
            aria-label={t("composition.themeDark", "Dunkel")}
          >
            <Moon className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTheme("sepia")}
            className={`p-1.5 rounded transition-colors ${getButtonClasses(theme === "sepia")}`}
            title={t("composition.themeSepia", "Sepia")}
            aria-label={t("composition.themeSepia", "Sepia")}
          >
            <Coffee className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTheme("light")}
            className={`p-1.5 rounded transition-colors ${getButtonClasses(theme === "light")}`}
            title={t("composition.themeLight", "Hell")}
            aria-label={t("composition.themeLight", "Hell")}
          >
            <Sun className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs font-mono opacity-80">
          {words.toLocaleString()} {t("common.words", "Wörter")}
        </div>

        <button
          onClick={onExit}
          className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${getExitButtonClasses()}`}
          title={t("composition.exitTooltip", "Vollbild beenden (Esc)")}
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>{t("composition.exit", "Zurück")}</span>
        </button>
      </div>

      <div className="flex-1 overflow-hidden px-4">
        <TipTapEditor
          title={title}
          initialContent={body}
          documentId={documentId}
          onChange={(newBody, w, c) => onChangeBody(newBody, { words: w, chars: c })}
          isCompositionMode={true}
          onToggleComposition={onExit}
          isTypewriterMode={isTypewriterMode}
          onToggleTypewriter={onToggleTypewriter}
          settings={settings}
          codexEntries={codexEntries}
          onSaveCodex={onSaveCodex}
          onOpenEntity={onOpenEntity}
          onLookupDictionary={onLookupDictionary}
        />
      </div>
    </div>
  );
};
