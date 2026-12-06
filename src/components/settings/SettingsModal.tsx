import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Settings,
  X,
  Sliders,
  Palette,
  Bot,
  Sparkles,
  CheckCheck,
  BookA,
  BookCheck,
  Archive,
} from "lucide-react";
import { SettingsTabId, AppSettings } from "../../types/settings";
import { Project } from "../../types/project";
import { GeneralTab } from "./GeneralTab";
import { AppearanceTab } from "./AppearanceTab";
import { AiTab } from "./AiTab";
import { StyleTab } from "./StyleTab";
import { SpellTab } from "./SpellTab";
import { DictionaryTab } from "./DictionaryTab";
import { LektoratTab } from "./LektoratTab";
import { BackupTab } from "./BackupTab";
import { useDialogFocus } from "./useDialogFocus";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: string;
  onSelectTheme: (themeId: string) => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  project: Project | null;
  projectPath: string | null;
  onUpdateProject?: (patch: Partial<Project>) => Promise<void> | void;
  onOpenHelp?: (topicId?: string) => void;
}

const TAB_FALLBACK_LABELS: Record<SettingsTabId, string> = {
  general: "Allgemein",
  appearance: "Darstellung",
  ai: "KI-Assistent",
  style: "Stil",
  spell: "Rechtschreibung",
  dict: "Wörterbuch",
  lektorat: "Lektorat",
  backup: "Datensicherung",
};

const TABS: { id: SettingsTabId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "general", icon: Sliders },
  { id: "appearance", icon: Palette },
  { id: "ai", icon: Bot },
  { id: "style", icon: Sparkles },
  { id: "spell", icon: CheckCheck },
  { id: "dict", icon: BookA },
  { id: "lektorat", icon: BookCheck },
  { id: "backup", icon: Archive },
];

export const SettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentTheme,
  onSelectTheme,
  settings,
  onUpdateSettings,
  project,
  projectPath,
  onUpdateProject,
  onOpenHelp,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
  const modalRef = useRef<HTMLDivElement>(null);

  useDialogFocus(isOpen, modalRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700/80 rounded-2xl shadow-2xl w-full max-w-4xl h-[92vh] sm:h-[84vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between bg-slate-50 dark:bg-neutral-950/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 id="settings-dialog-title" className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                {t("settings.title", "Einstellungen")}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 hidden sm:block">
                {t("settings.subtitle", "Globale Konfiguration, Stilanalyse, Wörterbücher & Datensicherung")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-100 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content container (Responsive: horizontal tabs on small screens, sidebar on sm+) */}
        <div className="flex-1 flex flex-col sm:flex-row overflow-hidden">
          {/* Tabs Sidebar */}
          <div role="tablist" aria-orientation="vertical" className="select-none sm:w-52 w-full bg-slate-50 dark:bg-neutral-950/50 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-neutral-800 p-2 shrink-0 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition cursor-pointer shrink-0 whitespace-nowrap sm:whitespace-normal ${
                    isActive
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold border border-amber-500/30 shadow-2xs"
                      : "text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:bg-slate-200/50 dark:hover:bg-neutral-800/60"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? "text-amber-500" : "text-slate-400 dark:text-neutral-400"
                    }`}
                  />
                  <span>{t(`settings.tabs.${tab.id}`, TAB_FALLBACK_LABELS[tab.id])}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div role="tabpanel" className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs text-slate-700 dark:text-neutral-300">
            {activeTab === "general" && (
              <GeneralTab
                settings={settings}
                onUpdate={onUpdateSettings}
                project={project}
                onUpdateProject={onUpdateProject}
              />
            )}
            {activeTab === "appearance" && (
              <AppearanceTab
                currentTheme={currentTheme}
                onSelectTheme={onSelectTheme}
                settings={settings}
                onUpdate={onUpdateSettings}
              />
            )}
            {activeTab === "ai" && <AiTab settings={settings} onUpdate={onUpdateSettings} />}
            {activeTab === "style" && <StyleTab settings={settings} onUpdate={onUpdateSettings} />}
            {activeTab === "spell" && <SpellTab settings={settings} onUpdate={onUpdateSettings} />}
            {activeTab === "dict" && <DictionaryTab settings={settings} onUpdate={onUpdateSettings} />}
            {activeTab === "lektorat" && <LektoratTab onOpenHelp={onOpenHelp} />}
            {activeTab === "backup" && (
              <BackupTab
                project={project}
                projectPath={projectPath}
                onUpdateProject={onUpdateProject}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950/50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-neutral-950 font-semibold text-xs transition cursor-pointer shadow-xs"
          >
            {t("settings.done", "Fertig")}
          </button>
        </div>
      </div>
    </div>
  );
};
