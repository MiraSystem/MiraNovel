import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Plus } from "lucide-react";

interface AddWordInputProps {
  existing: string[];
  onAdd: (word: string) => void;
  placeholder: string;
  /** Wird vor dem Vergleich und Speichern angewendet (z. B. toLowerCase). */
  normalize?: (word: string) => string;
  duplicateText?: string;
}

/** Eingabefeld + Hinzufügen-Button mit Duplikatprüfung (ohne Groß-/Kleinschreibung). */
export const AddWordInput: React.FC<AddWordInputProps> = ({ existing, onAdd, placeholder, normalize, duplicateText }) => {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    const raw = value.trim();
    if (!raw) return;
    const word = normalize ? normalize(raw) : raw;
    if (existing.some((w) => w.toLowerCase() === word.toLowerCase())) {
      setError(duplicateText ?? t("settings.dict.duplicateError", "Dieses Wort ist bereits vorhanden (unabhängig von Groß-/Kleinschreibung)."));
      return;
    }
    setError(null);
    onAdd(word);
    setValue("");
  };

  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-neutral-200 focus:outline-none focus:border-amber-500"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-neutral-950 font-semibold rounded-lg text-xs flex items-center gap-1 transition cursor-pointer shadow-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("common.add", "Hinzufügen")}</span>
        </button>
      </div>
      {error && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-500">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
