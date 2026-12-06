import React from "react";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";
import { PrintPreset, PrintScope, PrintSettings } from "../../types/print";
import { PrintPresetPicker } from "./PrintPresetPicker";
import { PrintProfilesBox } from "./PrintProfilesBox";
import { PrintTypographySection } from "./PrintTypographySection";
import { PrintMarginsSection } from "./PrintMarginsSection";
import { PrintOptionsSection } from "./PrintOptionsSection";
import { SECTION_TITLE, SELECT, UpdatePrintSetting } from "./printPanelStyles";

interface PrintSettingsPanelProps {
  settings: PrintSettings;
  onChangeSettings: (updated: PrintSettings) => void;
  onApplyPreset: (preset: PrintPreset) => void;
  nodesCount: number;
}

export const PrintSettingsPanel: React.FC<PrintSettingsPanelProps> = ({ settings, onChangeSettings, onApplyPreset, nodesCount }) => {
  const { t } = useTranslation();

  const update: UpdatePrintSetting = (key, value) => onChangeSettings({ ...settings, [key]: value });

  // Ein Profil legt das Layout fest, nicht WAS gedruckt wird. Der Druckbereich bleibt erhalten.
  const loadProfile = (profileSettings: PrintSettings) => onChangeSettings({ ...profileSettings, scope: settings.scope });

  return (
    <div className="w-80 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300 shrink-0">
      <PrintPresetPicker active={settings.preset} onApply={onApplyPreset} />
      <PrintProfilesBox settings={settings} onLoad={loadProfile} />

      <label className="block">
        <span className={`${SECTION_TITLE} mb-1.5`}>
          <FileText className="w-3.5 h-3.5 text-indigo-500" />
          <span>
            {t("print.scopeTitle", "Druckbereich")} ({nodesCount} {t("print.textsCount", "Texte")})
          </span>
        </span>
        <select value={settings.scope} onChange={(e) => update("scope", e.target.value as PrintScope)} className={SELECT}>
          <option value="manuscript">{t("print.scopeManuscript", "Gesamtes Manuskript")}</option>
          <option value="current_chapter">{t("print.scopeChapter", "Aktuelles Kapitel")}</option>
          <option value="current_scene">{t("print.scopeScene", "Aktive Szene")}</option>
        </select>
      </label>

      <PrintTypographySection settings={settings} update={update} />
      <PrintMarginsSection margins={settings.marginsMm} onChange={(marginsMm) => update("marginsMm", marginsMm)} />
      <PrintOptionsSection settings={settings} update={update} />
    </div>
  );
};
