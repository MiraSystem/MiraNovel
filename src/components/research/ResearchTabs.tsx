import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, FileText } from "lucide-react";
import { ResearchTab } from "./researchOptions";

interface ResearchTabsProps {
  activeTab: ResearchTab;
  onChange: (tab: ResearchTab) => void;
}

const tabClass = (active: boolean) =>
  `px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
    active
      ? "bg-sky-600 text-white shadow-sm"
      : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
  }`;

export const ResearchTabs: React.FC<ResearchTabsProps> = ({ activeTab, onChange }) => {
  const { t } = useTranslation();

  return (
    <div role="tablist" className="w-full flex gap-2 mt-6">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "source"}
        onClick={() => onChange("source")}
        className={tabClass(activeTab === "source")}
      >
        <BookOpen className="w-3.5 h-3.5" /> {t("entities.researchTabs.sources", "Quellenangaben")}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "notes"}
        onClick={() => onChange("notes")}
        className={tabClass(activeTab === "notes")}
      >
        <FileText className="w-3.5 h-3.5" /> {t("entities.researchTabs.notes", "Recherche-Notizen")}
      </button>
    </div>
  );
};
