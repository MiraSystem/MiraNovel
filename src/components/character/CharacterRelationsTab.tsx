import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2, Info, ArrowRight } from "lucide-react";
import { CharacterRelationship } from "../../types/entityProfiles";

export interface AvailableCharacter {
  id: string;
  name: string;
}

export interface IncomingRelationship {
  fromCharacterId: string;
  fromCharacterName: string;
  relationType: string;
  description?: string;
}

interface CharacterRelationsTabProps {
  relationships: CharacterRelationship[];
  onChange: (relationships: CharacterRelationship[]) => void;
  availableCharacters?: AvailableCharacter[];
  currentCharacterId?: string;
  incomingRelationships?: IncomingRelationship[];
}

export const PRESET_RELATION_KEYS = [
  { key: "friend", defaultLabel: "Freund / Verbündeter" },
  { key: "rival", defaultLabel: "Rivale / Konkurrent" },
  { key: "enemy", defaultLabel: "Feind / Widersacher" },
  { key: "family", defaultLabel: "Familie / Verwandter" },
  { key: "lover", defaultLabel: "Partner / Geliebter" },
  { key: "mentor", defaultLabel: "Mentor / Vorbild" },
  { key: "colleague", defaultLabel: "Kollege / Gefährte" },
] as const;

/**
 * Prüft, ob ein gegebener Beziehungstyp ein vordefinierter Standardtyp (Preset) ist.
 */
export const isPreset = (type: string): boolean => {
  return PRESET_RELATION_KEYS.some((p) => p.key === type);
};

/**
 * Generiert eine zufällige, eindeutige ID mit Präfix.
 * Hinweis: Gehört architektonisch nach utils/ids.ts.
 */
export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

interface RelationRowProps {
  rel: CharacterRelationship;
  validTargets: AvailableCharacter[];
  availableCharacters: AvailableCharacter[];
  isDuplicateTarget: boolean;
  onUpdate: (id: string, patch: Partial<CharacterRelationship>) => void;
  onDelete: (id: string) => void;
  shouldAutoFocusCustom: boolean;
}

/**
 * Einzelne Beziehungszeile (Ziel, Beziehungstyp & Beschreibung)
 */
const RelationRow: React.FC<RelationRowProps> = ({
  rel,
  validTargets,
  availableCharacters,
  isDuplicateTarget,
  onUpdate,
  onDelete,
  shouldAutoFocusCustom,
}) => {
  const { t } = useTranslation();

  // Ziel-Figur dynamisch aus availableCharacters auflösen
  const matchedTarget = rel.targetCharacterId
    ? availableCharacters.find((c) => c.id === rel.targetCharacterId)
    : undefined;
  const isTargetMissing = Boolean(rel.targetCharacterId && !matchedTarget);
  const displayName = matchedTarget ? matchedTarget.name : rel.targetCharacterName;
  const isCustomType = !isPreset(rel.relationType);

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* 1. Bereich: Ziel-Figur (Dropdown oder Namenseingabe) */}
        <div className="flex-1 min-w-[200px] flex items-center gap-2">
          {validTargets.length > 0 || isTargetMissing ? (
            <div className="relative flex-1">
              <select
                aria-label={t("entities.selectTargetCharacterAria", "Ziel-Figur auswählen")}
                value={rel.targetCharacterId || ""}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  if (selectedId) {
                    const found = availableCharacters.find((c) => c.id === selectedId);
                    onUpdate(rel.id, {
                      targetCharacterId: selectedId,
                      targetCharacterName: found ? found.name : rel.targetCharacterName,
                    });
                  } else {
                    onUpdate(rel.id, {
                      targetCharacterId: undefined,
                    });
                  }
                }}
                className="w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="">
                  {t("entities.selectCharacter", "– Figur auswählen –")}
                </option>
                {isTargetMissing && (
                  <option value={rel.targetCharacterId}>
                    {displayName || rel.targetCharacterId} ({t("entities.targetMissing", "Figur nicht mehr vorhanden")})
                  </option>
                )}
                {validTargets.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input
              type="text"
              aria-label={t("entities.targetNamePlaceholder", "Name der Bezugsperson")}
              value={rel.targetCharacterName}
              onChange={(e) => onUpdate(rel.id, { targetCharacterName: e.target.value })}
              placeholder={t("entities.targetNamePlaceholder", "Name der Bezugsfigur")}
              className="font-bold text-xs bg-transparent border-b border-slate-300 dark:border-slate-600 focus:outline-none flex-1 text-slate-800 dark:text-slate-200 px-1 py-0.5"
            />
          )}

          {/* Falls kein ID-Match vorhanden oder zusätzlicher Freiname gewünscht */}
          {validTargets.length > 0 && !matchedTarget && !isTargetMissing && (
            <input
              type="text"
              aria-label={t("entities.targetFreeNamePlaceholder", "Freier Name")}
              value={rel.targetCharacterName}
              onChange={(e) => onUpdate(rel.id, { targetCharacterName: e.target.value })}
              placeholder={t("entities.targetFreeNamePlaceholder", "Freier Name")}
              className="text-xs px-2 py-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 flex-1"
            />
          )}

          {/* Hinweis falls Ziel-Figur gelöscht wurde */}
          {isTargetMissing && (
            <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800 whitespace-nowrap">
              {t("entities.targetMissing", "Figur nicht mehr vorhanden")}
            </span>
          )}
        </div>

        {/* 2. Bereich: Beziehungstyp & Löschen */}
        <div className="flex items-center gap-2">
          <select
            aria-label={t("entities.relationTypeSelectAria", "Beziehungstyp auswählen")}
            value={isPreset(rel.relationType) ? rel.relationType : "custom"}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "custom") {
                // Bei Auswahl von "custom" wird der Typ geleert, damit das Freitextfeld mit Fokus erscheint
                onUpdate(rel.id, { relationType: "" });
              } else {
                onUpdate(rel.id, { relationType: val });
              }
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            {PRESET_RELATION_KEYS.map((p) => (
              <option key={p.key} value={p.key}>
                {t(`entities.relations.${p.key}`, p.defaultLabel)}
              </option>
            ))}
            <option value="custom">
              {t("entities.relations.custom", "Benutzerdefiniert...")}
            </option>
          </select>

          {/* Freitext-Feld falls custom */}
          {isCustomType && (
            <input
              type="text"
              autoFocus={shouldAutoFocusCustom}
              aria-label={t("entities.relationTypePlaceholder", "Art der Beziehung (z. B. Erzfeind, Schwester)")}
              value={rel.relationType}
              onChange={(e) => onUpdate(rel.id, { relationType: e.target.value })}
              placeholder={t("entities.relationTypePlaceholder", "z.B. Erzfeind")}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 w-28 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          )}

          <button
            type="button"
            onClick={() => onDelete(rel.id)}
            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg cursor-pointer transition-colors"
            title={t("common.remove", "Entfernen")}
            aria-label={t("common.remove", "Entfernen")}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Hinweis bei Mehrfachbeziehung zur selben Figur */}
      {isDuplicateTarget && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100/60 dark:bg-slate-800/60 px-2.5 py-1 rounded-md">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{t("entities.duplicateRelationHint", "Mit dieser Figur besteht bereits eine weitere Beziehung.")}</span>
        </div>
      )}

      {/* 3. Bereich: Beschreibung / Dynamik */}
      <textarea
        rows={2}
        aria-label={t("entities.relationDescPlaceholder", "Dynamik, Vorgeschichte, Spannungen...")}
        value={rel.description}
        onChange={(e) => onUpdate(rel.id, { description: e.target.value })}
        placeholder={t(
          "entities.relationDescPlaceholder",
          "Dynamik, Vorgeschichte, Spannungen..."
        )}
        className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none focus:ring-1 focus:ring-purple-500"
      />
    </div>
  );
};

export const CharacterRelationsTab: React.FC<CharacterRelationsTabProps> = ({
  relationships,
  onChange,
  availableCharacters = [],
  currentCharacterId,
  incomingRelationships = [],
}) => {
  const { t } = useTranslation();
  const [justCustomizedId, setJustCustomizedId] = useState<string | null>(null);

  // Gültige Ziel-Figuren (aktuelle Figur ausschließen)
  const validTargets = useMemo(() => {
    return availableCharacters.filter(
      (c) => !currentCharacterId || c.id !== currentCharacterId
    );
  }, [availableCharacters, currentCharacterId]);

  const handleAdd = () => {
    // Bevorzuge erste noch nicht verknüpfte Figur; falls alle verknüpft, nimm die erste verfügbare
    const existingTargetIds = new Set(
      relationships.map((r) => r.targetCharacterId).filter(Boolean)
    );
    const firstUnused = validTargets.find((c) => !existingTargetIds.has(c.id));
    const target = firstUnused || validTargets[0];

    const newRel: CharacterRelationship = {
      id: generateId("rel"),
      targetCharacterId: target?.id,
      targetCharacterName: target?.name || "",
      relationType: "friend",
      description: "",
    };

    onChange([...relationships, newRel]);
  };

  const handleUpdate = (id: string, patch: Partial<CharacterRelationship>) => {
    if (patch.relationType === "") {
      setJustCustomizedId(id);
    } else if (patch.relationType !== undefined) {
      setJustCustomizedId(null);
    }

    onChange(
      relationships.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, ...patch };

        // Synchronisiere targetCharacterName, wenn targetCharacterId geändert wird
        if (patch.targetCharacterId) {
          const found = availableCharacters.find((c) => c.id === patch.targetCharacterId);
          if (found) {
            updated.targetCharacterName = found.name;
          }
        }
        return updated;
      })
    );
  };

  const handleDelete = (id: string) => {
    if (justCustomizedId === id) setJustCustomizedId(null);
    onChange(relationships.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {t("entities.networkTitle", "Beziehungsnetzwerk")}
          </span>
          <button
            type="button"
            onClick={handleAdd}
            className="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-medium flex items-center gap-1 hover:bg-purple-700 cursor-pointer transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("entities.newRelation", "Neue Beziehung")}</span>
          </button>
        </div>

        {relationships.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <p className="text-xs text-slate-400">
              {t("entities.noRelations", "Noch keine Beziehungen definiert.")}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {relationships.map((rel) => {
              const targetKey =
                rel.targetCharacterId || rel.targetCharacterName.trim().toLowerCase();
              const isDuplicateTarget = Boolean(
                targetKey &&
                  relationships.filter((r) => {
                    const k =
                      r.targetCharacterId || r.targetCharacterName.trim().toLowerCase();
                    return k && k === targetKey;
                  }).length > 1
              );

              return (
                <RelationRow
                  key={rel.id}
                  rel={rel}
                  validTargets={validTargets}
                  availableCharacters={availableCharacters}
                  isDuplicateTarget={isDuplicateTarget}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                  shouldAutoFocusCustom={justCustomizedId === rel.id}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* P6: Eingehende Beziehungen (read-only) */}
      {incomingRelationships && incomingRelationships.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t("entities.incomingRelations", "Eingehende Beziehungen")}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
              {incomingRelationships.length}
            </span>
          </div>

          <div className="space-y-2">
            {incomingRelationships.map((inc, idx) => {
              const preset = PRESET_RELATION_KEYS.find((p) => p.key === inc.relationType);
              const typeLabel = preset
                ? t(`entities.relations.${preset.key}`, preset.defaultLabel)
                : inc.relationType || t("entities.roles.other", "Sonstige");

              return (
                <div
                  key={`inc_${inc.fromCharacterId}_${idx}`}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {inc.fromCharacterName}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
                      {typeLabel}
                    </span>
                  </div>
                  {inc.description && (
                    <span className="text-slate-500 dark:text-slate-400 italic text-[11px] truncate max-w-sm">
                      {inc.description}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
