import React from "react";
import { useTranslation } from "react-i18next";
import { Filter } from "lucide-react";
import { AppSettings } from "../../types/settings";

type Rules = NonNullable<AppSettings["spellcheckRules"]>;

interface SpellRulesProps {
  rules: Rules;
  onChange: (patch: Partial<Rules>) => void;
}

const RULES: { key: keyof Rules; i18nKey: string; fallback: string }[] = [
  { key: "ignoreAllCaps", i18nKey: "settings.spell.ruleCaps", fallback: "Wörter in reinen GROSSBUCHSTABEN / Akronyme ignorieren (z. B. NASA, ISBN)" },
  { key: "ignoreWithNumbers", i18nKey: "settings.spell.ruleNumbers", fallback: "Wörter mit Ziffern ignorieren (z. B. Agent007, Apollo11, X12)" },
  { key: "ignoreUrls", i18nKey: "settings.spell.ruleUrls", fallback: "Internet-URLs, Dateipfade und E-Mail-Adressen ignorieren" },
];

export const SpellRules: React.FC<SpellRulesProps> = ({ rules, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
      <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5 uppercase tracking-wider">
        <Filter className="w-3.5 h-3.5 text-amber-500" />
        <span>{t("settings.spell.rulesTitle", "Individuelle Ausschlussregeln")}</span>
      </h4>
      <p className="text-[11px] text-slate-500 dark:text-neutral-400">
        {t("settings.spell.rulesDesc", "Muster und Wortarten, die von der Rechtschreibprüfung ignoriert werden sollen.")}
      </p>
      <div className="space-y-2">
        {RULES.map((rule) => (
          <label
            key={rule.key}
            className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 cursor-pointer text-xs"
          >
            <span className="text-slate-700 dark:text-neutral-300">{t(rule.i18nKey, rule.fallback)}</span>
            <input
              type="checkbox"
              checked={rules[rule.key] ?? true}
              onChange={(e) => onChange({ [rule.key]: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded shrink-0"
            />
          </label>
        ))}
      </div>
    </div>
  );
};
