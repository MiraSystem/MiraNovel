import React from "react";
import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";
import { PrintPreset } from "../../types/print";
import { SECTION_TITLE } from "./printPanelStyles";

interface PrintPresetPickerProps {
  active: PrintPreset;
  onApply: (preset: PrintPreset) => void;
}

const PRESETS: { id: PrintPreset; key: string; fallback: string }[] = [
  { id: "normseite", key: "print.presetNormseite", fallback: "Normseite" },
  { id: "proof", key: "print.presetProof", fallback: "Lektorat" },
  { id: "paperback", key: "print.presetPaperback", fallback: "Taschenbuch" },
  { id: "compact", key: "print.presetCompact", fallback: "Kompakt" },
];

export const PrintPresetPicker: React.FC<PrintPresetPickerProps> = ({ active, onApply }) => {
  const { t } = useTranslation();
  return (
    <div>
      <div className={`${SECTION_TITLE} mb-2`}>
        <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
        <span>{t("print.presetsTitle", "Druck-Vorlagen (Presets)")}</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {PRESETS.map((pr) => (
          <button
            key={pr.id}
            type="button"
            aria-pressed={active === pr.id}
            onClick={() => onApply(pr.id)}
            className={`px-2 py-1.5 rounded text-xs font-medium border text-center transition-all cursor-pointer ${
              active === pr.id
                ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-600 dark:text-indigo-300 shadow-xs"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            {t(pr.key, pr.fallback)}
          </button>
        ))}
      </div>
    </div>
  );
};
