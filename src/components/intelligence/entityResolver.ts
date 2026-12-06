import { CodexEntry } from "../../types/codex";

export interface DetectedEntity {
  id: string;
  name: string;
  category: string;
  count: number;
  matchedPhrases: string[];
}

export interface MatchSpan {
  start: number;
  end: number;
  entityId: string;
  category: string;
  primaryName: string;
  matchedText: string;
}

/**
 * Escaped reguläre Ausdrücke sicher.
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Erstellt eine Regex mit Unicode-Wortgrenzen für die Erkennung von Namen,
 * insbesondere für deutsche Umlaute (ä, ö, ü, ß) und türkische Sonderzeichen (ç, ğ, ı, İ, ö, ş, ü).
 */
export function createUnicodeWordBoundaryRegex(term: string): RegExp {
  const escaped = escapeRegex(term.trim());
  try {
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
  } catch {
    return new RegExp(`\\b${escaped}\\b`, "gi");
  }
}

/**
 * Prüft, ob ein Begriff als eigenständiges Wort im Text vorkommt.
 */
export function matchesWordBoundary(text: string, term: string): boolean {
  if (!text || !term) return false;
  const trimmed = term.trim();
  if (trimmed.length === 0) return false;

  const regex = createUnicodeWordBoundaryRegex(trimmed);
  return regex.test(text);
}

/**
 * Erkennt Entitäten im Text mit:
 * - Vollständiger Unicode-Unterstützung (Deutsch, Türkisch etc.)
 * - Mehrteiligen Namen & Alias-Unterstützung
 * - Überlappungs-Vermeidung (längste Namen werden priorisiert, Sub-Strings nicht doppelt gezählt)
 */
export function resolveEntities(
  text: string,
  entries: CodexEntry[],
  categoryFilter?: string
): DetectedEntity[] {
  if (!text || !entries || entries.length === 0) return [];

  const filteredEntries = categoryFilter
    ? entries.filter((e) => e.category === categoryFilter)
    : entries;

  // 1. Sammle alle Phrasen (Hauptname + Aliase) mit Entitäts-Metadaten
  interface Candidate {
    phrase: string;
    entityId: string;
    primaryName: string;
    category: string;
  }

  const candidates: Candidate[] = [];

  for (const entry of filteredEntries) {
    if (entry.name && entry.name.trim().length > 0) {
      candidates.push({
        phrase: entry.name.trim(),
        entityId: entry.id,
        primaryName: entry.name.trim(),
        category: entry.category,
      });
    }

    if (Array.isArray(entry.aliases)) {
      for (const alias of entry.aliases) {
        if (alias && alias.trim().length > 0) {
          candidates.push({
            phrase: alias.trim(),
            entityId: entry.id,
            primaryName: entry.name.trim(),
            category: entry.category,
          });
        }
      }
    }
  }

  // 2. Sortiere nach Phrasenlänge absteigend (längere Namen haben Vorrang vor Teilnamen)
  candidates.sort((a, b) => b.phrase.length - a.phrase.length);

  // 3. Finde alle Vorkommnisse im Text
  const rawSpans: MatchSpan[] = [];

  for (const cand of candidates) {
    const regex = createUnicodeWordBoundaryRegex(cand.phrase);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      rawSpans.push({
        start,
        end,
        entityId: cand.entityId,
        category: cand.category,
        primaryName: cand.primaryName,
        matchedText: cand.phrase,
      });
    }
  }

  // 4. Sortiere gefundene Spans: längere Matches zuerst, bei gleicher Länge frühere Position
  rawSpans.sort((a, b) => {
    const lenA = a.end - a.start;
    const lenB = b.end - b.start;
    if (lenB !== lenA) return lenB - lenA;
    return a.start - b.start;
  });

  // 5. Greedy Non-Overlapping Filter: Akzeptiere Treffer nur, wenn sie nicht mit längeren überlappen
  const acceptedSpans: MatchSpan[] = [];

  for (const span of rawSpans) {
    const hasOverlap = acceptedSpans.some(
      (accepted) => Math.max(span.start, accepted.start) < Math.min(span.end, accepted.end)
    );
    if (!hasOverlap) {
      acceptedSpans.push(span);
    }
  }

  // 6. Aggregiere nach Entitäts-ID
  const entityMap = new Map<
    string,
    {
      id: string;
      name: string;
      category: string;
      count: number;
      matchedPhrases: Set<string>;
    }
  >();

  for (const span of acceptedSpans) {
    let item = entityMap.get(span.entityId);
    if (!item) {
      item = {
        id: span.entityId,
        name: span.primaryName,
        category: span.category,
        count: 0,
        matchedPhrases: new Set<string>(),
      };
      entityMap.set(span.entityId, item);
    }
    item.count += 1;
    item.matchedPhrases.add(span.matchedText);
  }

  return Array.from(entityMap.values())
    .map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      count: item.count,
      matchedPhrases: Array.from(item.matchedPhrases),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface ResolvedSceneEntities {
  assignedCharacters: CodexEntry[];
  detectedCharacters: DetectedEntity[];
  allCharacters: {
    entry: CodexEntry;
    isAssigned: boolean;
    isDetected: boolean;
    mentionCount: number;
  }[];
  assignedLocations: CodexEntry[];
  detectedLocations: DetectedEntity[];
  allLocations: {
    entry: CodexEntry;
    isAssigned: boolean;
    isDetected: boolean;
    mentionCount: number;
  }[];
}

/**
 * Löst sowohl zugeordnete als auch erkannte Figuren und Schauplätze auf.
 * Manuell bestätigte Zuordnungen werden niemals durch die automatische Erkennung überschrieben.
 */
export function resolveSceneEntities(
  text: string,
  entries: CodexEntry[],
  assignedCharacterIds: string[] = [],
  assignedLocationIds: string[] = []
): ResolvedSceneEntities {
  const detectedChars = resolveEntities(text, entries, "character");
  const detectedLocs = resolveEntities(text, entries, "location");

  const characterEntries = entries.filter((e) => e.category === "character");
  const locationEntries = entries.filter((e) => e.category === "location");

  const assignedCharSet = new Set(assignedCharacterIds);
  const assignedLocSet = new Set(assignedLocationIds);

  const detectedCharMap = new Map(detectedChars.map((d) => [d.id, d]));
  const detectedLocMap = new Map(detectedLocs.map((d) => [d.id, d]));

  const assignedCharacters = characterEntries.filter((c) => assignedCharSet.has(c.id));
  const assignedLocations = locationEntries.filter((l) => assignedLocSet.has(l.id));

  // Umfassende Übersicht aller relevanten Figuren
  const allCharacters = characterEntries
    .filter((c) => assignedCharSet.has(c.id) || detectedCharMap.has(c.id))
    .map((c) => ({
      entry: c,
      isAssigned: assignedCharSet.has(c.id),
      isDetected: detectedCharMap.has(c.id),
      mentionCount: detectedCharMap.get(c.id)?.count || 0,
    }))
    .sort((a, b) => {
      if (a.isAssigned !== b.isAssigned) return a.isAssigned ? -1 : 1;
      return b.mentionCount - a.mentionCount || a.entry.name.localeCompare(b.entry.name);
    });

  const allLocations = locationEntries
    .filter((l) => assignedLocSet.has(l.id) || detectedLocMap.has(l.id))
    .map((l) => ({
      entry: l,
      isAssigned: assignedLocSet.has(l.id),
      isDetected: detectedLocMap.has(l.id),
      mentionCount: detectedLocMap.get(l.id)?.count || 0,
    }))
    .sort((a, b) => {
      if (a.isAssigned !== b.isAssigned) return a.isAssigned ? -1 : 1;
      return b.mentionCount - a.mentionCount || a.entry.name.localeCompare(b.entry.name);
    });

  return {
    assignedCharacters,
    detectedCharacters: detectedChars,
    allCharacters,
    assignedLocations,
    detectedLocations: detectedLocs,
    allLocations,
  };
}
