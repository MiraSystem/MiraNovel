import React, { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";

interface SnapshotCreateBarProps {
  disabled: boolean;
  onCreate: (description: string) => Promise<boolean>;
}

export const SnapshotCreateBar: React.FC<SnapshotCreateBarProps> = ({ disabled, onCreate }) => {
  const { t } = useTranslation();
  const [description, setDescription] = useState("");
  const inputId = useId();

  const handleCreate = async () => {
    if (disabled) return;
    // Beschreibung nur nach Erfolg leeren, damit sie bei einem Fehler nicht verloren geht.
    if (await onCreate(description)) setDescription("");
  };

  return (
    <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 shrink-0 space-y-1.5">
      <label htmlFor={inputId} className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
        {t("snapshots.createNew", "Neuen Snapshot sichern")}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          type="text"
          placeholder={t("snapshots.descPlaceholder", "Beschreibung (z. B. Vor Überarbeitung)...")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreate();
            }
          }}
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={handleCreate}
          disabled={disabled}
          title={t("snapshots.createBtnTitle", "Snapshot anlegen")}
          className="shrink-0 px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{t("common.new", "Neu")}</span>
        </button>
      </div>
    </div>
  );
};
