/**
 * Standardisierte Figuren- und Welt-Profile für MiraNovel.
 *
 * Beinhaltet typisierte Figurenbeziehungen, Worldbuilding-Kategorien
 * sowie strukturierte Recherche-Profile.
 */

export type StandardRelationType =
  | "friend"
  | "enemy"
  | "rival"
  | "family"
  | "parent"
  | "child"
  | "sibling"
  | "romantic"
  | "spouse"
  | "mentor"
  | "student"
  | "colleague"
  | "ally"
  | "neutral";

/**
 * Unterstützt Standard-Beziehungstypen, erlaubt aber auch benutzerdefinierte Bezeichnungen.
 */
export type RelationType = StandardRelationType | (string & {});

export interface CharacterRelationship {
  id: string;
  sourceCharacterId?: string;
  targetCharacterId?: string;
  targetCharacterName: string;
  relationType: RelationType;
  description: string;
  bidirectional?: boolean;
  reverseRelationType?: RelationType;
  strength?: number; // z.B. -5 (Feindschaft) bis +5 (Tiefe Bindung)
}

export type CharacterGender = "female" | "male" | "diverse" | "unknown";

export interface CharacterProfile {
  avatarUrl?: string;
  role?: string;
  age?: string;
  gender?: CharacterGender;
  species?: string; // z. B. Mensch, Elf, Android, Klon, Alien, Zwerg
  occupation?: string;
  want?: string;
  need?: string;
  flaw?: string;
  fear?: string;
  mark?: string;
  traits?: string[];
  relationships?: CharacterRelationship[];

  // Fantasy & Sci-Fi Eigenschaften
  magicAbility?: string; // Magiebegabung & Magieart (z. B. Elementarmagie, Nekromantie, Runen)
  magicRank?: string; // Magiestufe / Manapool / Rang (z. B. Meister, 4. Zirkel, Rang S)
  antiMagic?: string; // Antimagie / Bannung / Dämpfung (z. B. Antimagie-Aura, Magieimmunität, Bannfluch)
  psionics?: string; // Psionik / Mentalkräfte (z. B. Telepathie, Telekinese, Gedankenkontrolle)
  cybernetics?: string; // Cyberware / Augmentierungen (z. B. Neural-Interface, Cyber-Arm, Naniten)
  specialAbilities?: string; // Besondere Begabungen, Waffen & Artefakte
  customTraits?: CustomTrait[]; // Frei definierbare Spezialattribute (Name: Wert)

  // TTS-Einstellungen (Sprachausgabe)
  ttsVoiceId?: string | null;
  ttsLanguage?: "de" | "en" | "tr";
  ttsSpeed?: number;
}

export const FANTASY_TRAIT_PRESETS = [
  "Magiebegabt",
  "Antimagie",
  "Bannwirker",
  "Elementarmagier",
  "Nekromant",
  "Gestaltwandler",
  "Klingenmeister",
  "Runenschmied",
  "Dämonenblut",
  "Heiler",
  "Drachenblut",
  "Alchemist",
] as const;

export const SCIFI_TRAIT_PRESETS = [
  "Cyborg",
  "Psioniker",
  "Netrunner",
  "KI-Synthetik",
  "Genmodifiziert",
  "Pilot",
  "Klon",
  "Telepath",
  "Augmentiert",
  "Technomant",
  "Bioniker",
  "Exoskelett-Träger",
] as const;

export interface CustomTrait {
  id: string;
  name: string;
  value: string;
}

export type WorldCategory = "location" | "faction" | "magic" | "lore" | "era";

export interface EntityLink {
  id: string;
  name: string;
  type: "character" | "location" | "scene" | "other";
  role?: string;
}

export interface WorldProfile {
  imageUrl?: string;
  category?: WorldCategory | string;
  locationType?: string;
  dangerLevel?: number;
  accessibility?: string;
  atmosphere?: string;
  secrets?: string;
  rulerOrOwner?: string;

  // Faction fields
  factionLeader?: string;
  factionType?: string;
  factionInfluence?: string;
  factionIdeology?: string;

  // Magic & Tech fields
  magicSource?: string;
  magicCostOrLimit?: string;
  magicRarity?: string;

  // Lore & Era fields
  loreEra?: string;
  loreSignificance?: string;

  // Links to characters, locations, and scenes
  linkedEntities?: EntityLink[];
  customTraits?: CustomTrait[];
}

export type ResearchSourceType =
  | "web"
  | "book"
  | "interview"
  | "paper"
  | "archive"
  | "note"
  | "other";

export interface ResearchProfile {
  sourceType?: ResearchSourceType | string;
  sourceUrlOrRef?: string;
  authorOrOrigin?: string;
  publicationDate?: string;
  publisher?: string;
  pageRangeOrCitation?: string;
  accessDate?: string;
  doiOrIsbn?: string;
  keyTakeaway?: string;
  tags?: string[];
  status?: "draft" | "verified" | "to_check";
}
