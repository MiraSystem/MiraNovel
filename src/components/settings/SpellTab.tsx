import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCheck, ShieldCheck } from "lucide-react";
import { AppSettings } from "../../types/settings";
import { activeManuscriptLanguage, getAuthorWords } from "./authorDictionary";
import { SettingToggle } from "./SettingToggle";
import { SpellEngineCard } from "./SpellEngineCard";
import { SpellRules } from "./SpellRules";
import { IgnoredWordsSection } from "./IgnoredWordsSection";

interface Props {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

const DEFAULT_RULES = { ignoreAllCaps: true, ignoreWithNumbers: true, ignoreUrls: true };

export const SpellTab: React.FC<Props> = ({ settings, onUpdate }) => {
  const { t } = useTranslation();
  const rules = { ...DEFAULT_RULES, ...settings.spellcheckRules };
  const language = activeManuscriptLanguage(settings);
  // Vorher wurden altes und neues Wörterbuch addiert und damit doppelt gezählt.
  const authorWordCount = getAuthorWords(settings, language).length;

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <CheckCheck className="w-4 h-4 text-emerald-500" />
            <span>{t("settings.spell.title", "Rechtschreibprüfung & Korrektur-Engine")}</span>
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3 h-3" />
            <span>{t("settings.spell.offlineBadge", "100% Offline & Privat")}</span>
          </span>
        </div>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-4">
          {t(
            "settings.spell.desc",
            "Echtzeitprüfung für Tipp- und Rechtschreibfehler direkt im Schreibeditor ohne Datenübertragung ins Internet.",
          )}
        </p>

        <SpellEngineCard language={language} authorWordCount={authorWordCount} />

        <div className="space-y-3">
          <SettingToggle
            title={t("settings.spell.enable", "Rechtschreibprüfung aktivieren")}
            description={t("settings.spell.enableDesc", "Hebt unbekannte und fehlerhafte Wörter mit einer roten Wellenlinie hervor.")}
            checked={settings.spellcheckEnabled}
            onChange={(v) => onUpdate({ spellcheckEnabled: v })}
          />
          <SettingToggle
            title={t("settings.spell.auto", "Automatische Korrekturvorschläge im Kontextmenü")}
            description={t("settings.spell.autoDesc", "Zeigt beim Rechtsklick auf ein markiertes Wort treffende Ersatzvorschläge an.")}
            checked={settings.spellcheckAuto}
            disabled={!settings.spellcheckEnabled}
            onChange={(v) => onUpdate({ spellcheckAuto: v })}
          />
        </div>
      </div>

      <SpellRules rules={rules} onChange={(patch) => onUpdate({ spellcheckRules: { ...rules, ...patch } })} />

      <IgnoredWordsSection words={settings.ignoredWords ?? []} onChange={(ignoredWords) => onUpdate({ ignoredWords })} />
    </div>
  );
};
