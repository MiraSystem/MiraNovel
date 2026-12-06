import React from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

interface WordChipListProps {
  words: string[];
  onRemove: (word: string) => void;
  emptyText: string;
  className?: string;
  chipClassName?: string;
}

/** Liste entfernbarer Wort-Chips (Wörterbuch, ignorierte Wörter, Füllwörter). */
export const WordChipList: React.FC<WordChipListProps> = ({ words, onRemove, emptyText, className, chipClassName }) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      {words.length === 0 ? (
        <div className="text-slate-400 dark:text-neutral-500 text-center py-3 text-[11px] italic">{emptyText}</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {words.map((word) => (
            <span
              key={word}
              className={
                chipClassName ??
                "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-300"
              }
            >
              <span>{word}</span>
              <button
                type="button"
                onClick={() => onRemove(word)}
                aria-label={`${t("common.remove", "Entfernen")}: ${word}`}
                className="hover:text-red-500 text-slate-400 cursor-pointer ml-0.5"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
