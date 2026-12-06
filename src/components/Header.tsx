import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  BookOpen,
  Search,
  Download,
  Settings,
  Sun,
  Moon,
  MoreHorizontal,
  Check,
  Loader2,
  AlertCircle,
  Command,
  Printer,
  Camera,
  TrendingUp,
  Coins,
  BookMarked,
  Palette,
  HelpCircle,
  BookA,
} from "lucide-react";
import { Project } from "../types/project";
import { ViewMode } from "../types/viewMode";
import { ViewModeTabs } from "./ViewModeTabs";
import { SaveStatus } from "./StatusBar";
import { isDarkTheme } from "../themes";
import { MainMenu } from "./menu/MainMenu";
import { MenuActions, MenuState } from "./menu/menuTypes";
import { MiraTooltip } from "./ui/MiraTooltip";
import { IconButton } from "./ui/IconButton";
import { editorCommands } from "../editor/editorRegistry";

interface HeaderProps {
  project: Project | null;
  onSave: () => void;
  isSaving: boolean;
  saveStatus?: SaveStatus;
  wordCount?: number;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenCompile?: () => void;
  onOpenSearch?: () => void;
  onOpenSnapshot?: () => void;
  onOpenStats?: () => void;
  onOpenCommandCenter?: () => void;
  onOpenRoyalty?: () => void;
  onOpenCover?: () => void;
  onOpenSettings?: () => void;
  currentTheme?: string;
  onToggleThemeMode?: () => void;
  onOpenThemeModal?: () => void;
  onNewProject?: () => void;
  onOpenProject?: () => void;
  onImportScrivener?: () => void;
  onNewText?: () => void;
  onNewFolder?: () => void;
  onToggleComposition?: () => void;
  onToggleTypewriter?: () => void;
  hasActiveDoc?: boolean;
  onPrint?: () => void;
  onOpenHelp?: () => void;
  onOpenAbout?: () => void;
  onOpenDictionaryManager?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  project,
  onSave,
  isSaving,
  saveStatus = "saved",
  viewMode,
  onChangeViewMode,
  onOpenCompile,
  onOpenSearch,
  onOpenSnapshot,
  onOpenStats,
  onOpenCommandCenter,
  onOpenRoyalty,
  onOpenCover,
  onOpenSettings,
  currentTheme,
  onToggleThemeMode,
  onOpenThemeModal,
  onNewProject,
  onOpenProject,
  onImportScrivener,
  onNewText,
  onNewFolder,
  onToggleComposition,
  onToggleTypewriter,
  hasActiveDoc,
  onPrint,
  onOpenHelp,
  onOpenAbout,
  onOpenDictionaryManager,
}) => {
  const { t } = useTranslation();
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);

  // Menü-Schließen bei Klick außerhalb oder Escape
  useEffect(() => {
    if (!isOverflowOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(e.target as Node)) {
        setIsOverflowOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOverflowOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOverflowOpen]);

  const menuState: MenuState = {
    hasProject: Boolean(project),
    hasActiveDoc: Boolean(hasActiveDoc ?? project),
    isSaving,
    currentViewMode: viewMode,
  };

  const menuActions: MenuActions = {
    onNewProject,
    onOpenProject,
    onImportScrivener,
    onNewText,
    onNewFolder,
    onSave,
    onCompile: onOpenCompile,
    onSnapshot: onOpenSnapshot,
    onPrint: onPrint || (() => window.print()),
    onUndo: () => editorCommands.undo(),
    onRedo: () => editorCommands.redo(),
    onCut: () => {
      editorCommands.cut();
    },
    onCopy: () => {
      editorCommands.copy();
    },
    onPaste: () => {
      editorCommands.paste();
    },
    onSearch: onOpenSearch,
    onCommandCenter: onOpenCommandCenter,
    onChangeViewMode,
    onToggleComposition,
    onToggleTypewriter,
    onStats: onOpenStats,
    onRoyalty: onOpenRoyalty,
    onCover: onOpenCover,
    onDictionaryManager: onOpenDictionaryManager,
    onSettings: onOpenSettings,
    onToggleThemeMode,
    onThemeModal: onOpenThemeModal,
    onHelp: onOpenHelp || onOpenCommandCenter,
    onAbout:
      onOpenAbout ||
      (() => alert(`MiraNovel ${t("app.version")} - ${t("app.tagline")}`)),
    onExit: () => {
      if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
        import("@tauri-apps/api/window")
          .then((w) => w.getCurrentWindow().close())
          .catch(() => window.close());
      } else {
        window.close();
      }
    },
  };

  const isDark = isDarkTheme(currentTheme || "dark");

  return (
    <header className="h-13 border-b border-[var(--mn-border)] bg-[var(--mn-panel)] flex items-center select-none shrink-0 z-30">
      {/* Brand & Hauptmenü */}
      <div className="w-64 shrink-0 h-full px-4 flex items-center gap-3 border-r border-[var(--mn-border)]">
        <MainMenu actions={menuActions} state={menuState} currentTheme={currentTheme} />
        <div className="flex items-center gap-2 text-[var(--mn-accent)] font-semibold tracking-wide">
          <BookOpen className="w-5 h-5" />
          <span className="font-bold text-base text-[var(--mn-text-100)]">MiraNovel</span>
        </div>
      </div>

      {/* Mittlere Ansichts-Tabs und rechte Aktionsleiste */}
      <div className="flex-1 flex items-center justify-between px-4 h-full min-w-0">
        <div className="flex items-center min-w-0 overflow-x-auto py-1">
          {project && <ViewModeTabs currentMode={viewMode} onChangeMode={onChangeViewMode} />}
        </div>

        {/* Rechte Leiste: Dezente Speicheranzeige + Max. 4 Direkt-Buttons + Overflow-Menü */}
        <div className="flex items-center gap-2 shrink-0 ml-auto pl-3">
          {/* Dezente Speicherstatusanzeige */}
          {project && (
            <MiraTooltip
              title={t("header.save")}
              shortcut="Strg+S"
              description={
                saveStatus === "unsaved"
                  ? t("editor.unsaved")
                  : saveStatus === "saving"
                  ? t("header.saving")
                  : t("header.saved")
              }
              placement="bottom"
              delay={400}
            >
              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                aria-label={t("header.save")}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all duration-150 cursor-pointer active:scale-95 disabled:pointer-events-none"
              >
                {isSaving || saveStatus === "saving" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400 dark:text-slate-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {t("header.saving")}
                    </span>
                  </>
                ) : saveStatus === "unsaved" ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                      {t("header.unsaved")}
                    </span>
                  </>
                ) : saveStatus === "error" ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                    <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      {t("header.saveError")}
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t("header.saved")}
                    </span>
                  </>
                )}
              </button>
            </MiraTooltip>
          )}

          {/* Trennlinie */}
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 shrink-0" />

          {/* 1. Direkter Button: Suche */}
          {onOpenSearch && (
            <IconButton
              icon={Search}
              label={t("header.search")}
              shortcut="Strg+Umschalt+F"
              size="lg"
              iconStrokeWidth={1.75}
              onClick={onOpenSearch}
            />
          )}

          {/* 2. Direkter Button: Darkmode */}
          {onToggleThemeMode && (
            <IconButton
              icon={
                isDark ? (
                  <Sun className="w-5 h-5 text-amber-500" strokeWidth={1.75} />
                ) : (
                  <Moon className="w-5 h-5 text-indigo-500" strokeWidth={1.75} />
                )
              }
              label={isDark ? t("header.toggleThemeLight") : t("header.toggleThemeDark")}
              size="lg"
              iconStrokeWidth={1.75}
              onClick={onToggleThemeMode}
            />
          )}

          {/* 3. Direkter Button: Export & Kompilieren */}
          {onOpenCompile && (
            <IconButton
              icon={Download}
              label={t("header.compile")}
              shortcut="Strg+Umschalt+E"
              size="lg"
              iconStrokeWidth={1.75}
              onClick={onOpenCompile}
            />
          )}

          {/* 4. Direkter Button: Einstellungen */}
          {onOpenSettings && (
            <IconButton
              icon={Settings}
              label={t("header.settings")}
              shortcut="Strg+,"
              size="lg"
              iconStrokeWidth={1.75}
              onClick={onOpenSettings}
            />
          )}

          {/* 5. Direkter Button: Hilfe */}
          {onOpenHelp && (
            <IconButton
              icon={HelpCircle}
              label={t("header.help", "Hilfe & Dokumentation (F1)")}
              shortcut="F1"
              size="lg"
              iconStrokeWidth={1.75}
              onClick={onOpenHelp}
            />
          )}

          {/* 6. Overflow-Menü "⋯" für alle übrigen Funktionen */}
          <div className="relative" ref={overflowRef}>
            <IconButton
              icon={MoreHorizontal}
              label={t("header.moreActions")}
              size="lg"
              iconStrokeWidth={1.75}
              active={isOverflowOpen}
              onClick={() => setIsOverflowOpen((prev) => !prev)}
            />

            {/* Dropdown-Panel */}
            {isOverflowOpen && (
              <div
                role="menu"
                aria-label={t("header.moreActions")}
                className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                {onOpenCommandCenter && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenCommandCenter();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Command className="w-4 h-4 text-indigo-500" />
                      <span>{t("header.commandCenter")}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">Strg+K</span>
                  </button>
                )}

                {onPrint && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onPrint();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Printer className="w-4 h-4 text-indigo-500" />
                      <span>{t("header.printStudio")}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">Strg+P</span>
                  </button>
                )}

                {onOpenSnapshot && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenSnapshot();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Camera className="w-4 h-4 text-sky-500" />
                      <span>{t("header.snapshots")}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">Strg+5</span>
                  </button>
                )}

                {onOpenStats && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenStats();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <TrendingUp className="w-4 h-4 text-amber-500" />
                      <span>{t("header.stats")}</span>
                    </div>
                  </button>
                )}

                {onOpenRoyalty && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenRoyalty();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Coins className="w-4 h-4 text-emerald-500" />
                      <span>{t("header.royalty")}</span>
                    </div>
                  </button>
                )}

                {onOpenCover && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenCover();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <BookMarked className="w-4 h-4 text-purple-500" />
                      <span>{t("header.cover")}</span>
                    </div>
                  </button>
                )}

                {onOpenDictionaryManager && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenDictionaryManager();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <BookA className="w-4 h-4 text-indigo-500" />
                      <span>{t("menu.dictionaryManager", "Dictionary Manager")}</span>
                    </div>
                  </button>
                )}

                {onOpenHelp && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsOverflowOpen(false);
                      onOpenHelp();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <HelpCircle className="w-4 h-4 text-amber-500" />
                      <span>{t("menu.guide", "Dokumentation & Leitfaden")}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">F1</span>
                  </button>
                )}

                {onOpenThemeModal && (
                  <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsOverflowOpen(false);
                        onOpenThemeModal();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Palette className="w-4 h-4 text-indigo-500" />
                        <span>{t("header.themes")}</span>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
