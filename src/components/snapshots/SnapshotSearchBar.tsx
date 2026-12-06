import React from "react";
import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";

interface SnapshotSearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export const SnapshotSearchBar: React.FC<SnapshotSearchBarProps> = ({ value, onChange }) => {
  const { t } = useTranslation();
  const placeholder = t("snapshots.searchPlaceholder", "In Snapshots suchen...");

  return (
    <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 shrink-0">
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none shrink-0" />
        <input
          type="text"
          placeholder={placeholder}
          aria-label={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-8 pr-7 py-1 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-1.5 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label={t("common.clearFilter", "Filter zurücksetzen")}
            title={t("common.clearFilter", "Filter zurücksetzen")}
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
