import React from "react";
import { useTranslation } from "react-i18next";
import { Stamp } from "lucide-react";
import { PrintSettings, SceneBreakStyle } from "../../types/print";
import { SECTION_TITLE, SELECT, UpdatePrintSetting } from "./printPanelStyles";

interface PrintOptionsSectionProps {
  settings: PrintSettings;
  update: UpdatePrintSetting;
}

// Wert = gedruckter Text. Vorher stand "REZENSIONSEXEMPLAR" in der Liste, gedruckt wurde aber "REZENSION".
const WATERMARKS = ["ENTWURF", "VERTRAULICH", "REZENSIONSEXEMPLAR", "LEKTORAT"];

type BoolKey = "includeHeader" | "includeFooter" | "lineNumbers" | "includeMetadata";
const CHECKBOXES: { key: BoolKey; i18nKey: string; fallback: string }[] = [
  { key: "includeHeader", i18nKey: "print.includeHeader", fallback: "Kopfzeile drucken" },
  { key: "includeFooter", i18nKey: "print.includeFooter", fallback: "Fußzeile (Paginierung)" },
  { key: "lineNumbers", i18nKey: "print.paragraphNumbers", fallback: "Absatznummern (Korrektur)" },
  { key: "includeMetadata", i18nKey: "print.includeMetadata", fallback: "Synopsis & Notizen mitdrucken" },
];

export const PrintOptionsSection: React.FC<PrintOptionsSectionProps> = ({ settings, update }) => {
  const { t } = useTranslation();
  // Alte Einstellungen mit "REZENSION" weiterhin anzeigen können.
  const watermarkOptions = settings.watermarkText && !WATERMARKS.includes(settings.watermarkText)
    ? [settings.watermarkText, ...WATERMARKS]
    : WATERMARKS;

  return (
    <>
      <label className="block">
        <span className="block font-semibold text-slate-900 dark:text-slate-100 mb-1">{t("print.sceneBreak", "Szenentrenner")}</span>
        <select value={settings.sceneBreak} onChange={(e) => update("sceneBreak", e.target.value as SceneBreakStyle)} className={SELECT}>
          <option value="blank">{t("print.sceneBreakBlank", "Leerzeile (Standard)")}</option>
          <option value="asterisks">{t("print.sceneBreakAsterisks", "Asterismus (* * *)")}</option>
          <option value="ornament">{t("print.sceneBreakOrnament", "Ornament (✦ ✦ ✦)")}</option>
          <option value="numbered">{t("print.sceneBreakNumbered", "Szenennummer (~ 1 ~)")}</option>
        </select>
      </label>

      <label className="block">
        <span className={`${SECTION_TITLE} mb-1`}>
          <Stamp className="w-3.5 h-3.5 text-indigo-500" />
          <span>{t("print.watermark", "Wasserzeichen")}</span>
        </span>
        <select value={settings.watermarkText} onChange={(e) => update("watermarkText", e.target.value)} className={SELECT}>
          <option value="">{t("print.watermarkNone", "(Kein Wasserzeichen)")}</option>
          {watermarkOptions.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        {CHECKBOXES.map((c) => (
          <label key={c.key} className="flex items-center gap-2 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={settings[c.key]}
              onChange={(e) => update(c.key, e.target.checked)}
              className="rounded text-indigo-600"
            />
            <span>{t(c.i18nKey, c.fallback)}</span>
          </label>
        ))}
      </div>
    </>
  );
};
