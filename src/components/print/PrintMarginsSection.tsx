import React from "react";
import { useTranslation } from "react-i18next";
import { Sliders } from "lucide-react";
import { PrintSettings } from "../../types/print";
import { NumberField } from "./NumberField";
import { SECTION_TITLE } from "./printPanelStyles";

type MarginKey = keyof PrintSettings["marginsMm"];

const FIELDS: { key: MarginKey; i18nKey: string; fallback: string; min: number; max: number }[] = [
  { key: "top", i18nKey: "print.marginTop", fallback: "Oben", min: 5, max: 60 },
  { key: "bottom", i18nKey: "print.marginBottom", fallback: "Unten", min: 5, max: 60 },
  { key: "left", i18nKey: "print.marginLeft", fallback: "Links", min: 5, max: 60 },
  { key: "right", i18nKey: "print.marginRight", fallback: "Rechts", min: 5, max: 60 },
  // Bundsteg: wurde in der Vorschau schon benutzt, war aber nirgends einstellbar.
  { key: "gutter", i18nKey: "print.marginGutter", fallback: "Bundsteg", min: 0, max: 30 },
];

interface PrintMarginsSectionProps {
  margins: PrintSettings["marginsMm"];
  onChange: (margins: PrintSettings["marginsMm"]) => void;
}

export const PrintMarginsSection: React.FC<PrintMarginsSectionProps> = ({ margins, onChange }) => {
  const { t } = useTranslation();
  return (
    <div>
      <div className={`${SECTION_TITLE} mb-1.5`}>
        <Sliders className="w-3.5 h-3.5 text-indigo-500" />
        <span>{t("print.marginsTitle", "Seitenränder (mm)")}</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-center">
        {FIELDS.map((f) => (
          <NumberField
            key={f.key}
            label={t(f.i18nKey, f.fallback)}
            value={margins[f.key] ?? 0}
            min={f.min}
            max={f.max}
            onCommit={(v) => onChange({ ...margins, [f.key]: v })}
            className="bg-slate-50 dark:bg-slate-800 p-1 rounded border border-slate-200 dark:border-slate-700 [&_label]:text-[10px]"
            inputClassName="w-full text-center text-xs bg-transparent focus:outline-none"
          />
        ))}
      </div>
    </div>
  );
};
