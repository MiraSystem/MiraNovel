/**
 * CharacterEditorView.tsx
 *
 * Hinweis zur Einbindung durch die Elternkomponente (Parent):
 * Die übergeordnete Ansicht sollte diese Komponente idealerweise mit einem Schlüssel rendern:
 * `<CharacterEditorView key={activeNode.id} ... />`
 * Dadurch wird bei jedem Figurenwechsel der Komponenten-State vollständig neu instanziiert.
 * Für Fälle, in denen der Key im Parent fehlt, garantiert der interne Reset-Effekt auf
 * `activeNode.id` eine konsistente Zustandsbereinigung ohne Datenübertragungen.
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  User,
  Heart,
  Sparkles,
  BookOpen,
  Tag,
  Shield,
  Wand2,
  ShieldAlert,
  Cpu,
  Plus,
  Zap,
  ChevronDown,
  ChevronUp,
  Volume2,
  Play,
  Square,
} from "lucide-react";
import { BinderNode, DocumentMeta } from "../../types/project";
import {
  CharacterProfile,
  CharacterGender,
  CustomTrait,
  CharacterRelationship,
  FANTASY_TRAIT_PRESETS,
  SCIFI_TRAIT_PRESETS,
} from "../../types/entityProfiles";
import { getCharacterProfile, setCharacterProfileInMeta } from "../../utils/entityProfiles";
import { isSystemSectionNode } from "../../utils/binderOperations";
import {
  CharacterRelationsTab,
  AvailableCharacter,
  IncomingRelationship,
  generateId,
} from "./CharacterRelationsTab";
import {
  AVAILABLE_VOICES,
  resolveVoiceForCharacter,
  getVoicesForLanguage,
} from "../../utils/ttsVoiceCatalog";

export type ProfileTextFieldKey =
  | "age"
  | "species"
  | "occupation"
  | "mark"
  | "want"
  | "need"
  | "flaw"
  | "fear"
  | "magicAbility"
  | "magicRank"
  | "antiMagic"
  | "psionics"
  | "cybernetics"
  | "specialAbilities";

export interface ProfileFieldConfig {
  key: ProfileTextFieldKey;
  labelKey: string;
  labelDefault: string;
  placeholderKey: string;
  placeholderDefault: string;
  maxLength: number;
  multiline?: boolean;
  rows?: number;
  icon?: React.ComponentType<{ className?: string }>;
}

/**
 * Zentrale Feld-Konfiguration für sämtliche einfache Textfelder des Steckbriefs.
 * Definiert Längenlimits an genau EINER Stelle im Code.
 */
export const PROFILE_FIELD_CONFIGS: Record<ProfileTextFieldKey, ProfileFieldConfig> = {
  age: {
    key: "age",
    labelKey: "entities.age",
    labelDefault: "Alter / Lebensphase",
    placeholderKey: "entities.agePlaceholder",
    placeholderDefault: "z. B. 34 Jahre, Mitte 20...",
    maxLength: 50,
  },
  species: {
    key: "species",
    labelKey: "entities.species",
    labelDefault: "Spezies / Abstammung",
    placeholderKey: "entities.speciesPlaceholder",
    placeholderDefault: "z. B. Mensch, Elfe, Android, Klon, Alien...",
    maxLength: 100,
  },
  occupation: {
    key: "occupation",
    labelKey: "entities.occupation",
    labelDefault: "Beruf / Stand",
    placeholderKey: "entities.occupationPlaceholder",
    placeholderDefault: "z. B. Kriminalkommissar, Sternenflotten-Pilot...",
    maxLength: 100,
  },
  mark: {
    key: "mark",
    labelKey: "entities.mark",
    labelDefault: "Besonderes Kennzeichen / Erscheinung",
    placeholderKey: "entities.markPlaceholder",
    placeholderDefault: "z. B. Narbe über der Braue, leuchtende Augen, Cyber-Arm...",
    maxLength: 120,
  },
  want: {
    key: "want",
    labelKey: "entities.wantLabel",
    labelDefault: "🎯 Want (Äußeres Ziel)",
    placeholderKey: "entities.wantPlaceholder",
    placeholderDefault: "Was will die Figur aktiv erreichen?",
    maxLength: 500,
    multiline: true,
    rows: 3,
  },
  need: {
    key: "need",
    labelKey: "entities.needLabel",
    labelDefault: "🌱 Need (Innere Wandlung)",
    placeholderKey: "entities.needPlaceholder",
    placeholderDefault: "Was muss sie lernen oder überwinden?",
    maxLength: 500,
    multiline: true,
    rows: 3,
  },
  flaw: {
    key: "flaw",
    labelKey: "entities.flawLabel",
    labelDefault: "⚡ Flaw (Größte Schwäche)",
    placeholderKey: "entities.flawPlaceholder",
    placeholderDefault: "Tiefes Misstrauen, Stolz, Impulsivität...",
    maxLength: 200,
  },
  fear: {
    key: "fear",
    labelKey: "entities.fearLabel",
    labelDefault: "😱 Fear (Größte Angst)",
    placeholderKey: "entities.fearPlaceholder",
    placeholderDefault: "Kontrollverlust, Verrat, Scheitern...",
    maxLength: 200,
  },
  magicAbility: {
    key: "magicAbility",
    labelKey: "entities.magicAbility",
    labelDefault: "Magiebegabung & Magieart",
    placeholderKey: "entities.magicAbilityPlaceholder",
    placeholderDefault: "z. B. Elementarmagie (Feuer/Eis), Runen, Nekromantie...",
    maxLength: 300,
    icon: Wand2,
  },
  magicRank: {
    key: "magicRank",
    labelKey: "entities.magicRank",
    labelDefault: "Magiestufe / Mana & Rang",
    placeholderKey: "entities.magicRankPlaceholder",
    placeholderDefault: "z. B. Meister, 4. Kreis, Erzmagier, Rang S, 1200 MP...",
    maxLength: 100,
    icon: Zap,
  },
  antiMagic: {
    key: "antiMagic",
    labelKey: "entities.antiMagic",
    labelDefault: "Antimagie, Bannung & Resistenzen",
    placeholderKey: "entities.antiMagicPlaceholder",
    placeholderDefault: "z. B. Antimagie-Aura, Magie-Nullfeld, 100% Resistenz...",
    maxLength: 300,
    icon: ShieldAlert,
  },
  psionics: {
    key: "psionics",
    labelKey: "entities.psionics",
    labelDefault: "Psionik & Mentalkräfte",
    placeholderKey: "entities.psionicsPlaceholder",
    placeholderDefault: "z. B. Telepathie, Telekinese, Gedankenkontrolle...",
    maxLength: 300,
    icon: Sparkles,
  },
  cybernetics: {
    key: "cybernetics",
    labelKey: "entities.cybernetics",
    labelDefault: "Cyberware, Implantate & Bionik",
    placeholderKey: "entities.cyberneticsPlaceholder",
    placeholderDefault: "z. B. Neural-Interface v3, Bionischer Arm, Naniten...",
    maxLength: 300,
    icon: Cpu,
  },
  specialAbilities: {
    key: "specialAbilities",
    labelKey: "entities.specialAbilities",
    labelDefault: "Besondere Begabungen, Waffen & Artefakte",
    placeholderKey: "entities.specialAbilitiesPlaceholder",
    placeholderDefault: "z. B. Phasensprung, Schattenklinge, Seelenstein...",
    maxLength: 500,
    icon: Zap,
  },
};

export const ALL_PROFILE_FIELD_CONFIGS = Object.values(PROFILE_FIELD_CONFIGS);

export const ALLOWED_ROLES = ["protagonist", "antagonist", "mentor", "supporting", "other"] as const;
export const ALLOWED_GENDERS = ["female", "male", "diverse", "unknown"] as const;

/**
 * Validiert geänderte Eigenschaften eines Figurenprofils.
 * Kürzt auf Maximallänge, trimmt jedoch NICHT während des Tippens.
 */
export function validateCharacterPatch(patch: Partial<CharacterProfile>): Partial<CharacterProfile> {
  const result: Partial<CharacterProfile> = { ...patch };

  if (patch.role !== undefined) {
    const r = String(patch.role).trim();
    result.role = (ALLOWED_ROLES as readonly string[]).includes(r) ? r : "supporting";
  }

  if (patch.gender !== undefined) {
    const g = String(patch.gender).trim();
    result.gender = (ALLOWED_GENDERS as readonly string[]).includes(g as CharacterGender)
      ? (g as CharacterGender)
      : "unknown";
  }

  // Längenbegrenzung für einfache Textfelder anhand der zentralen Config
  for (const config of ALL_PROFILE_FIELD_CONFIGS) {
    if (patch[config.key] !== undefined) {
      result[config.key] = String(patch[config.key]).slice(0, config.maxLength);
    }
  }

  // Custom Traits: Validiere Typen und Längenbegrenzungen
  if (patch.customTraits !== undefined) {
    if (Array.isArray(patch.customTraits)) {
      result.customTraits = patch.customTraits
        .filter(
          (ct): ct is CustomTrait =>
            Boolean(
              ct &&
                typeof ct.id === "string" &&
                ct.id.trim().length > 0 &&
                typeof ct.name === "string" &&
                ct.name.trim().length > 0
            )
        )
        .map((ct) => ({
          id: ct.id.trim(),
          name: ct.name.trim().slice(0, 60),
          value: typeof ct.value === "string" ? ct.value.trim().slice(0, 200) : "",
        }));
    } else {
      result.customTraits = [];
    }
  }

  // Beziehungen: Validiere Typen und Längenbegrenzungen
  if (patch.relationships !== undefined) {
    if (Array.isArray(patch.relationships)) {
      result.relationships = patch.relationships
        .filter(
          (r): r is CharacterRelationship =>
            Boolean(r && typeof r.id === "string" && r.id.trim().length > 0)
        )
        .map((r) => ({
          ...r,
          id: r.id.trim(),
          relationType: typeof r.relationType === "string" ? r.relationType.trim().slice(0, 60) : "friend",
          targetCharacterName: typeof r.targetCharacterName === "string" ? r.targetCharacterName.trim().slice(0, 100) : "",
          description: typeof r.description === "string" ? r.description.trim().slice(0, 1000) : "",
        }));
    } else {
      result.relationships = [];
    }
  }

  // Traits: Case-insensitive Duplikatprüfung und Bereinigung
  if (patch.traits !== undefined) {
    const seen = new Set<string>();
    const sanitizedTraits: string[] = [];
    for (const raw of patch.traits) {
      const trimmed = String(raw).trim().slice(0, 40);
      const lower = trimmed.toLowerCase();
      if (trimmed.length > 0 && !seen.has(lower)) {
        seen.add(lower);
        sanitizedTraits.push(trimmed);
      }
    }
    result.traits = sanitizedTraits;
  }

  // TTS-Einstellungen validieren
  if (patch.ttsVoiceId !== undefined) {
    result.ttsVoiceId = patch.ttsVoiceId ? String(patch.ttsVoiceId).trim() : null;
  }
  if (patch.ttsSpeed !== undefined) {
    const spd = Number(patch.ttsSpeed);
    result.ttsSpeed = Number.isFinite(spd) ? Math.min(2.0, Math.max(0.5, spd)) : 1.0;
  }
  if (patch.ttsLanguage !== undefined) {
    result.ttsLanguage = (["de", "en", "tr"] as const).includes(patch.ttsLanguage as any)
      ? patch.ttsLanguage
      : undefined;
  }

  return result;
}

interface ProfileFieldProps {
  config: ProfileFieldConfig;
  value: string;
  onChange: (val: string) => void;
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
}

/**
 * Einheitliche interne Komponente für Textfelder und Textareas mit Trim bei Blur.
 */
const ProfileField: React.FC<ProfileFieldProps> = ({
  config,
  value,
  onChange,
  className = "",
  labelClassName,
  inputClassName = "",
}) => {
  const { t } = useTranslation();
  const id = `char_field_${config.key}`;
  const Icon = config.icon;
  const labelText = t(config.labelKey, config.labelDefault);
  const placeholderText = t(config.placeholderKey, config.placeholderDefault);

  // Während des Tippens nur auf Maximallänge kürzen, NICHT trimmen (Leerzeichen bleiben erhalten)
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const raw = e.target.value.slice(0, config.maxLength);
    onChange(raw);
  };

  // Erst beim Verlassen des Feldes führende und abschließende Leerzeichen entfernen
  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const trimmed = e.target.value.trim();
    if (trimmed !== value) {
      onChange(trimmed);
    }
  };

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={
          labelClassName ||
          "text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
        }
      >
        {Icon && <Icon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
        <span>{labelText}</span>
      </label>
      {config.multiline ? (
        <textarea
          id={id}
          rows={config.rows || 3}
          value={value || ""}
          onChange={handleChange}
          onBlur={handleBlur}
          maxLength={config.maxLength}
          placeholder={placeholderText}
          className={`w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none focus:ring-1 focus:ring-purple-500 ${inputClassName}`}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value || ""}
          onChange={handleChange}
          onBlur={handleBlur}
          maxLength={config.maxLength}
          placeholder={placeholderText}
          className={`w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 ${inputClassName}`}
        />
      )}
    </div>
  );
};

interface PresetTraitRowProps {
  title: string;
  iconPrefix: string;
  presets: readonly string[];
  activeTraits: string[];
  onAddPreset: (preset: string) => void;
  variant: "purple" | "cyan";
}

/**
 * Gemeinsame Preset-Zeile für Genre-Vorschläge (Fantasy / Sci-Fi)
 */
const PresetTraitRow: React.FC<PresetTraitRowProps> = ({
  title,
  iconPrefix,
  presets,
  activeTraits,
  onAddPreset,
  variant,
}) => {
  const activeSet = new Set(activeTraits.map((t) => t.toLowerCase()));

  const colorStyles =
    variant === "purple"
      ? {
          selected:
            "bg-purple-50 dark:bg-purple-950/40 text-purple-400 border-purple-200 dark:border-purple-800 opacity-60 cursor-default",
          unselected:
            "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-600 hover:text-purple-600 dark:hover:text-purple-300",
        }
      : {
          selected:
            "bg-cyan-50 dark:bg-cyan-950/40 text-cyan-400 border-cyan-200 dark:border-cyan-800 opacity-60 cursor-default",
          unselected:
            "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-300 dark:hover:border-cyan-600 hover:text-cyan-600 dark:hover:text-cyan-300",
        };

  return (
    <div>
      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
        {iconPrefix} {title}:
      </span>
      <div className="flex flex-wrap gap-1">
        {presets.map((preset) => {
          const isSelected = activeSet.has(preset.toLowerCase());
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onAddPreset(preset)}
              disabled={isSelected}
              className={`text-[11px] px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                isSelected ? colorStyles.selected : colorStyles.unselected
              }`}
            >
              + {preset}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface CharacterEditorViewProps {
  activeNode: BinderNode;
  body: string;
  onChangeBody: (newBody: string) => void;
  meta: DocumentMeta | null;
  onChangeMeta: (newMeta: DocumentMeta) => void;
  onRenameTitle?: (newTitle: string) => void;
  availableCharacters?: AvailableCharacter[];
  incomingRelationships?: IncomingRelationship[];
  manuscriptLanguage?: string;
}

interface TabItem {
  id: "profile" | "relations" | "bio";
  labelKey: string;
  labelDefault: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

/**
 * Ermittelt, ob ein Profil bereits Einträge im Fantasy/Sci-Fi-Bereich besitzt.
 */
function hasFantasyScifiData(p: CharacterProfile): boolean {
  return Boolean(
    p.magicAbility?.trim() ||
      p.magicRank?.trim() ||
      p.antiMagic?.trim() ||
      p.psionics?.trim() ||
      p.cybernetics?.trim() ||
      p.specialAbilities?.trim()
  );
}

export const CharacterEditorView: React.FC<CharacterEditorViewProps> = ({
  activeNode,
  body,
  onChangeBody,
  meta,
  onChangeMeta,
  onRenameTitle,
  availableCharacters = [],
  incomingRelationships = [],
  manuscriptLanguage = "de",
}) => {
  const { t } = useTranslation();

  // Root-Erkennung anhand Binder-Operationen statt Regex-Heuristik
  const isRoot = isSystemSectionNode(activeNode);

  const [profile, setProfile] = useState<CharacterProfile>(() => getCharacterProfile(meta));
  const [activeTab, setActiveTab] = useState<"profile" | "relations" | "bio">("profile");
  const [newTrait, setNewTrait] = useState("");
  const [newCustomTraitName, setNewCustomTraitName] = useState("");
  const [newCustomTraitValue, setNewCustomTraitValue] = useState("");
  const [localTitle, setLocalTitle] = useState(activeNode.title || "");

  // P9: Fantasy/Sci-Fi-Bereich standardmäßig eingeklappt, außer mindestens ein Feld ist befüllt
  const [isFantasyScifiOpen, setIsFantasyScifiOpen] = useState(() => hasFantasyScifiData(profile));

  // TTS Sprachausgabe & Stimmen-Preview
  const [showAllVoices, setShowAllVoices] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeNode.id]);

  const effectiveLang = (manuscriptLanguage || "de").slice(0, 2);
  const resolvedVoiceId = resolveVoiceForCharacter(profile.ttsVoiceId, profile.gender, effectiveLang);
  const resolvedVoice = AVAILABLE_VOICES.find((v) => v.id === resolvedVoiceId);
  const resolvedVoiceLabel = resolvedVoice ? resolvedVoice.name : resolvedVoiceId;

  let filteredVoices = showAllVoices
    ? AVAILABLE_VOICES.filter((v) => v.language === effectiveLang)
    : getVoicesForLanguage(effectiveLang, profile.gender);

  // Sicherstellen, dass eine bereits gespeicherte Stimme immer sichtbar bleibt,
  // selbst wenn der Geschlechtsfilter sie sonst ausblenden würde
  if (profile.ttsVoiceId && !filteredVoices.some((v) => v.id === profile.ttsVoiceId)) {
    const savedVoice = AVAILABLE_VOICES.find((v) => v.id === profile.ttsVoiceId);
    if (savedVoice) {
      filteredVoices = [savedVoice, ...filteredVoices];
    }
  }

  const sampleSnippet =
    (profile.ttsVoiceId
      ? AVAILABLE_VOICES.find((v) => v.id === profile.ttsVoiceId)
      : resolvedVoice
    )?.sampleText ||
    t("entities.ttsSampleDefault", "Hallo, das ist eine Stimmprobe für meine Figur in MiraNovel.");

  const handlePreviewVoice = () => {
    if (isPlayingPreview) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingPreview(false);
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(sampleSnippet);
      utterance.rate = profile.ttsSpeed ?? 1.0;
      utterance.lang =
        effectiveLang === "en" ? "en-US" : effectiveLang === "tr" ? "tr-TR" : "de-DE";

      // Bestmögliche Systemstimme nach Sprache und Geschlecht zuweisen
      try {
        const sysVoices = window.speechSynthesis.getVoices();
        const targetGender = profile.gender || (resolvedVoice ? resolvedVoice.gender : "neutral");
        const matchingVoice =
          sysVoices.find((v) => {
            const matchLang = v.lang.toLowerCase().startsWith(effectiveLang);
            if (!matchLang) return false;
            if (targetGender === "female") {
              return /female|zira|hedda|katja|sara|anna|helena|victoria|karen/i.test(v.name);
            }
            if (targetGender === "male") {
              return /male|david|stefan|markus|conrad|george|alex/i.test(v.name);
            }
            return true;
          }) || sysVoices.find((v) => v.lang.toLowerCase().startsWith(effectiveLang));

        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      } catch {
        // Fallback auf Standard-Sprachausgabe
      }

      utterance.onend = () => setIsPlayingPreview(false);
      utterance.onerror = () => setIsPlayingPreview(false);
      setIsPlayingPreview(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const metaRef = useRef(meta);
  metaRef.current = meta;

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const lastSelfSavedProfileJsonRef = useRef<string>(JSON.stringify(profile));

  // P2: Figurenwechsel bereinigt State vollständig, falls der Parent kein key={activeNode.id} übergibt
  useEffect(() => {
    const freshProfile = getCharacterProfile(metaRef.current);
    profileRef.current = freshProfile;
    lastSelfSavedProfileJsonRef.current = JSON.stringify(freshProfile);
    setProfile(freshProfile);
    setActiveTab("profile");
    setNewTrait("");
    setNewCustomTraitName("");
    setNewCustomTraitValue("");
    setLocalTitle(activeNode.title || "");
    setIsFantasyScifiOpen(hasFantasyScifiData(freshProfile));
  }, [activeNode.id, activeNode.title]);

  // Externe Aktualisierungen synchronisieren (z. B. asynchrones Nachladen von Festplatte)
  useEffect(() => {
    if (!meta?.custom?.characterProfile) return;
    if (meta.nodeId && meta.nodeId !== activeNode.id) return;
    const metaProfileJson = meta.custom.characterProfile;
    if (metaProfileJson !== lastSelfSavedProfileJsonRef.current) {
      lastSelfSavedProfileJsonRef.current = metaProfileJson;
      const incoming = getCharacterProfile(meta);
      profileRef.current = incoming;
      setProfile(incoming);
      if (hasFantasyScifiData(incoming)) {
        setIsFantasyScifiOpen(true);
      }
    }
  }, [meta, activeNode.id]);

  const updateProfile = useCallback(
    (patch: Partial<CharacterProfile>) => {
      if (isRoot) return;
      const validated = validateCharacterPatch(patch);
      const updated = { ...profileRef.current, ...validated };
      profileRef.current = updated;
      setProfile(updated);

      const serialized = JSON.stringify(updated);
      lastSelfSavedProfileJsonRef.current = serialized;

      const newMeta = setCharacterProfileInMeta(metaRef.current, activeNode.id, updated);
      metaRef.current = newMeta;
      onChangeMeta(newMeta);
    },
    [activeNode.id, isRoot, onChangeMeta]
  );

  // P4: Titel-Umbenennung nur bei Blur oder Enter, Escape setzt zurück
  const commitTitleChange = () => {
    const trimmed = localTitle.trim();
    const currentTitle = activeNode.title || "";
    if (!trimmed || trimmed === currentTitle) {
      setLocalTitle(currentTitle);
      return;
    }
    setLocalTitle(trimmed);
    onRenameTitle?.(trimmed);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      (e.target as HTMLInputElement).blur();
      commitTitleChange();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setLocalTitle(activeNode.title || "");
      (e.target as HTMLInputElement).blur();
    }
  };

  // P7: Traits-Behandlung mit case-insensitiver Duplikatprüfung
  const handleAddTrait = () => {
    const trimmed = newTrait.trim();
    if (!trimmed) return;
    const existing = profile.traits || [];
    if (existing.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setNewTrait("");
      return;
    }
    updateProfile({ traits: [...existing, trimmed] });
    setNewTrait("");
  };

  const handleRemoveTrait = (traitToRemove: string) => {
    updateProfile({
      traits: (profile.traits || []).filter(
        (t) => t.toLowerCase() !== traitToRemove.toLowerCase()
      ),
    });
  };

  const handleAddPresetTrait = (preset: string) => {
    const existing = profile.traits || [];
    if (existing.some((t) => t.toLowerCase() === preset.toLowerCase())) return;
    updateProfile({ traits: [...existing, preset] });
  };

  // Custom Traits: Enter im Name- oder Wertfeld fügt hinzu, Duplikate vermeiden
  const handleAddCustomTrait = () => {
    const name = newCustomTraitName.trim();
    const value = newCustomTraitValue.trim();
    if (!name) return;
    const current = profile.customTraits || [];
    if (current.some((ct) => ct.name.toLowerCase() === name.toLowerCase())) {
      return;
    }
    const newEntry: CustomTrait = {
      id: generateId("ct"),
      name,
      value,
    };
    updateProfile({ customTraits: [...current, newEntry] });
    setNewCustomTraitName("");
    setNewCustomTraitValue("");
  };

  const handleRemoveCustomTrait = (id: string) => {
    const current = profile.customTraits || [];
    updateProfile({ customTraits: current.filter((t) => t.id !== id) });
  };

  const roleColors: Record<string, string> = {
    protagonist: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    antagonist: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    mentor: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    supporting: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    other: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
  };

  // P3: Root-Knoten („Figuren & Charaktere“) erhält eine reine Übersicht ohne Steckbrief
  if (isRoot) {
    return (
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-y-auto">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white">
                {t("binder.characters", "Figuren & Charaktere")}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t("entities.charactersSubtitle", "Charakter-Profil & Psychologischer Steckbrief")}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 flex-1">
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t("entities.charactersOverviewTitle", "Figuren-Übersicht")} ({availableCharacters.length})
              </h3>
            </div>

            {availableCharacters.length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <User className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t("entities.charactersOverviewEmpty", "Noch keine Figuren angelegt.")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableCharacters.map((char) => (
                  <div
                    key={char.id}
                    className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 shadow-2xs"
                  >
                    <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 text-xs font-semibold">
                      <User className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-medium truncate">{char.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // P5: Konsistenter Rollen-Fallback "supporting"
  const activeRole =
    profile.role && (ALLOWED_ROLES as readonly string[]).includes(profile.role)
      ? profile.role
      : "supporting";

  // Tab-Konfiguration
  const tabItems: TabItem[] = [
    {
      id: "profile",
      labelKey: "entities.characterTabs.profile",
      labelDefault: "Steckbrief & Psychologie",
      icon: Sparkles,
    },
    {
      id: "relations",
      labelKey: "entities.characterTabs.relations",
      labelDefault: "Beziehungen",
      icon: Heart,
      count: profile.relationships?.length || 0,
    },
    {
      id: "bio",
      labelKey: "entities.characterTabs.bio",
      labelDefault: "Biografie & Freitext",
      icon: BookOpen,
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 mr-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
              <User className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <input
                id="char_title_input"
                type="text"
                value={localTitle}
                onChange={(e) => setLocalTitle(e.target.value)}
                onBlur={commitTitleChange}
                onKeyDown={handleTitleKeyDown}
                placeholder={t("entities.characterNamePlaceholder", "Name der Figur...")}
                className="text-2xl font-serif font-bold text-slate-900 dark:text-white bg-transparent w-full focus:outline-none"
              />
              <p className="text-xs text-slate-500 mt-0.5">
                {t("entities.charactersSubtitle", "Charakter-Profil & Psychologischer Steckbrief")}
              </p>
            </div>
          </div>

          {/* P5: Rollen-Auswahl dynamisch über ALLOWED_ROLES gemappt */}
          <div className="flex items-center gap-2">
            <select
              id="char_role_select"
              aria-label={t("entities.role", "Rolle der Figur")}
              value={activeRole}
              onChange={(e) => updateProfile({ role: e.target.value })}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer focus:outline-none ${
                roleColors[activeRole] || roleColors.other
              }`}
            >
              {ALLOWED_ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(`entities.roles.${role}`, role)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tab-Leiste über Array gerendert */}
        <div className="w-full flex gap-2 mt-6">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t(tab.labelKey, tab.labelDefault)}</span>
                {tab.count !== undefined && <span>({tab.count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hauptinhalt */}
      <div className="p-6 w-full flex-1">
        {activeTab === "profile" && (
          <div className="space-y-6">
            {/* Basisdaten Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ProfileField
                config={PROFILE_FIELD_CONFIGS.age}
                value={profile.age || ""}
                onChange={(age) => updateProfile({ age })}
                labelClassName="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1"
                inputClassName="bg-slate-50 dark:bg-slate-800"
              />

              <div>
                <label
                  htmlFor="char_field_gender"
                  className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1"
                >
                  {t("entities.gender", "Geschlecht")}
                </label>
                <select
                  id="char_field_gender"
                  aria-label={t("entities.gender", "Geschlecht")}
                  value={profile.gender || "unknown"}
                  onChange={(e) => updateProfile({ gender: e.target.value as CharacterGender })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                >
                  <option value="female">{t("entities.genders.female", "Weiblich")}</option>
                  <option value="male">{t("entities.genders.male", "Männlich")}</option>
                  <option value="diverse">{t("entities.genders.diverse", "Divers")}</option>
                  <option value="unknown">{t("entities.genders.unknown", "Nicht festgelegt / Unbekannt")}</option>
                </select>
              </div>

              <ProfileField
                config={PROFILE_FIELD_CONFIGS.species}
                value={profile.species || ""}
                onChange={(species) => updateProfile({ species })}
                labelClassName="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1"
                inputClassName="bg-slate-50 dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ProfileField
                config={PROFILE_FIELD_CONFIGS.occupation}
                value={profile.occupation || ""}
                onChange={(occupation) => updateProfile({ occupation })}
                labelClassName="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1"
                inputClassName="bg-slate-50 dark:bg-slate-800"
              />

              <ProfileField
                config={PROFILE_FIELD_CONFIGS.mark}
                value={profile.mark || ""}
                onChange={(mark) => updateProfile({ mark })}
                labelClassName="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1"
                inputClassName="bg-slate-50 dark:bg-slate-800"
              />
            </div>

            {/* TTS-Sprachausgabe & Hörspiel-Stimme */}
            <div className="p-4 rounded-xl border border-sky-200/70 dark:border-sky-900/50 bg-gradient-to-br from-sky-50/40 via-blue-50/20 to-slate-50/30 dark:from-sky-950/30 dark:via-blue-950/20 dark:to-slate-900/40 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-sky-500" />
                    <span>{t("entities.ttsTitle", "Sprachausgabe (TTS)")}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      "entities.ttsDesc",
                      "Stimme und Lesegeschwindigkeit für diese Figur zur Vorlesefunktion und Dialog-Zuordnung."
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Stimmenauswahl mit Geschlechtsfilter */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="char_field_tts_voice"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t("entities.ttsVoice", "Stimme")}
                    </label>
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showAllVoices}
                        onChange={(e) => setShowAllVoices(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-sky-600 focus:ring-sky-500 cursor-pointer"
                      />
                      <span>{t("entities.ttsShowAllVoices", "Alle Stimmen anzeigen")}</span>
                    </label>
                  </div>

                  <select
                    id="char_field_tts_voice"
                    aria-label={t("entities.ttsVoice", "Stimme")}
                    value={profile.ttsVoiceId || ""}
                    onChange={(e) => updateProfile({ ttsVoiceId: e.target.value || null })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
                  >
                    <option value="">
                      {t("entities.ttsVoiceAutoPrefix", "Automatisch:")} {resolvedVoiceLabel} ({t("entities.ttsVoiceAutoGender", "nach Geschlecht")})
                    </option>
                    {filteredVoices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.gender === "female" ? "♀" : v.gender === "male" ? "♂" : "⚥"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Vorlesegeschwindigkeit */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="char_field_tts_speed"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t("entities.ttsSpeed", "Vorlesegeschwindigkeit")}: {(profile.ttsSpeed ?? 1.0).toFixed(2)}x
                    </label>
                    <button
                      type="button"
                      onClick={() => updateProfile({ ttsSpeed: 1.0 })}
                      className="text-[11px] text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {t("common.reset", "Zurücksetzen")}
                    </button>
                  </div>
                  <input
                    id="char_field_tts_speed"
                    aria-label={t("entities.ttsSpeed", "Vorlesegeschwindigkeit")}
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={profile.ttsSpeed ?? 1.0}
                    onChange={(e) => updateProfile({ ttsSpeed: parseFloat(e.target.value) })}
                    className="w-full accent-sky-600 cursor-pointer mt-2"
                  />
                </div>
              </div>

              {/* Stimmtest-Leiste */}
              <div className="flex items-center gap-3 pt-2 border-t border-sky-100 dark:border-sky-900/40">
                <button
                  type="button"
                  onClick={handlePreviewVoice}
                  title={t("entities.ttsPreviewTooltip", "Stimmprobe über lokale System-Sprachausgabe")}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  {isPlayingPreview ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {isPlayingPreview
                      ? t("entities.ttsStopVoice", "Stopp")
                      : t("entities.ttsPreviewVoice", "Stimmprobe anhören")}
                  </span>
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 italic truncate">
                  „{sampleSnippet}“
                </span>
              </div>
            </div>

            {/* Dramaturgischer Kern & Psychologie */}
            <div className="p-4 rounded-xl border border-purple-100 dark:border-purple-950/60 bg-purple-50/30 dark:bg-purple-950/20 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> {t("entities.psychologyTitle", "Dramaturgischer Kern & Psychologie")}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ProfileField
                  config={PROFILE_FIELD_CONFIGS.want}
                  value={profile.want || ""}
                  onChange={(want) => updateProfile({ want })}
                  labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  inputClassName="bg-white dark:bg-slate-800"
                />
                <ProfileField
                  config={PROFILE_FIELD_CONFIGS.need}
                  value={profile.need || ""}
                  onChange={(need) => updateProfile({ need })}
                  labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  inputClassName="bg-white dark:bg-slate-800"
                />
                <ProfileField
                  config={PROFILE_FIELD_CONFIGS.flaw}
                  value={profile.flaw || ""}
                  onChange={(flaw) => updateProfile({ flaw })}
                  labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  inputClassName="bg-white dark:bg-slate-800"
                />
                <ProfileField
                  config={PROFILE_FIELD_CONFIGS.fear}
                  value={profile.fear || ""}
                  onChange={(fear) => updateProfile({ fear })}
                  labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  inputClassName="bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            {/* P9: Magie, Antimagie & Sci-Fi-Fähigkeiten (einklappbar) */}
            <div className="p-4 rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/40 via-purple-50/20 to-slate-50/30 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-900/40 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4 text-indigo-500" />
                    <span>{t("entities.fantasyScifiTitle", "Magie, Antimagie & Sci-Fi-Fähigkeiten")}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      "entities.fantasyScifiDesc",
                      "Spezifische Attribute, magische Begabungen und technologische Augmentierungen für Fantasy- und Sci-Fi-Romane."
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-indigo-500">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <Cpu className="w-3.5 h-3.5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFantasyScifiOpen((prev) => !prev)}
                    aria-expanded={isFantasyScifiOpen}
                    className="px-2.5 py-1 text-xs font-medium rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white/80 dark:bg-slate-800/80 text-indigo-700 dark:text-indigo-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
                  >
                    {isFantasyScifiOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>{t("common.collapse", "Einklappen")}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>{t("common.expand", "Ausklappen")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {isFantasyScifiOpen && (
                <>
                  {/* Fantasy / Magie & Antimagie Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.magicAbility}
                      value={profile.magicAbility || ""}
                      onChange={(magicAbility) => updateProfile({ magicAbility })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.magicRank}
                      value={profile.magicRank || ""}
                      onChange={(magicRank) => updateProfile({ magicRank })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.antiMagic}
                      value={profile.antiMagic || ""}
                      onChange={(antiMagic) => updateProfile({ antiMagic })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Sci-Fi, Psionik & Cybernetics Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.psionics}
                      value={profile.psionics || ""}
                      onChange={(psionics) => updateProfile({ psionics })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.cybernetics}
                      value={profile.cybernetics || ""}
                      onChange={(cybernetics) => updateProfile({ cybernetics })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                    <ProfileField
                      config={PROFILE_FIELD_CONFIGS.specialAbilities}
                      value={profile.specialAbilities || ""}
                      onChange={(specialAbilities) => updateProfile({ specialAbilities })}
                      labelClassName="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1"
                      inputClassName="bg-white dark:bg-slate-800 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Charaktereigenschaften & Schnell-Vorschläge */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                {t("entities.traitsTitle", "Charaktereigenschaften & Tags")}
              </label>

              {/* Aktive Tags (key={trait} statt key={idx}) */}
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {(profile.traits || []).length > 0 ? (
                  (profile.traits || []).map((trait) => (
                    <span
                      key={trait}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 shadow-2xs font-medium"
                    >
                      <Tag className="w-3 h-3" /> {trait}
                      <button
                        type="button"
                        onClick={() => handleRemoveTrait(trait)}
                        className="hover:text-red-500 ml-0.5 cursor-pointer"
                        title={t("common.remove", "Entfernen")}
                        aria-label={t("common.remove", "Entfernen")}
                      >
                        ×
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 italic">
                    {t("entities.noTraits", "Noch keine Eigenschaften hinzugefügt.")}
                  </span>
                )}
              </div>

              {/* Tag Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label={t("entities.traitsTitle", "Charaktereigenschaft")}
                  value={newTrait}
                  onChange={(e) => setNewTrait(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTrait())}
                  placeholder={t("entities.traitPlaceholder", "Neue Eigenschaft (z. B. loyal, zynisch, ehrgeizig)...")}
                  className="flex-1 text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
                <button
                  type="button"
                  onClick={handleAddTrait}
                  className="px-3 py-2 text-xs rounded-lg bg-purple-600 text-white font-medium hover:bg-purple-700 cursor-pointer shadow-2xs"
                >
                  {t("common.add", "Hinzufügen")}
                </button>
              </div>

              {/* Schnellauswahl-Vorschläge über PresetTraitRow gerendert */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                <PresetTraitRow
                  title={t("entities.presetsFantasy", "Fantasy-Vorschläge")}
                  iconPrefix="✨"
                  presets={FANTASY_TRAIT_PRESETS}
                  activeTraits={profile.traits || []}
                  onAddPreset={handleAddPresetTrait}
                  variant="purple"
                />
                <PresetTraitRow
                  title={t("entities.presetsScifi", "Sci-Fi-Vorschläge")}
                  iconPrefix="🚀"
                  presets={SCIFI_TRAIT_PRESETS}
                  activeTraits={profile.traits || []}
                  onAddPreset={handleAddPresetTrait}
                  variant="cyan"
                />
              </div>
            </div>

            {/* Zusätzliche Spezialattribute (Custom Traits) */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-500" />
                <span>{t("entities.customTraitsSection", "Spezial-Attribute (Name & Wert)")}</span>
              </h4>

              {/* Vorhandene Custom Traits */}
              {profile.customTraits && profile.customTraits.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {profile.customTraits.map((trait) => (
                    <span
                      key={trait.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-2xs"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{trait.name}:</span>
                      <span className="text-slate-600 dark:text-slate-400">{trait.value}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomTrait(trait.id)}
                        className="text-slate-400 hover:text-red-500 ml-1 cursor-pointer"
                        title={t("common.remove", "Entfernen")}
                        aria-label={t("common.remove", "Entfernen")}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Add Custom Trait Form (Enter-Taste fügt hinzu) */}
              <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                <input
                  type="text"
                  aria-label={t("entities.customTraitNamePlaceholder", "Attribut (z. B. Mana-Regeneration)")}
                  value={newCustomTraitName}
                  maxLength={60}
                  onChange={(e) => setNewCustomTraitName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomTrait())}
                  placeholder={t("entities.customTraitNamePlaceholder", "Attribut (z. B. Mana-Regeneration)...")}
                  className="w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
                <input
                  type="text"
                  aria-label={t("entities.customTraitValuePlaceholder", "Wert (z. B. +50% bei Neumond)")}
                  value={newCustomTraitValue}
                  maxLength={200}
                  onChange={(e) => setNewCustomTraitValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomTrait())}
                  placeholder={t("entities.customTraitValuePlaceholder", "Wert (z. B. +50% bei Neumond)...")}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTrait}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-1 transition cursor-pointer shrink-0 shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t("common.add", "Hinzufügen")}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "relations" && (
          <CharacterRelationsTab
            relationships={profile.relationships || []}
            onChange={(relationships) => updateProfile({ relationships })}
            availableCharacters={availableCharacters}
            currentCharacterId={activeNode.id}
            incomingRelationships={incomingRelationships}
          />
        )}

        {activeTab === "bio" && (
          <div className="space-y-2 h-full flex flex-col">
            <label
              htmlFor="char_field_bio"
              className="text-xs font-semibold text-slate-500 uppercase tracking-wider block"
            >
              {t("entities.bioLabel", "Ausführliche Biografie, Hintergrund & Notizen")}
            </label>
            <textarea
              id="char_field_bio"
              rows={16}
              value={body}
              onChange={(e) => onChangeBody(e.target.value)}
              placeholder={t("entities.bioPlaceholder", "Lebenslauf, Herkunft, Meilensteine im Leben der Figur...")}
              className="flex-1 w-full text-sm font-serif leading-relaxed p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none resize-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};
