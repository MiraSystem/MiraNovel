import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { X, Share2 } from "lucide-react";
import { AtlasCharacter, AtlasRelationship } from "../../types/atlas";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  characters: AtlasCharacter[];
  initialRelationship?: AtlasRelationship | null;
  onSave: (rel: AtlasRelationship) => Promise<boolean>;
}

export const AtlasRelationshipModal: React.FC<Props> = ({
  isOpen,
  onClose,
  characters,
  initialRelationship,
  onSave,
}) => {
  const { t } = useTranslation();

  const [sourceId, setSourceId] = useState(initialRelationship?.sourceCharacterId || characters[0]?.id || "");
  const [targetId, setTargetId] = useState(initialRelationship?.targetCharacterId || characters[1]?.id || characters[0]?.id || "");
  const [relationType, setRelationType] = useState(initialRelationship?.relationType || "Freund");
  const [directed, setDirected] = useState(initialRelationship?.directed ?? false);
  const [description, setDescription] = useState(initialRelationship?.description || "");

  // Aktualisiere Figuren-Auswahl, sobald das Modal geöffnet wird oder Figuren eintreffen
  useEffect(() => {
    if (!isOpen) return;
    if (initialRelationship) {
      setSourceId(initialRelationship.sourceCharacterId);
      setTargetId(initialRelationship.targetCharacterId);
      setRelationType(initialRelationship.relationType);
      setDirected(initialRelationship.directed ?? false);
      setDescription(initialRelationship.description || "");
    } else {
      setSourceId((prev) => (prev && characters.some((c) => c.id === prev) ? prev : characters[0]?.id || ""));
      setTargetId((prev) => (prev && characters.some((c) => c.id === prev) ? prev : characters[1]?.id || characters[0]?.id || ""));
      setRelationType("Freund");
      setDirected(false);
      setDescription("");
    }
    // characters bewusst nicht in den Deps: Das Formular darf nicht zurückgesetzt werden,
    // wenn beim Parent (z. B. durch loading/Render-Wechsel) neue Array-Referenzen ankommen.
    // Die Auswahlsynchronisierung läuft separat darunter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialRelationship]);

  // Hält nur die Figuren-Auswahl gültig, ohne das restliche Formular zurückzusetzen
  useEffect(() => {
    if (!isOpen || initialRelationship) return;
    setSourceId((prev) => (prev && characters.some((c) => c.id === prev) ? prev : characters[0]?.id || ""));
    setTargetId((prev) => (prev && characters.some((c) => c.id === prev) ? prev : characters[1]?.id || characters[0]?.id || ""));
  }, [isOpen, initialRelationship, characters]);

  if (!isOpen) return null;

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId || !relationType.trim() || saving) return;

    setSaving(true);
    try {
      const ok = await onSave({
        id: initialRelationship?.id || `rel_${Date.now()}`,
        sourceCharacterId: sourceId,
        targetCharacterId: targetId,
        relationType: relationType.trim(),
        directed,
        description: description.trim() || undefined,
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  const presetTypes = ["Freund", "Feind", "Familie", "Liebe", "Kollege", "Mentor", "Rivale", "Neutral"];

  return (
    <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between bg-slate-50 dark:bg-neutral-950/60">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
              {initialRelationship ? t("atlas.editRelationship", "Beziehung bearbeiten") : t("atlas.newRelationship", "Neue Beziehung anlegen")}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-neutral-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.sourceChar", "Ausgangsfigur")}</label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
              >
                {characters.length === 0 && <option value="">{t("atlas.noChars", "Keine Figuren vorhanden")}</option>}
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.targetChar", "Zielfigur")}</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
              >
                {characters.length === 0 && <option value="">{t("atlas.noChars", "Keine Figuren vorhanden")}</option>}
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.relationType", "Beziehungsart")}</label>
            <input
              type="text"
              value={relationType}
              onChange={(e) => setRelationType(e.target.value)}
              placeholder="z. B. Freund, Feind, Schwester, Mentor"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs mb-2"
            />
            <div className="flex flex-wrap gap-1.5">
              {presetTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRelationType(type)}
                  className="px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 text-slate-700 dark:text-neutral-300"
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-medium text-slate-700 dark:text-neutral-300 block mb-1">{t("atlas.descriptionOptional", "Beschreibung (optional)")}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Hintergrund oder Entwicklung dieser Beziehung..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-xs"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={directed}
              onChange={(e) => setDirected(e.target.checked)}
              className="rounded text-amber-500 focus:ring-amber-500"
            />
            <span className="text-slate-700 dark:text-neutral-300">{t("atlas.directedRelation", "Gerichtete Beziehung (Pfeil nur von Ausgangsfigur zu Zielfigur)")}</span>
          </label>

          {sourceId && targetId && sourceId === targetId && (
            <p className="text-[11px] text-red-500">
              {t("atlas.sameCharacterError", "Ausgangs- und Zielfigur dürfen nicht identisch sein.")}
            </p>
          )}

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
              disabled={saving || characters.length < 2 || !sourceId || !targetId || sourceId === targetId}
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
