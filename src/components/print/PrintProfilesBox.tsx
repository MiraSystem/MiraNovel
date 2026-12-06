import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, Check, Plus, Trash2 } from "lucide-react";
import { PrintSettings } from "../../types/print";
import { usePrintProfiles } from "./usePrintProfiles";

interface PrintProfilesBoxProps {
  settings: PrintSettings;
  onLoad: (settings: PrintSettings) => void;
}

export const PrintProfilesBox: React.FC<PrintProfilesBoxProps> = ({ settings, onLoad }) => {
  const { t } = useTranslation();
  const { profiles, save, remove } = usePrintProfiles();
  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    if (!name.trim()) return;
    if (!save(name, settings)) {
      setError(t("print.profileSaveFailed", "Profil konnte nicht gespeichert werden."));
      return;
    }
    setError(null);
    setName("");
    setIsSaving(false);
  };

  const handleDelete = (id: string, profileName: string) => {
    if (window.confirm(t("print.confirmDeleteProfile", "Profil „{{name}}“ löschen?", { name: profileName }))) remove(id);
  };

  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-[11px] text-slate-800 dark:text-slate-200 flex items-center gap-1">
          <Bookmark className="w-3 h-3 text-indigo-500" />
          <span>{t("print.customProfiles", "Eigene Profile")}</span>
        </span>
        <button
          type="button"
          onClick={() => setIsSaving((v) => !v)}
          aria-expanded={isSaving}
          className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>{t("print.saveAsProfile", "Speichern")}</span>
        </button>
      </div>

      {isSaving && (
        <div className="flex gap-1.5 pt-1">
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSave();
              }
            }}
            placeholder={t("print.profileNamePlaceholder", "Profilname...")}
            aria-label={t("print.profileNamePlaceholder", "Profilname...")}
            className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={!name.trim()}
            aria-label={t("print.saveAsProfile", "Speichern")}
            className="px-2 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3 h-3" />
          </button>
        </div>
      )}
      {error && <p className="text-[10px] text-rose-500">{error}</p>}

      {profiles.length > 0 && (
        <div className="space-y-1 pt-1 max-h-24 overflow-y-auto">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between p-1 px-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
            >
              <button
                type="button"
                onClick={() => onLoad(p.settings)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 truncate text-left flex-1 cursor-pointer"
              >
                {p.name}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(p.id, p.name)}
                className="text-slate-400 hover:text-rose-500 ml-1 p-0.5 cursor-pointer"
                aria-label={t("print.deleteProfile", "Profil löschen")}
                title={t("print.deleteProfile", "Profil löschen")}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
