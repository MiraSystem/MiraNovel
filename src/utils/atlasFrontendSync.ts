import { BinderNode } from "../types/project";
import { CodexEntry } from "../types/codex";
import { AtlasCharacter, AtlasData, AtlasLocation, AtlasSnapshot } from "../types/atlas";
import { buildUnifiedEntities, getCharacterEntities, getLocationEntities } from "./entityCentralStore";
import { getNodeSectionType } from "./binderOperations";

export function deriveAtlasCharacters(
  binderNodes: BinderNode[],
  codexEntries: CodexEntry[],
  existingRels: { id: string; sourceCharacterId: string; targetCharacterId: string }[] = []
): AtlasCharacter[] {
  const unified = buildUnifiedEntities(binderNodes, codexEntries);
  const charEntries = getCharacterEntities(unified);

  return charEntries.map((c) => {
    const fields = c.fields || {};
    const relIds = existingRels
      .filter((r) => r.sourceCharacterId === c.id || r.targetCharacterId === c.id)
      .map((r) => r.id);

    return {
      id: c.id,
      name: c.name,
      aliases: c.aliases || [],
      description: c.body || "",
      role: fields.role || "protagonist",
      age: fields.age,
      gender: fields.gender,
      appearance: fields.mark,
      personality: fields.flaw,
      motivation: fields.want,
      backstory: fields.need,
      goals: fields.want,
      conflicts: fields.fear,
      status: "alive",
      sceneIds: [],
      povSceneIds: [],
      relationshipIds: relIds,
      image: c.image,
      fields,
    };
  });
}

export function deriveAtlasLocations(
  binderNodes: BinderNode[],
  codexEntries: CodexEntry[]
): AtlasLocation[] {
  const unified = buildUnifiedEntities(binderNodes, codexEntries);
  const locEntries = getLocationEntities(unified);

  // Alles, was im Binder unter „Weltenbau & Schauplätze“ liegt, ist ein Ort –
  // auch wenn der verknüpfte Codex-Eintrag eine abweichende Kategorie hat
  // (z. B. Fraktion). Der Atlas soll keine Weltbau-Orte verschlucken.
  const worldNodeIds = new Set(
    binderNodes
      .filter(
        (n) =>
          n.type !== "trash" &&
          n.type !== "folder" &&
          n.id !== "n_world" &&
          getNodeSectionType(binderNodes, n) === "world"
      )
      .map((n) => n.id)
  );
  const worldExtras = unified.filter(
    (e) => worldNodeIds.has(e.id) && !locEntries.some((l) => l.id === e.id)
  );

  return [...locEntries, ...worldExtras].map((l) => {
    const fields = l.fields || {};
    return {
      id: l.id,
      name: l.name,
      aliases: l.aliases || [],
      description: l.body || "",
      locationType: fields.locationType || "settlement",
      characterIds: [],
      sceneIds: [],
      image: l.image,
      fields,
    };
  });
}

/**
 * Führt abgeleitete Binder/Codex-Figuren und Backend-Snapshot-Figuren dedupliziert zusammen.
 * Figuren aus Binder/Codex bleiben immer erhalten und werden mit Snapshot-Daten angereichert.
 */
export function mergeAtlasCharacters(
  derived: AtlasCharacter[],
  backendChars: AtlasCharacter[] = []
): AtlasCharacter[] {
  const map = new Map<string, AtlasCharacter>();

  // 1. Zuerst alle abgeleiteten Figuren (aus Live-Binder / Codex) einfügen
  for (const c of derived) {
    map.set(c.id, { ...c });
  }

  // 2. Snapshot-/Backend-Figuren verschmelzen
  for (const bc of backendChars) {
    const existing = map.get(bc.id);
    if (!existing) {
      map.set(bc.id, { ...bc });
    } else {
      map.set(bc.id, {
        ...bc,
        ...existing,
        // Behalte Snapshot-spezifische Szenen & Relationen, falls in Live nicht vorhanden
        sceneIds: Array.from(new Set([...(existing.sceneIds || []), ...(bc.sceneIds || [])])),
        povSceneIds: Array.from(new Set([...(existing.povSceneIds || []), ...(bc.povSceneIds || [])])),
        relationshipIds: Array.from(new Set([...(existing.relationshipIds || []), ...(bc.relationshipIds || [])])),
        fields: { ...(bc.fields || {}), ...(existing.fields || {}) },
      });
    }
  }

  return Array.from(map.values());
}

/**
 * Führt abgeleitete Binder/Codex-Orte und Backend-Snapshot-Orte dedupliziert zusammen.
 */
export function mergeAtlasLocations(
  derived: AtlasLocation[],
  backendLocs: AtlasLocation[] = []
): AtlasLocation[] {
  const map = new Map<string, AtlasLocation>();

  for (const l of derived) {
    map.set(l.id, { ...l });
  }

  for (const bl of backendLocs) {
    const existing = map.get(bl.id);
    if (!existing) {
      map.set(bl.id, { ...bl });
    } else {
      map.set(bl.id, {
        ...bl,
        ...existing,
        characterIds: Array.from(new Set([...(existing.characterIds || []), ...(bl.characterIds || [])])),
        sceneIds: Array.from(new Set([...(existing.sceneIds || []), ...(bl.sceneIds || [])])),
        fields: { ...(bl.fields || {}), ...(existing.fields || {}) },
      });
    }
  }

  return Array.from(map.values());
}

export const DEFAULT_ATLAS_DATA: AtlasData = {
  schemaVersion: 1,
  relationships: [],
  events: [],
  movements: [],
  positions: [],
  custom: {},
};

export function buildFallbackSnapshot(
  characters: AtlasCharacter[],
  locations: AtlasLocation[]
): AtlasSnapshot {
  return {
    data: DEFAULT_ATLAS_DATA,
    characters,
    locations,
    scenes: [],
    timeline: { entries: [], unplacedCount: 0 },
    issues: [],
  };
}
