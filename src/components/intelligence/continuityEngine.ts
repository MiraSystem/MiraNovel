import { BinderNode, DocumentMeta } from "../../types/project";
import { CodexEntry } from "../../types/codex";
import { DetectedEntity } from "./entityResolver";

export type ContinuitySeverity = "ok" | "info" | "warning" | "error";

export interface ContinuityIssue {
  id: string;
  severity: ContinuitySeverity;
  sceneIds: string[];
  titleKey: string;
  defaultTitle: string;
  messageKey: string;
  defaultMessage: string;
  suggestionKey?: string;
  defaultSuggestion?: string;
  params?: Record<string, string | number>;
}

export interface ContinuityCheckContext {
  currentNode: BinderNode;
  currentMeta: DocumentMeta;
  words: number;
  chars: number;
  body: string;
  allManuscriptNodes?: BinderNode[];
  allMetas?: Record<string, DocumentMeta>;
  codexEntries: CodexEntry[];
  detectedCharacters?: DetectedEntity[];
  detectedLocations?: DetectedEntity[];
}

/**
 * Kontinuitäts-Engine Version 2:
 * Vollständig modular, testbar und regelbasiert.
 * Erzeugt ausschließlich begründete Meldungen auf Basis strukturierter Daten.
 * Erzeugt KEINE Warnung, wenn eine POV-Figur nicht namentlich im Text genannt wird (z. B. Ich-Erzähler).
 */
export function runContinuityEngine(ctx: ContinuityCheckContext): ContinuityIssue[] {
  const issues: ContinuityIssue[] = [];
  const {
    currentNode,
    currentMeta,
    words,
    allManuscriptNodes = [],
    allMetas = {},
    codexEntries,
    detectedCharacters = [],
    detectedLocations: _detectedLocations = [],
  } = ctx;

  const characterEntries = codexEntries.filter((c) => c.category === "character");
  const locationEntries = codexEntries.filter((c) => c.category === "location");

  const characterMap = new Map(characterEntries.map((c) => [c.id, c]));
  const locationMap = new Map(locationEntries.map((l) => [l.id, l]));

  // 1. Status vs. Wortanzahl (Widerspruch bei als fertig deklarierten leeren Szenen)
  const isDone =
    currentMeta.status?.toLowerCase() === "done" ||
    currentMeta.status?.toLowerCase() === "fertig" ||
    currentMeta.status?.toLowerCase() === "final";

  if (isDone && words < 30) {
    issues.push({
      id: "status-wordcount-mismatch",
      severity: "error",
      sceneIds: [currentNode.id],
      titleKey: "intelligence.statusConflictTitle",
      defaultTitle: "Status-Widerspruch",
      messageKey: "intelligence.emptyContentWarning",
      defaultMessage: "Szene ist als fertig markiert, enthält aber nur {{words}} Wörter.",
      suggestionKey: "intelligence.statusConflictSuggestion",
      defaultSuggestion: "Setze den Status zurück auf 'In Arbeit' oder vervollständige den Szenentext.",
      params: { words },
    });
  }

  // 2. Ungültige Figurenreferenzen (Gelöschte oder nicht gefundene Codex-IDs)
  if (currentMeta.povCharacterId && !characterMap.has(currentMeta.povCharacterId)) {
    issues.push({
      id: `invalid-pov-ref-${currentMeta.povCharacterId}`,
      severity: "error",
      sceneIds: [currentNode.id],
      titleKey: "intelligence.invalidCharRefTitle",
      defaultTitle: "Ungültige POV-Figurenreferenz",
      messageKey: "intelligence.invalidPovRefDesc",
      defaultMessage:
        "Die zugewiesene POV-Figur (ID: {{id}}) existiert nicht mehr im Codex.",
      suggestionKey: "intelligence.invalidRefSuggestion",
      defaultSuggestion: "Wähle eine existierende Figur im Inspektor oder lege sie neu im Codex an.",
      params: { id: currentMeta.povCharacterId },
    });
  }

  if (Array.isArray(currentMeta.characterIds)) {
    for (const charId of currentMeta.characterIds) {
      if (!characterMap.has(charId)) {
        issues.push({
          id: `invalid-character-ref-${charId}`,
          severity: "error",
          sceneIds: [currentNode.id],
          titleKey: "intelligence.invalidCharRefTitle",
          defaultTitle: "Ungültige Figurenreferenz",
          messageKey: "intelligence.invalidCharRefDesc",
          defaultMessage:
            "Die zugeordnete Figur (ID: {{id}}) wurde aus der Story-Bible gelöscht.",
          suggestionKey: "intelligence.invalidRefSuggestion",
          defaultSuggestion: "Entferne die ungültige Zuordnung aus der Szenen-Intelligenz.",
          params: { id: charId },
        });
      }
    }
  }

  // 3. Ungültige Schauplatzreferenzen
  if (currentMeta.settingLocationId && !locationMap.has(currentMeta.settingLocationId)) {
    issues.push({
      id: `invalid-location-ref-${currentMeta.settingLocationId}`,
      severity: "error",
      sceneIds: [currentNode.id],
      titleKey: "intelligence.invalidLocRefTitle",
      defaultTitle: "Ungültige Schauplatzreferenz",
      messageKey: "intelligence.invalidLocRefDesc",
      defaultMessage:
        "Der eingetragene Schauplatz (ID: {{id}}) existiert nicht in der Weltenbau-Datenbank.",
      suggestionKey: "intelligence.invalidRefSuggestion",
      defaultSuggestion: "Aktualisiere den Schauplatz im Inspektor.",
      params: { id: currentMeta.settingLocationId },
    });
  }

  if (Array.isArray(currentMeta.locationIds)) {
    for (const locId of currentMeta.locationIds) {
      if (!locationMap.has(locId)) {
        issues.push({
          id: `invalid-location-ref-${locId}`,
          severity: "error",
          sceneIds: [currentNode.id],
          titleKey: "intelligence.invalidLocRefTitle",
          defaultTitle: "Ungültige Schauplatzreferenz",
          messageKey: "intelligence.invalidLocRefDesc",
          defaultMessage:
            "Der zugeordnete Ort (ID: {{id}}) wurde im Codex nicht gefunden.",
          suggestionKey: "intelligence.invalidRefSuggestion",
          defaultSuggestion: "Passe die Schauplatzzuordnungen an.",
          params: { id: locId },
        });
      }
    }
  }

  // 4. Konflikt zwischen POV und bestätigten Figuren
  if (currentMeta.povCharacterId) {
    const povChar = characterMap.get(currentMeta.povCharacterId);
    const povName = povChar?.name || currentMeta.pov || "Unbekannt";

    if (
      Array.isArray(currentMeta.characterIds) &&
      currentMeta.characterIds.length > 0 &&
      !currentMeta.characterIds.includes(currentMeta.povCharacterId)
    ) {
      issues.push({
        id: "pov-not-in-confirmed-characters",
        severity: "warning",
        sceneIds: [currentNode.id],
        titleKey: "intelligence.povNotInConfirmedTitle",
        defaultTitle: "POV nicht in zugeordneten Figuren",
        messageKey: "intelligence.povNotInConfirmedDesc",
        defaultMessage:
          "„{{name}}“ ist als POV festgelegt, aber nicht in den zugeordneten Figuren dieser Szene enthalten.",
        suggestionKey: "intelligence.addPovToConfirmedSuggestion",
        defaultSuggestion: "Füge die POV-Figur zu den bestätigten Figuren der Szene hinzu.",
        params: { name: povName },
      });
    }

    // Bestätigung der POV-Figur:
    // WICHTIG: KEINE Warnung erzeugen, wenn der Name nicht im Text steht (z.B. Ich-Erzähler)!
    issues.push({
      id: "pov-confirmed",
      severity: "ok",
      sceneIds: [currentNode.id],
      titleKey: "intelligence.povOkTitle",
      defaultTitle: "Perspektivträger (POV)",
      messageKey: "intelligence.povConfirmedNotice",
      defaultMessage:
        "„{{name}}“ führt durch die Szene (unterstützt auch Ich-Perspektive ohne Eigennamennennung).",
      params: { name: povName },
    });
  }

  // 5. Fehlende strukturierte Metadaten bei substanziellen Szenen (> 150 Wörter)
  if (words > 150) {
    if (!currentMeta.pov?.trim() && !currentMeta.povCharacterId) {
      issues.push({
        id: "missing-pov",
        severity: "info",
        sceneIds: [currentNode.id],
        titleKey: "intelligence.missingPovTitle",
        defaultTitle: "Keine POV-Figur festgelegt",
        messageKey: "intelligence.missingPovDesc",
        defaultMessage:
          "Für diese Szene ist noch keine Perspektivfigur (POV) im Inspektor ausgewählt.",
        suggestionKey: "intelligence.missingPovSuggestion",
        defaultSuggestion: "Wähle im Inspektor oder in der Szenen-Intelligenz die führende Figur aus.",
      });
    }

    if (!currentMeta.setting?.trim() && !currentMeta.settingLocationId) {
      issues.push({
        id: "missing-setting",
        severity: "info",
        sceneIds: [currentNode.id],
        titleKey: "intelligence.missingSettingTitle",
        defaultTitle: "Kein Schauplatz festgelegt",
        messageKey: "intelligence.missingSettingDesc",
        defaultMessage:
          "Der Szene wurde noch kein konkreter Handlungsort zugeordnet.",
        suggestionKey: "intelligence.missingSettingSuggestion",
        defaultSuggestion: "Ordne der Szene einen Ort aus der Weltenbau-Datenbank zu.",
      });
    }
  }

  // 6. Synopsis-Vollständigkeit
  if (currentMeta.synopsis?.trim()) {
    issues.push({
      id: "synopsis-ok",
      severity: "ok",
      sceneIds: [currentNode.id],
      titleKey: "inspector.synopsis",
      defaultTitle: "Synopsis",
      messageKey: "intelligence.synopsisPresent",
      defaultMessage: "Szenenzusammenfassung vorhanden.",
    });
  } else if (words > 300) {
    issues.push({
      id: "synopsis-missing",
      severity: "warning",
      sceneIds: [currentNode.id],
      titleKey: "inspector.synopsis",
      defaultTitle: "Synopsis fehlt",
      messageKey: "intelligence.synopsisRecommended",
      defaultMessage:
        "Szene hat {{words}} Wörter, besitzt aber noch keine Zusammenfassung für das Manuskript-Outlining.",
      suggestionKey: "intelligence.synopsisSuggestion",
      defaultSuggestion: "Füge im Inspektor eine kurze Inhaltsangabe hinzu.",
      params: { words },
    });
  }

  // 7. Figurenpräsenz Übersicht
  const confirmedCharsCount = currentMeta.characterIds?.length || 0;
  const detectedCharsCount = detectedCharacters.length;

  if (confirmedCharsCount > 0 || detectedCharsCount > 0) {
    issues.push({
      id: "characters-present-ok",
      severity: "ok",
      sceneIds: [currentNode.id],
      titleKey: "binder.characters",
      defaultTitle: "Figurenpräsenz",
      messageKey: "intelligence.charactersPresentSummary",
      defaultMessage:
        "{{confirmed}} Figuren bestätigt, {{detected}} im Text erkannt.",
      params: {
        confirmed: confirmedCharsCount,
        detected: detectedCharsCount,
      },
    });
  }

  // 8. Szenenübergreifende Kontinuitätsprüfungen: Zeit & Schauplatz
  // Nur prüfen, wenn für die aktuelle Szene Datum und Zeit vorliegen!
  const curDate = currentMeta.storyDate?.trim();
  const curTime = currentMeta.storyTime?.trim();

  if (curDate && allManuscriptNodes.length > 0) {
    // Bestimme alle beteiligten Figuren der aktuellen Szene
    const currentSceneCharIds = new Set<string>();
    if (currentMeta.povCharacterId) currentSceneCharIds.add(currentMeta.povCharacterId);
    if (Array.isArray(currentMeta.characterIds)) {
      currentMeta.characterIds.forEach((id) => currentSceneCharIds.add(id));
    }
    // Auch eindeutig im Text erkannte Figuren hinzuziehen
    detectedCharacters.forEach((d) => currentSceneCharIds.add(d.id));

    const curLocation =
      (currentMeta.settingLocationId && locationMap.get(currentMeta.settingLocationId)?.name) ||
      currentMeta.setting?.trim();

    for (const otherNode of allManuscriptNodes) {
      if (otherNode.id === currentNode.id) continue;

      const otherMeta = allMetas[otherNode.id];
      if (!otherMeta) continue;

      const otherDate = otherMeta.storyDate?.trim();
      const otherTime = otherMeta.storyTime?.trim();

      // Prüfe nur, wenn Datum übereinstimmt und Zeitangaben existieren & identisch sind
      const sameDate = otherDate === curDate;
      const sameTime = curTime && otherTime && curTime === otherTime;

      if (sameDate && sameTime) {
        const otherLocation =
          (otherMeta.settingLocationId && locationMap.get(otherMeta.settingLocationId)?.name) ||
          otherMeta.setting?.trim();

        // Wenn beide Szenen unterschiedliche Orte haben
        const differentLocations =
          Boolean(curLocation) &&
          Boolean(otherLocation) &&
          curLocation?.toLowerCase() !== otherLocation?.toLowerCase();

        if (differentLocations) {
          // Prüfe, ob eine gemeinsame Figur in beiden Szenen gleichzeitig auftritt
          const otherSceneCharIds = new Set<string>();
          if (otherMeta.povCharacterId) otherSceneCharIds.add(otherMeta.povCharacterId);
          if (Array.isArray(otherMeta.characterIds)) {
            otherMeta.characterIds.forEach((id) => otherSceneCharIds.add(id));
          }

          for (const charId of currentSceneCharIds) {
            if (otherSceneCharIds.has(charId)) {
              const charName = characterMap.get(charId)?.name || "Unbekannte Figur";
              issues.push({
                id: `simultaneous-presence-${charId}-${otherNode.id}`,
                severity: "error",
                sceneIds: [currentNode.id, otherNode.id],
                titleKey: "intelligence.simultaneousPresenceTitle",
                defaultTitle: "Figuren-Präsenzkonflikt (Gleichzeitigkeit)",
                messageKey: "intelligence.simultaneousPresenceDesc",
                defaultMessage:
                  "„{{character}}“ soll gleichzeitig in „{{sceneA}}“ ({{locA}}) und in „{{sceneB}}“ ({{locB}}) sein.",
                suggestionKey: "intelligence.simultaneousPresenceSuggestion",
                defaultSuggestion:
                  "Passe die zeitliche Chronologie oder den Handlungsort einer der beiden Szenen an.",
                params: {
                  character: charName,
                  sceneA: currentNode.title || "Aktuelle Szene",
                  locA: curLocation || "Unbekannter Ort",
                  sceneB: otherNode.title || "Andere Szene",
                  locB: otherLocation || "Unbekannter Ort",
                },
              });
            }
          }
        }
      }
    }
  }

  return issues;
}
