import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { X, Clock } from "lucide-react";
import { AtlasCharacter, AtlasLocation, StoryEvent } from "../../types/atlas";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  characters: AtlasCharacter[];
  locations?: AtlasLocation[];
  // Gibt true zurück, wenn das Speichern erfolgreich war; das Modal schließt nur dann.
  onSave: (event: StoryEvent) => Promise<boolean>;
}

export const AtlasEventModal: React.FC<Props> = ({
  isOpen,
  onClose,
  characters,
  locations = [],
  onSave,
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [day, setDay] = useState<number | undefined>(undefined);
  const [date, setDate] = useState("");
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [selectedLocId, setSelectedLocId] = useState<string>("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDay(undefined);
      setDate("");
      setSelectedChars([]);
      setSelectedLocId("");
      setDescription("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    try {
      const ok = await onSave({
        id: `evt_${Date.now()}`,
        title: title.trim(),
        time: {
          kind: date ? "absolute" : day !== undefined ? "relative" : "unknown",
          date: date || undefined,
          day: day,
        },
        description: description.trim() || undefined,
        characterIds: selectedChars,
        locationId: selectedLocId || undefined,
        sceneIds: [],
        predecessorEventIds: [],
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  const toggleChar = (id: string) => {
    setSelectedChars((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  return (
    <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between bg-slate-50 dark:bg-neutral-950/60">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">{t("atlas.newEvent", "Neues Ereignis eintragen")}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-xs">
          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.eventTitle", "Titel des Ereignisses")}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. Die Schlacht um das Südtor"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.storyDay", "Handlungstag (z. B. 1, 2, 5)")}</label>
              <input
                type="number"
                value={day ?? ""}
                onChange={(e) => setDay(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Tag 3"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.storyDate", "Datum (optional)")}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.participatingChars", "Beteiligte Figuren")}</label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/50">
              {characters.map((c) => {
                const isSelected = selectedChars.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleChar(c.id)}
                    className={`px-2 py-0.5 rounded text-[11px] transition ${
                      isSelected
                        ? "bg-amber-500 text-neutral-950 font-bold"
                        : "bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-300"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.eventLocation", "Schauplatz (optional)")}</label>
            <select
              value={selectedLocId}
              onChange={(e) => setSelectedLocId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
            >
              <option value="">{t("atlas.noLocationSelected", "Kein spezifischer Schauplatz")}</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.description", "Beschreibung")}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Was geschieht bei diesem Ereignis?"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-100"
            >
              {t("common.cancel", "Abbrechen")}
            </button>
            <button
              type="submit"
              disabled={saving}
            className="px-3 py-1.5 rounded-lg bg-amber-500 text-neutral-950 font-semibold hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t("common.save", "Speichern")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
