import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { User, MapPin, Package, Users, Scroll, BookOpen } from "lucide-react";
import type { CodexCategory, CodexEntry, CodexFieldValue } from "../../types/codex";

interface EntityCardContentProps {
  entry: CodexEntry;
}

export interface CategoryMeta {
  labelKey: string;
  labelFallback: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  character: { labelKey: "codex.category.character", labelFallback: "Figur", icon: User },
  location: { labelKey: "codex.category.location", labelFallback: "Ort", icon: MapPin },
  item: { labelKey: "codex.category.item", labelFallback: "Gegenstand", icon: Package },
  faction: { labelKey: "codex.category.faction", labelFallback: "Fraktion", icon: Users },
  lore: { labelKey: "codex.category.lore", labelFallback: "Lore", icon: Scroll },
};

export const FALLBACK_CATEGORY_META: CategoryMeta = {
  labelKey: "codex.category.custom",
  labelFallback: "Eintrag",
  icon: BookOpen,
};

export function getCategoryMeta(category: CodexCategory): CategoryMeta {
  return CATEGORY_META[String(category).toLowerCase()] ?? FALLBACK_CATEGORY_META;
}

/**
 * Feldauswahl und -reihenfolge spiegeln die bestehenden Profil-Editoren
 * (CharacterEditorView / WorldEditorView) inklusive ihrer Uebersetzungsschluessel.
 */
interface FieldSpec {
  key: string;
  labelKey: string;
  labelFallback: string;
  /** Prefix fuer uebersetzte Optionswerte, z. B. "entities.roles.". */
  valueKeyPrefix?: string;
  formatValue?: (raw: string) => string;
}

const CHARACTER_FIELDS: FieldSpec[] = [
  { key: "role", labelKey: "entities.role", labelFallback: "Rolle", valueKeyPrefix: "entities.roles." },
  { key: "gender", labelKey: "entities.gender", labelFallback: "Geschlecht", valueKeyPrefix: "entities.genders." },
  { key: "age", labelKey: "entities.age", labelFallback: "Alter" },
  { key: "species", labelKey: "entities.species", labelFallback: "Spezies" },
  { key: "occupation", labelKey: "entities.occupation", labelFallback: "Beruf" },
  { key: "want", labelKey: "entities.wantLabel", labelFallback: "Ziel" },
  { key: "need", labelKey: "entities.needLabel", labelFallback: "Innere Wandlung" },
  { key: "flaw", labelKey: "entities.flawLabel", labelFallback: "Schwaeche" },
  { key: "fear", labelKey: "entities.fearLabel", labelFallback: "Angst" },
  { key: "mark", labelKey: "entities.mark", labelFallback: "Aussehen / Kennzeichen" },
  { key: "magicAbility", labelKey: "entities.magicAbility", labelFallback: "Magiebegabung" },
  { key: "magicRank", labelKey: "entities.magicRank", labelFallback: "Magiestufe" },
  { key: "antiMagic", labelKey: "entities.antiMagic", labelFallback: "Antimagie" },
  { key: "psionics", labelKey: "entities.psionics", labelFallback: "Psionik" },
  { key: "cybernetics", labelKey: "entities.cybernetics", labelFallback: "Cyberware" },
  { key: "specialAbilities", labelKey: "entities.specialAbilities", labelFallback: "Besondere Faehigkeiten" },
];

const LOCATION_FIELDS: FieldSpec[] = [
  { key: "locationType", labelKey: "entities.locationType", labelFallback: "Ortstyp", valueKeyPrefix: "entities.locationTypes." },
  { key: "accessibility", labelKey: "entities.accessibility", labelFallback: "Zugaenglichkeit", valueKeyPrefix: "entities.accessTypes." },
  { key: "rulerOrOwner", labelKey: "entities.rulerOrOwner", labelFallback: "Herrscher / Eigentuemer" },
  {
    key: "dangerLevel",
    labelKey: "entities.dangerLevel",
    labelFallback: "Gefahrenstufe",
    formatValue: (raw) => `${raw} %`,
  },
  { key: "atmosphere", labelKey: "entities.atmosphere", labelFallback: "Atmosphaere" },
  { key: "secrets", labelKey: "entities.secrets", labelFallback: "Geheimnisse" },
];

/** Felder, die nie als Steckbrief-Zeile erscheinen (Technik-/Redundanzdaten). */
const HIDDEN_FIELDS = new Set([
  "aliases",
  "nickname",
  "nicknames",
  "alternativeNames",
  "image",
  "customTraits",
  "ttsVoiceId",
  "ttsLanguage",
  "ttsSpeed",
]);

const MAX_ROWS = 8;
const BODY_EXCERPT_LENGTH = 190;

interface CardRow {
  key: string;
  label: string;
  value: string;
}

function formatDynamicValue(value: CodexFieldValue): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    const parts = value.map((item) => String(item).trim()).filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : null;
  }
  // Strukturierte Objekte werden nicht unformatiert angezeigt.
  return null;
}

function excerpt(body: string): string {
  const text = body.replace(/[#>*_`~]/g, "").replace(/\s+/g, " ").trim();
  if (text.length <= BODY_EXCERPT_LENGTH) return text;
  return `${text.slice(0, BODY_EXCERPT_LENGTH).trimEnd()}…`;
}

export const EntityCardContent: React.FC<EntityCardContentProps> = ({ entry }) => {
  const { t } = useTranslation();
  const meta = getCategoryMeta(entry.category);
  const Icon = meta.icon;

  const rows = useMemo<CardRow[]>(() => {
    const schema =
      entry.category === "character"
        ? CHARACTER_FIELDS
        : entry.category === "location"
          ? LOCATION_FIELDS
          : [];
    const fields = entry.fields ?? {};
    const result: CardRow[] = [];

    const addRow = (key: string, label: string, value: string) => {
      if (result.length >= MAX_ROWS) return;
      result.push({ key, label, value });
    };

    for (const spec of schema) {
      const raw = fields[spec.key];
      if (typeof raw !== "string" || raw.trim() === "") continue;
      const value = spec.formatValue
        ? spec.formatValue(raw.trim())
        : spec.valueKeyPrefix
          ? t(`${spec.valueKeyPrefix}${raw.trim().toLowerCase()}`, raw)
          : raw;
      addRow(spec.key, t(spec.labelKey, spec.labelFallback), value);
    }

    // Freie Spezialattribute aus dem Profil (customTraits als JSON-Liste).
    if (typeof fields.customTraits === "string" && fields.customTraits.trim()) {
      try {
        const parsed = JSON.parse(fields.customTraits);
        if (Array.isArray(parsed)) {
          for (const trait of parsed) {
            const name = typeof trait?.name === "string" ? trait.name.trim() : "";
            const value = typeof trait?.value === "string" ? trait.value.trim() : "";
            if (!name || !value) continue;
            addRow(`trait-${name}`, name, value);
          }
        }
      } catch {
        // Ungueltiges JSON wird uebersprungen statt roh angezeigt.
      }
    }

    const handled = new Set(schema.map((spec) => spec.key));

    // Dynamische Felder, sofern im Projekt verwendet.
    for (const [key, value] of Object.entries(entry.dynamicFields ?? {})) {
      if (HIDDEN_FIELDS.has(key)) continue;
      const formatted = formatDynamicValue(value);
      if (!formatted) continue;
      addRow(`dyn-${key}`, key, formatted);
      handled.add(key);
    }

    // Uebrig gebliebene Stringfelder (z. B. bei Gegenstaenden, Fraktionen, Lore).
    for (const [key, value] of Object.entries(fields)) {
      if (HIDDEN_FIELDS.has(key) || handled.has(key)) continue;
      const trimmed = typeof value === "string" ? value.trim() : "";
      if (!trimmed) continue;
      addRow(key, t(`entities.${key}`, key), trimmed);
    }

    return result;
  }, [entry, t]);

  const bodyExcerpt = useMemo(() => excerpt(entry.body ?? ""), [entry.body]);
  const aliases = (entry.aliases ?? []).filter((alias) => alias.trim() !== "");

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800 shrink-0 text-slate-600 dark:text-slate-300"
          >
            <Icon className="w-4 h-4" />
          </div>
          <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white break-words min-w-0">
            {entry.name}
          </h3>
        </div>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 bg-slate-100/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700">
          {t(meta.labelKey, meta.labelFallback)}
        </span>
      </div>

      {aliases.length > 0 && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          <span className="font-medium">{t("editor.entityHover.aliases", "auch:")}</span>{" "}
          {aliases.join(", ")}
        </p>
      )}

      {rows.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-[11px] leading-snug">
          {rows.map((row) => (
            <React.Fragment key={row.key}>
              <dt className="text-slate-400 dark:text-slate-500 font-medium">
                {row.label}:
              </dt>
              <dd className="text-slate-700 dark:text-slate-300 break-words min-w-0">
                {row.value}
              </dd>
            </React.Fragment>
          ))}
        </dl>
      )}

      {bodyExcerpt && (
        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-200/70 dark:border-slate-700/60 pt-2">
          {bodyExcerpt}
        </p>
      )}
    </div>
  );
};
