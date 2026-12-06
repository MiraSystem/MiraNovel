import React from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, Type } from "lucide-react";
import { ThemeSelector } from "../theme/ThemeSelector";
import { AppSettings } from "../../types/settings";

interface Props {
  currentTheme: string;
  onSelectTheme: (themeId: string) => void;
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export const AppearanceTab: React.FC<Props> = ({
  currentTheme,
  onSelectTheme,
  settings,
  onUpdate,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6 max-w-xl">
      {/* 1. Theme-Auswahl via geteilter ThemeSelector-Komponente */}
      <ThemeSelector
        currentTheme={currentTheme}
        onSelectTheme={onSelectTheme}
        showPreviewText={true}
      />

      {/* 2. Schreib- und Fokusmodi */}
      <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 mb-1 flex items-center gap-2">
          <Type className="w-4 h-4 text-amber-500" />
          <span>{t("settings.appearance.writingModes", "Schreib- & Fokusmodi")}</span>
        </h3>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 cursor-pointer">
          <div>
            <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs">
              {t("settings.appearance.typewriterMode", "Schreibmaschinen-Modus")}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-neutral-500">
              {t(
                "settings.appearance.typewriterModeDesc",
                "Hält die aktuelle Zeile stets vertikal zentriert im Schreibfeld wie auf einer echten Schreibmaschine."
              )}
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.typewriterMode}
            onChange={(e) => onUpdate({ typewriterMode: e.target.checked })}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 cursor-pointer">
          <div>
            <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{t("settings.appearance.focusDimming", "Absatz-Fokusdimmung")}</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-neutral-500">
              {t(
                "settings.appearance.focusDimmingDesc",
                "Dunkelt vorherige und nachfolgende Absätze ab, um den Fokus ganz auf den aktuellen Satz zu lenken."
              )}
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.focusDimming}
            onChange={(e) => onUpdate({ focusDimming: e.target.checked })}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
};
