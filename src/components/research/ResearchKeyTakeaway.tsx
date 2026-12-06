import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";

interface ResearchKeyTakeawayProps {
  value?: string;
  onChange: (value: string) => void;
}

export const ResearchKeyTakeaway: React.FC<ResearchKeyTakeawayProps> = ({ value, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="p-4 rounded-xl border border-sky-100 dark:border-sky-950/60 bg-sky-50/30 dark:bg-sky-950/20 space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
        <CheckCircle2 className="w-3.5 h-3.5" /> {t("entities.keyTakeaway", "Kernaussage & Hauptbezug zum Manuskript")}
      </h4>
      <textarea
        rows={3}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t(
          "entities.keyTakeawayPlaceholder",
          "Welche Erkenntnis aus dieser Quelle ist zentral für die Handlung oder Figuren?",
        )}
        className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
      />
    </div>
  );
};
