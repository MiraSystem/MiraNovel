/**
 * Codex- und Story-Bible-Typdefinitionen für MiraNovel.
 *
 * Verwaltet Figuren, Schauplätze, Gegenstände, Fraktionen und Lore
 * mit erweiterbaren Kategorien, dynamischen Feldtypen und referentiellen Verknüpfungen.
 */

export type StandardCodexCategory =
  | "character"
  | "location"
  | "item"
  | "faction"
  | "lore"
  | "event"
  | "concept"
  | "magic";

/**
 * Unterstützt Standard-Kategorien mit automatischer Autovervollständigung,
 * erlaubt aber auch benutzerdefinierte Erweiterungskategorien.
 */
export type CodexCategory = StandardCodexCategory | (string & {});

/**
 * Dynamische Feldwerte: Unterstützt primitive Typen, Listen und strukturierte Objekte.
 */
export type CodexFieldValue =
  | string
  | number
  | boolean
  | string[]
  | Record<string, unknown>;

/**
 * Verknüpfung / Referenz zwischen Codex-Einträgen über eindeutige IDs.
 */
export interface CodexReference {
  targetId: string;
  relationType?: string;
  notes?: string;
}

export interface CodexFrontmatter {
  id: string;
  category: CodexCategory;
  name: string;
  aliases: string[];
  image?: string;
  tags: string[];
  fields: Record<string, string>;
  dynamicFields?: Record<string, CodexFieldValue>;
  relatedEntryIds?: string[];
  references?: CodexReference[];
}

export interface CodexEntry {
  id: string;
  category: CodexCategory;
  name: string;
  aliases: string[];
  image?: string;
  tags: string[];
  fields: Record<string, string>;
  dynamicFields?: Record<string, CodexFieldValue>;
  relatedEntryIds?: string[];
  references?: CodexReference[];
  body: string;
}
