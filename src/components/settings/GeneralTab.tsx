import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Quote, Monitor, CheckCircle2, Target } from "lucide-react";
import { AppSettings } from "../../types/settings";
import { Project } from "../../types/project";
import {
  AVAILABLE_UI_LANGUAGES,
  DEFAULT_MANUSCRIPT_LANGUAGE,
  MANUSCRIPT_LANGUAGES,
  SMART_QUOTES,
  findManuscriptLanguage,
} from "./settingsLanguages";
import { LanguageCardGrid } from "./LanguageCardGrid";
import { SettingsSection } from "./SettingsSection";
import { SettingToggle } from "./SettingToggle";

// Rückwärtskompatibel: andere Dateien importieren die Listen bisher aus GeneralTab.
export { AVAILABLE_UI_LANGUAGES, MANUSCRIPT_LANGUAGES } from "./settingsLanguages";

interface Props {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
  project?: Project | null;
  onUpdateProject?: (patch: Partial<Project>) => Promise<void> | void;
}

const BADGE = "text-[10px] px-2 py-0.5 rounded-full font-mono font-medium border flex items-center gap-1";

export const GeneralTab: React.FC<Props> = ({ settings, onUpdate, project, onUpdateProject }) => {
  const { t, i18n } = useTranslation();

  const currentUiLang = settings.uiLanguage || i18n.language || "de";
  const rawManuscriptLang = settings.manuscriptLanguage || settings.projectLanguage || DEFAULT_MANUSCRIPT_LANGUAGE;
  const currentManuscript = findManuscriptLanguage(rawManuscriptLang);
  const currentManuscriptCode = currentManuscript?.code ?? rawManuscriptLang;

  const handleUiLanguage = async (code: string) => {
    const validCode = AVAILABLE_UI_LANGUAGES.some((l) => l.code === code) ? code : "de";
    await i18n.changeLanguage(validCode);
    if (typeof localStorage !== "undefined") localStorage.setItem("mira_novel_lang", validCode);
    onUpdate({ uiLanguage: validCode });
  };

  const handleManuscriptLanguage = (code: string) => {
    const selected = findManuscriptLanguage(code);
    const patch: Partial<AppSettings> = {
      manuscriptLanguage: code,
      projectLanguage: selected ? selected.baseCode : code.split("-")[0],
    };
    // Anführungszeichen mitwechseln, solange der Nutzer sie nicht bewusst anders gewählt hat.
    const previousDefault = currentManuscript?.quoteId;
    if (selected && (!settings.smartQuotes || settings.smartQuotes === previousDefault)) {
      patch.smartQuotes = selected.quoteId;
    }
    onUpdate(patch);
  };

  return (
    <div className="space-y-6">
      <SettingsSection
        icon={<Monitor className="w-4 h-4 text-amber-500" />}
        title={t("settings.general.uiLanguage", "Sprache der Benutzeroberfläche (UI)")}
        description={t(
          "settings.general.uiLanguageDesc",
          "Bestimmt die Menütexte, Tastenkombinationen, Fehlermeldungen und Dialoge in MiraNovel.",
        )}
        badge={
          <span className={`${BADGE} bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20`}>
            <CheckCircle2 className="w-3 h-3" />
            <span>
              {t("settings.general.languagesAvailable", "{{count}} Sprachen verfügbar", {
                count: AVAILABLE_UI_LANGUAGES.length,
              })}
            </span>
          </span>
        }
      >
        <LanguageCardGrid
          items={AVAILABLE_UI_LANGUAGES}
          accent="amber"
          getKey={(l) => l.code}
          isSelected={(l) => currentUiLang === l.code || currentUiLang.startsWith(`${l.code}-`)}
          onSelect={(l) => handleUiLanguage(l.code)}
          buttonClassName="p-2.5 rounded-xl border text-center font-medium transition text-xs cursor-pointer flex flex-col items-center justify-center"
          renderContent={(l) => (
            <>
              <span>{l.label}</span>
              <span className="text-[10px] text-slate-400 font-normal">{l.native}</span>
            </>
          )}
        />
      </SettingsSection>

      <SettingsSection
        icon={<BookOpen className="w-4 h-4 text-indigo-500" />}
        title={t("settings.general.manuscriptLanguage", "Manuskript- & Korrektursprache")}
        description={t(
          "settings.general.manuscriptLanguageDesc",
          "Steuert die Rechtschreibprüfung, Silbentrennung, Füllwortanalyse und das Wörterbuch des Romans.",
        )}
        badge={
          <span className={`${BADGE} bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20`}>
            {currentManuscriptCode}
          </span>
        }
      >
        <LanguageCardGrid
          items={MANUSCRIPT_LANGUAGES}
          accent="indigo"
          getKey={(l) => l.code}
          isSelected={(l) => currentManuscriptCode === l.code}
          onSelect={(l) => handleManuscriptLanguage(l.code)}
          buttonClassName="p-2.5 rounded-xl border text-left font-medium transition text-xs cursor-pointer flex items-center gap-2"
          renderContent={(l) => (
            <>
              <span className="text-base shrink-0">{l.flag}</span>
              <div className="truncate">
                <div className="truncate">{l.label}</div>
                <div className="text-[10px] text-slate-400 font-mono">{l.code}</div>
              </div>
            </>
          )}
        />
      </SettingsSection>

      <SettingsSection
        boxed={false}
        icon={<Quote className="w-4 h-4 text-slate-500" />}
        title={t("settings.general.smartQuotes", "Typografische Anführungszeichen (Smart Quotes)")}
        description={t(
          "settings.general.smartQuotesDesc",
          "Ersetzt beim Tippen automatisch gerade Anführungszeichen durch buchdruckkonforme Zeichen.",
        )}
      >
        <LanguageCardGrid
          items={SMART_QUOTES}
          accent="amber"
          getKey={(q) => q.id}
          isSelected={(q) => settings.smartQuotes === q.id}
          onSelect={(q) => onUpdate({ smartQuotes: q.id })}
          buttonClassName="p-3 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer"
          renderContent={(q) => (
            <>
              <div className="font-semibold text-xs">{q.label}</div>
              <div className="text-[10px] text-slate-400 mt-1">{q.sample}</div>
            </>
          )}
        />
      </SettingsSection>

      {project && onUpdateProject && (
        <SettingsSection
          icon={<Target className="w-4 h-4 text-emerald-500" />}
          title={t("settings.general.writingGoalTitle", "Schreibziel & Zeitplan")}
          description={t(
            "settings.general.writingGoalDesc",
            "Lege ein Wortziel, Tagesziel oder eine Deadline für dieses Projekt fest."
          )}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 dark:text-neutral-300 mb-1">
                {t("settings.general.targetWords", "Gesamtziel (Wörter)")}
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                defaultValue={project.settings.writingGoal?.targetWords || 0}
                onBlur={(e) => {
                  const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                  void onUpdateProject({
                    settings: {
                      ...project.settings,
                      writingGoal: {
                        ...(project.settings.writingGoal || { targetWords: 0, dailyTarget: 0, deadline: null }),
                        targetWords: val,
                      },
                    },
                  });
                }}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-700 dark:text-neutral-300 mb-1">
                {t("settings.general.dailyTarget", "Tagesziel (Wörter)")}
              </label>
              <input
                type="number"
                min="0"
                step="100"
                defaultValue={project.settings.writingGoal?.dailyTarget || 0}
                onBlur={(e) => {
                  const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                  void onUpdateProject({
                    settings: {
                      ...project.settings,
                      writingGoal: {
                        ...(project.settings.writingGoal || { targetWords: 0, dailyTarget: 0, deadline: null }),
                        dailyTarget: val,
                      },
                    },
                  });
                }}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-700 dark:text-neutral-300 mb-1">
                {t("settings.general.deadline", "Deadline")}
              </label>
              <input
                type="date"
                defaultValue={project.settings.writingGoal?.deadline || ""}
                onChange={(e) => {
                  const val = e.target.value || null;
                  void onUpdateProject({
                    settings: {
                      ...project.settings,
                      writingGoal: {
                        ...(project.settings.writingGoal || { targetWords: 0, dailyTarget: 0, deadline: null }),
                        deadline: val,
                      },
                    },
                  });
                }}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>
          </div>
        </SettingsSection>
      )}

      <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3 max-w-xl">
        <SettingToggle
          title={t("settings.general.fontScaling", "Dynamische Schriftgrößenskalierung")}
          description={t(
            "settings.general.fontScalingDesc",
            "Passt Editor-Schriftgrößen automatisch an Bildschirmauflösung und Fensterbreite an.",
          )}
          checked={settings.fontScaleWithScreen}
          onChange={(v) => onUpdate({ fontScaleWithScreen: v })}
        />
        <SettingToggle
          title={t("settings.general.chapterOverview", "Kapitelübersicht am Seitenrand")}
          description={t(
            "settings.general.chapterOverviewDesc",
            "Blendet eine diskrete Gliederungsleiste mit Szene-Markierungen am Editorrand ein.",
          )}
          checked={settings.showMarginChapterOverview}
          onChange={(v) => onUpdate({ showMarginChapterOverview: v })}
        />
      </div>
    </div>
  );
};
