import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ViewMode } from "../types/viewMode";
import {
  FileText,
  BookOpen,
  LayoutGrid,
  List,
  Bookmark,
  Calendar,
  BrainCircuit,
  Network,
} from "lucide-react";

interface ViewModeTabsProps {
  currentMode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
}

interface ViewTabConfig {
  id: ViewMode;
  icon: React.ComponentType<{ className?: string }>;
  labelKey: string;
  defaultLabel: string;
  iconColor?: string;
}

export const ENABLE_ATLAS_FEATURE = false;

const ALL_VIEW_TABS: ViewTabConfig[] = [
  { id: "editor", icon: FileText, labelKey: "views.editor", defaultLabel: "Editor" },
  { id: "composite", icon: BookOpen, labelKey: "views.composite", defaultLabel: "Verbund" },
  { id: "corkboard", icon: LayoutGrid, labelKey: "views.corkboard", defaultLabel: "Pinnwand" },
  { id: "outliner", icon: List, labelKey: "views.outliner", defaultLabel: "Gliederung" },
  { id: "codex", icon: Bookmark, labelKey: "views.codex", defaultLabel: "Codex" },
  {
    id: "atlas",
    icon: Network,
    labelKey: "views.atlas",
    defaultLabel: "Atlas",
    iconColor: "text-amber-500",
  },
  { id: "timeline", icon: Calendar, labelKey: "views.timeline", defaultLabel: "Zeitachse" },
  {
    id: "intelligence",
    icon: BrainCircuit,
    labelKey: "views.sceneIntelligence",
    defaultLabel: "Intelligenz",
    iconColor: "text-purple-500",
  },
];

const VIEW_TABS: ViewTabConfig[] = ENABLE_ATLAS_FEATURE
  ? ALL_VIEW_TABS
  : ALL_VIEW_TABS.filter((tab) => tab.id !== "atlas");

export const ViewModeTabs: React.FC<ViewModeTabsProps> = ({ currentMode, onChangeMode }) => {
  const { t } = useTranslation();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % VIEW_TABS.length;
      onChangeMode(VIEW_TABS[nextIndex].id);
      focusTab(nextIndex);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex = (index - 1 + VIEW_TABS.length) % VIEW_TABS.length;
      onChangeMode(VIEW_TABS[prevIndex].id);
      focusTab(prevIndex);
    } else if (e.key === "Home") {
      e.preventDefault();
      onChangeMode(VIEW_TABS[0].id);
      focusTab(0);
    } else if (e.key === "End") {
      e.preventDefault();
      onChangeMode(VIEW_TABS[VIEW_TABS.length - 1].id);
      focusTab(VIEW_TABS.length - 1);
    }
  };

  const focusTab = (index: number) => {
    const buttons = tabsContainerRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (buttons && buttons[index]) {
      buttons[index].focus();
    }
  };

  return (
    <div
      ref={tabsContainerRef}
      role="tablist"
      aria-label={t("views.switcher", "Ansichten wechseln")}
      className="flex items-center gap-0.5 bg-[var(--mn-surface)] border border-[var(--mn-border)] p-0.5 rounded-md select-none overflow-x-auto max-w-full"
    >
      {VIEW_TABS.map((tab, index) => {
        const Icon = tab.icon;
        const isSelected = currentMode === tab.id;
        const label = t(tab.labelKey, tab.defaultLabel);

        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChangeMode(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-1 focus:ring-[var(--mn-accent)] ${
              isSelected
                ? "bg-[var(--mn-elevated)] text-[var(--mn-accent)] shadow-xs"
                : "text-[var(--mn-text-400)] hover:text-[var(--mn-text-100)] hover:bg-[var(--mn-hover)]"
            }`}
            title={label}
          >
            <Icon className={`w-3.5 h-3.5 shrink-0 ${tab.iconColor || ""}`} />
            <span className="hidden xl:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
};
