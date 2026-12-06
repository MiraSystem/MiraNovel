import { CodexEntry } from "../../types/codex";
import { DocumentMeta } from "../../types/project";

/**
 * Migration & Synchronisation von Dokument-Metadaten:
 * Stellt sicher, dass alte Projekte mit reinen Namen (pov, setting)
 * migrationssicher auf stabile Entity-IDs (povCharacterId, settingLocationId) gemappt werden,
 * ohne bestehende Daten zu überschreiben oder zu beschädigen.
 */
export function migrateDocumentMeta(
  meta: DocumentMeta | null | undefined,
  nodeId: string,
  codexEntries: CodexEntry[] = []
): DocumentMeta {
  const result: DocumentMeta = {
    nodeId: meta?.nodeId || nodeId,
    synopsis: meta?.synopsis || "",
    notes: meta?.notes || "",
    keywords: Array.isArray(meta?.keywords) ? [...meta.keywords] : [],
    targets: meta?.targets ? { ...meta.targets } : {},
    storyDate: meta?.storyDate,
    storyTime: meta?.storyTime,
    sceneNumber: meta?.sceneNumber,
    chapterNumber: meta?.chapterNumber,
    goal: meta?.goal,
    conflict: meta?.conflict,
    turningPoint: meta?.turningPoint,
    povCharacterId: meta?.povCharacterId,
    characterIds: Array.isArray(meta?.characterIds) ? [...meta.characterIds] : [],
    settingLocationId: meta?.settingLocationId,
    locationIds: Array.isArray(meta?.locationIds) ? [...meta.locationIds] : [],
    researchIds: Array.isArray(meta?.researchIds) ? [...meta.researchIds] : [],
    pov: meta?.pov,
    setting: meta?.setting,
    status: meta?.status,
    custom: { ...(meta?.custom || {}) },
  };

  // 1. Fallback aus custom falls in alten Versionen dort abgelegt
  if (!result.characterIds?.length && result.custom.characterIds) {
    try {
      const parsed = JSON.parse(result.custom.characterIds);
      if (Array.isArray(parsed)) {
        result.characterIds = parsed;
      }
    } catch {
      // Ignoriere Parsing-Fehler
    }
  }

  if (!result.locationIds?.length && result.custom.locationIds) {
    try {
      const parsed = JSON.parse(result.custom.locationIds);
      if (Array.isArray(parsed)) {
        result.locationIds = parsed;
      }
    } catch {
      // Ignoriere Parsing-Fehler
    }
  }

  if (!result.researchIds?.length && result.custom.researchIds) {
    try {
      const parsed = JSON.parse(result.custom.researchIds);
      if (Array.isArray(parsed)) {
        result.researchIds = parsed;
      }
    } catch {
      // Ignoriere Parsing-Fehler
    }
  }

  // 2. POV-Migration & Synchronisation
  const characterEntries = codexEntries.filter((e) => e.category === "character");
  if (result.povCharacterId) {
    const matched = characterEntries.find((c) => c.id === result.povCharacterId);
    if (matched) {
      result.pov = matched.name;
    }
  } else if (result.pov?.trim()) {
    const povTrimmed = result.pov.trim().toLowerCase();
    const matched = characterEntries.find(
      (c) =>
        c.name.trim().toLowerCase() === povTrimmed ||
        (Array.isArray(c.aliases) &&
          c.aliases.some((a) => a.trim().toLowerCase() === povTrimmed))
    );
    if (matched) {
      result.povCharacterId = matched.id;
      result.pov = matched.name;
    }
  }

  // 3. Setting/Schauplatz-Migration & Synchronisation
  const locationEntries = codexEntries.filter((e) => e.category === "location");
  if (result.settingLocationId) {
    const matched = locationEntries.find((l) => l.id === result.settingLocationId);
    if (matched) {
      result.setting = matched.name;
    }
  } else if (result.setting?.trim()) {
    const settingTrimmed = result.setting.trim().toLowerCase();
    const matched = locationEntries.find(
      (l) =>
        l.name.trim().toLowerCase() === settingTrimmed ||
        (Array.isArray(l.aliases) &&
          l.aliases.some((a) => a.trim().toLowerCase() === settingTrimmed))
    );
    if (matched) {
      result.settingLocationId = matched.id;
      result.setting = matched.name;
    }
  }

  // 4. Synchronisiere custom-Keys für maximale Abwärtskompatibilität
  if (result.pov) result.custom.pov = result.pov;
  if (result.povCharacterId) result.custom.povCharacterId = result.povCharacterId;
  if (result.setting) result.custom.setting = result.setting;
  if (result.settingLocationId) result.custom.settingLocationId = result.settingLocationId;
  if (result.characterIds && result.characterIds.length > 0) {
    result.custom.characterIds = JSON.stringify(result.characterIds);
  }
  if (result.locationIds && result.locationIds.length > 0) {
    result.custom.locationIds = JSON.stringify(result.locationIds);
  }
  if (result.researchIds && result.researchIds.length > 0) {
    result.custom.researchIds = JSON.stringify(result.researchIds);
  }

  return result;
}
