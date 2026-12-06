import React from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { AddWordInput } from "./AddWordInput";
import { WordChipList } from "./WordChipList";

interface IgnoredWordsSectionProps {
  words: string[];
  onChange: (words: string[]) => void;
}

export const IgnoredWordsSection: React.FC<IgnoredWordsSectionProps> = ({ words, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 uppercase tracking-wider">
          {t("settings.spell.ignoredWordsTitle", "Ignorierte Wörter")}
        </h4>
        {words.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] text-rose-500 hover:text-rose-600 flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>{t("common.clearAll", "Alle leeren")}</span>
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-neutral-400">
        {t(
          "settings.spell.ignoredWordsDesc",
          "Begriffe, die du im Text per „Ignorieren“ markiert hast. Sie bleiben gespeichert, bis du sie hier entfernst.",
        )}
      </p>
      <AddWordInput
        existing={words}
        onAdd={(word) => onChange([...words, word])}
        placeholder={t("settings.spell.addIgnoredPlaceholder", "Wort zur Ignorieren-Liste hinzufügen...")}
      />
      <WordChipList
        words={words}
        onRemove={(word) => onChange(words.filter((w) => w !== word))}
        emptyText={t("settings.spell.noIgnoredWords", "Keine ignorierten Wörter vorhanden.")}
        className="p-2.5 rounded-lg bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 min-h-[60px] max-h-[120px] overflow-y-auto"
      />
    </div>
  );
};
