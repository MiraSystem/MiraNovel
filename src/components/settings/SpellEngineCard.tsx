import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Cpu, Globe2 } from "lucide-react";

interface SpellEngineCardProps {
  language: string;
  authorWordCount: number;
}

export const SpellEngineCard: React.FC<SpellEngineCardProps> = ({ language, authorWordCount }) => {
  const { t } = useTranslation();

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-2 mb-4 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300 font-medium">
          <Cpu className="w-4 h-4 text-emerald-500" />
          <span>{t("settings.spell.engineLabel", "Aktive Prüf-Engine:")}</span>
        </div>
        <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          <span>zspell 0.5.5 (Rust Offline)</span>
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400 pt-1 border-t border-slate-200/50 dark:border-neutral-800/50">
        <span className="flex items-center gap-1.5">
          <Globe2 className="w-3.5 h-3.5 text-slate-400" />
          <span>{t("settings.spell.activeLanguage", "Korrektursprache:")}</span>
        </span>
        <span className="font-mono font-medium text-slate-800 dark:text-neutral-200">{language}</span>
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
        <span>{t("settings.spell.customDictStatus", "Zusatzwörterbuch:")}</span>
        <span className="font-mono text-slate-800 dark:text-neutral-200">
          {authorWordCount} {t("settings.spell.customWords", "Autorenwörter aktiv")}
        </span>
      </div>
    </div>
  );
};
