import React from "react";

interface LanguageCardGridProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  isSelected: (item: T) => boolean;
  onSelect: (item: T) => void;
  renderContent: (item: T) => React.ReactNode;
  accent: "amber" | "indigo";
  buttonClassName?: string;
}

const ACCENT = {
  amber: "bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300 font-semibold shadow-xs",
  indigo: "bg-indigo-500/15 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs",
};

/** Raster aus Auswahlkarten (UI-Sprache, Manuskriptsprache, Anführungszeichen). */
export function LanguageCardGrid<T>({
  items,
  getKey,
  isSelected,
  onSelect,
  renderContent,
  accent,
  buttonClassName = "p-2.5 rounded-xl border font-medium transition text-xs cursor-pointer",
}: LanguageCardGridProps<T>) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-xl pt-1">
      {items.map((item) => {
        const selected = isSelected(item);
        return (
          <button
            key={getKey(item)}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(item)}
            className={`${buttonClassName} ${
              selected
                ? ACCENT[accent]
                : "bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-400 hover:border-slate-300 dark:hover:border-neutral-700"
            }`}
          >
            {renderContent(item)}
          </button>
        );
      })}
    </div>
  );
}
