import { CodexEntry } from "../../types/codex";
import { DocumentMeta } from "../../types/project";
import { resolveEntities, escapeRegex, matchesWordBoundary } from "./entityResolver";

export { escapeRegex, matchesWordBoundary };

/**
 * Zählt das exakte Vorkommen eines Begriffs im Text unter Beachtung von Wortgrenzen.
 */
export function countOccurrences(text: string, term: string): number {
  if (!text || !term) return 0;
  const trimmed = term.trim();
  if (trimmed.length === 0) return 0;

  const escaped = escapeRegex(trimmed);
  try {
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
    const matches = text.match(regex);
    return matches ? matches.length : 0;
  } catch {
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = text.match(regex);
    return matches ? matches.length : 0;
  }
}

export interface MentionedEntity {
  id: string;
  name: string;
  category: string;
  count: number;
}

export function findMentionedEntities(
  text: string,
  entries: CodexEntry[]
): {
  mentionedCharacters: MentionedEntity[];
  mentionedLocations: MentionedEntity[];
} {
  const characters = resolveEntities(text, entries, "character");
  const locations = resolveEntities(text, entries, "location");

  const mentionedCharacters: MentionedEntity[] = characters.map((c) => ({
    id: c.id,
    name: c.name,
    category: "character",
    count: c.count,
  }));

  const mentionedLocations: MentionedEntity[] = locations.map((l) => ({
    id: l.id,
    name: l.name,
    category: "location",
    count: l.count,
  }));

  return { mentionedCharacters, mentionedLocations };
}

export interface ContinuityIssue {
  id: string;
  severity: "ok" | "info" | "warning" | "error";
  titleKey: string;
  defaultTitle: string;
  messageKey: string;
  defaultMessage: string;
  params?: Record<string, string | number>;
}

export function runContinuityChecks(
  docBody: string,
  docMeta: DocumentMeta | null,
  words: number,
  mentionedChars: MentionedEntity[],
  mentionedLocs: MentionedEntity[]
): ContinuityIssue[] {
  const issues: ContinuityIssue[] = [];

  // 1. Status vs. Wortanzahl (Widerspruch bei als fertig markierten leeren Szenen)
  const isDone = docMeta?.status?.toLowerCase() === "done" || docMeta?.status?.toLowerCase() === "fertig";
  if (isDone && words < 30) {
    issues.push({
      id: "status-wordcount-mismatch",
      severity: "error",
      titleKey: "intelligence.statusConflictTitle",
      defaultTitle: "Status-Widerspruch",
      messageKey: "intelligence.emptyContentWarning",
      defaultMessage: "Szene ist als fertig markiert, enthält aber nur {{words}} Wörter.",
      params: { words },
    });
  }

  // 2. POV-Konsistenzprüfung (Perspektivfigur)
  const povChar = docMeta?.pov?.trim();
  if (povChar) {
    const isPovPresent = matchesWordBoundary(docBody, povChar);
    if (!isPovPresent && words > 50) {
      issues.push({
        id: "pov-missing",
        severity: "warning",
        titleKey: "intelligence.povConflictTitle",
        defaultTitle: "Perspektiv-Diskrepanz (POV)",
        messageKey: "intelligence.povMismatch",
        defaultMessage: "POV-Figur „{{name}}“ wird im Szenentext nicht namentlich erwähnt.",
        params: { name: povChar },
      });
    } else if (isPovPresent) {
      issues.push({
        id: "pov-ok",
        severity: "ok",
        titleKey: "intelligence.povOkTitle",
        defaultTitle: "Perspektivträger (POV)",
        messageKey: "intelligence.povConfirmed",
        defaultMessage: "„{{name}}“ führt durch die Szene.",
        params: { name: povChar },
      });
    }
  }

  // 3. Figuren-Präsenz
  if (mentionedChars.length > 0) {
    issues.push({
      id: "characters-present",
      severity: "ok",
      titleKey: "binder.characters",
      defaultTitle: "Erkannte Figuren",
      messageKey: "intelligence.charactersFound",
      defaultMessage: "{{count}} Figuren im Text identifiziert.",
      params: { count: mentionedChars.length },
    });
  } else if (words > 150) {
    issues.push({
      id: "no-characters",
      severity: "info",
      titleKey: "binder.characters",
      defaultTitle: "Figurenpräsenz",
      messageKey: "intelligence.noCharactersMentioned",
      defaultMessage: "Keine bekannten Figuren aus dem Story-Bible-Katalog im Text gefunden.",
    });
  }

  // 4. Schauplatz-Präsenz
  if (mentionedLocs.length > 0) {
    issues.push({
      id: "locations-present",
      severity: "ok",
      titleKey: "binder.world",
      defaultTitle: "Schauplatz",
      messageKey: "intelligence.locationsFound",
      defaultMessage: "{{count}} Orte identifiziert: {{names}}.",
      params: {
        count: mentionedLocs.length,
        names: mentionedLocs.map((l) => l.name).join(", "),
      },
    });
  } else {
    issues.push({
      id: "no-location",
      severity: "info",
      titleKey: "binder.world",
      defaultTitle: "Schauplatz",
      messageKey: "intelligence.noLocationsMentioned",
      defaultMessage: "Kein spezifischer Schauplatz aus der Weltenbau-Datenbank im Text erwähnt.",
    });
  }

  // 5. Synopsis-Vollständigkeit
  const hasSynopsis = Boolean(docMeta?.synopsis?.trim());
  if (hasSynopsis) {
    issues.push({
      id: "synopsis-ok",
      severity: "ok",
      titleKey: "inspector.synopsis",
      defaultTitle: "Synopsis",
      messageKey: "intelligence.synopsisPresent",
      defaultMessage: "Szenenzusammenfassung vorhanden.",
    });
  } else if (words > 300) {
    issues.push({
      id: "synopsis-missing",
      severity: "warning",
      titleKey: "inspector.synopsis",
      defaultTitle: "Synopsis fehlt",
      messageKey: "intelligence.synopsisRecommended",
      defaultMessage: "Szene hat {{words}} Wörter, besitzt aber noch keine Zusammenfassung für das Manuskript-Outlining.",
      params: { words },
    });
  }

  return issues;
}
