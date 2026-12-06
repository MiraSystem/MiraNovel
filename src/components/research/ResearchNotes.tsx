import React, { useId } from "react";
import { useTranslation } from "react-i18next";

interface ResearchNotesProps {
  body: string;
  onChangeBody: (newBody: string) => void;
}

export const ResearchNotes: React.FC<ResearchNotesProps> = ({ body, onChangeBody }) => {
  const { t } = useTranslation();
  const id = useId();

  return (
    <div className="space-y-2 h-full flex flex-col">
      <label htmlFor={id} className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
        {t("entities.researchNotesLabel", "Ausführliche Recherche-Dokumentation & Exzerpte")}
      </label>
      <textarea
        id={id}
        rows={16}
        value={body}
        onChange={(e) => onChangeBody(e.target.value)}
        placeholder={t(
          "entities.researchNotesPlaceholder",
          "Füge hier Zitate, Notizen, historische Zeitstrahlen oder Materialsammlungen ein...",
        )}
        className="flex-1 w-full text-sm font-serif leading-relaxed p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none resize-none"
      />
    </div>
  );
};
