import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Type } from "lucide-react";
import { PrintSettings } from "../../types/print";
import { projectApi } from "../../api/projectApi";
import { DEFAULT_SYSTEM_FONTS } from "../../utils/fontUtils";
import { NumberField } from "./NumberField";
import { isFontStack } from "./printPageGeometry";
import { SECTION_TITLE, SMALL_LABEL, UpdatePrintSetting } from "./printPanelStyles";

interface PrintTypographySectionProps {
  settings: PrintSettings;
  update: UpdatePrintSetting;
}

const SMALL_SELECT =
  "w-full p-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200";

export const PrintTypographySection: React.FC<PrintTypographySectionProps> = ({ settings, update }) => {
  const { t } = useTranslation();
  const [systemFonts, setSystemFonts] = useState<string[]>(DEFAULT_SYSTEM_FONTS);

  useEffect(() => {
    let active = true;
    projectApi
      .getSystemFonts()
      .then((fonts) => {
        if (active && fonts?.length) setSystemFonts(fonts);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Ist die gespeicherte Schrift nicht installiert, zeigte das Feld vorher eine falsche Schrift an.
  const fontOptions = settings.fontFamily && !systemFonts.includes(settings.fontFamily)
    ? [settings.fontFamily, ...systemFonts]
    : systemFonts;
  const custom = settings.customPageSizeMm ?? { width: 148, height: 210 };

  return (
    <div className="space-y-2">
      <div className={SECTION_TITLE}>
        <Type className="w-3.5 h-3.5 text-indigo-500" />
        <span>{t("print.typographyAndPaper", "Schrift & Format")}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className={SMALL_LABEL}>{t("print.pageSize", "Format")}</span>
          <select
            value={settings.pageSize}
            onChange={(e) => update("pageSize", e.target.value as PrintSettings["pageSize"])}
            className={SMALL_SELECT}
          >
            <option value="A4">DIN A4 (210 × 297 mm)</option>
            <option value="A5">DIN A5 (148 × 210 mm)</option>
            <option value="B5">DIN B5 (176 × 250 mm)</option>
            <option value="Letter">US-Letter (8,5 × 11")</option>
            <option value="Custom">{t("print.formatCustom", "Benutzerdefiniert")}</option>
          </select>
        </label>
        <label>
          <span className={SMALL_LABEL}>{t("print.fontFamily", "Schriftart")}</span>
          <select value={settings.fontFamily} onChange={(e) => update("fontFamily", e.target.value)} className={`${SMALL_SELECT} truncate`}>
            {fontOptions.map((font) => (
              <option key={font} value={font}>
                {systemFonts.includes(font) || isFontStack(font) ? font : `${font} (${t("print.fontMissing", "nicht installiert")})`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {settings.pageSize === "Custom" && (
        <div className="grid grid-cols-2 gap-2 p-2 rounded bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50">
          <NumberField
            label={t("print.customWidth", "Breite (mm)")}
            value={custom.width}
            min={100}
            max={300}
            onCommit={(width) => update("customPageSizeMm", { ...custom, width })}
          />
          <NumberField
            label={t("print.customHeight", "Höhe (mm)")}
            value={custom.height}
            min={140}
            max={400}
            onCommit={(height) => update("customPageSizeMm", { ...custom, height })}
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className={SMALL_LABEL}>
            {t("print.fontSize", "Schriftgröße")} ({settings.fontSizePt} pt)
          </span>
          <input
            type="range"
            min={8}
            max={16}
            step={0.5}
            value={settings.fontSizePt}
            onChange={(e) => update("fontSizePt", Number.parseFloat(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </label>
        <label>
          <span className={SMALL_LABEL}>
            {t("print.lineHeight", "Zeilenabstand")} ({settings.lineHeight.toFixed(1)})
          </span>
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.1}
            value={settings.lineHeight}
            onChange={(e) => update("lineHeight", Math.round(Number.parseFloat(e.target.value) * 10) / 10)}
            className="w-full accent-indigo-600"
          />
        </label>
      </div>
    </div>
  );
};
