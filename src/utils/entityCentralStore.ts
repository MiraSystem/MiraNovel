import { BinderNode, DocumentMeta } from "../types/project";
import { CodexEntry } from "../types/codex";
import { getNodeSectionType } from "./binderOperations";
import { projectApi } from "../api/projectApi";
import { CharacterProfile, WorldProfile } from "../types/entityProfiles";
import { getCharacterProfile, getWorldProfile } from "./entityProfiles";

/**
 * Prüft, ob ein BinderNode eine Figur darstellt.
 */
export function isCharacterBinderNode(nodes: BinderNode[], node: BinderNode | null | undefined): boolean {
  if (!node || node.type === "trash") return false;
  if (node.id === "n_chars") return false;
  const section = getNodeSectionType(nodes, node);
  return section === "characters" && (node.type === "text" || (node.parentId !== null && node.parentId !== "n_chars"));
}

/**
 * Prüft, ob ein BinderNode einen Schauplatz oder ein Weltenbau-Element darstellt.
 */
export function isWorldBinderNode(nodes: BinderNode[], node: BinderNode | null | undefined): boolean {
  if (!node || node.type === "trash") return false;
  if (node.id === "n_world") return false;
  const section = getNodeSectionType(nodes, node);
  return section === "world" && (node.type === "text" || (node.parentId !== null && node.parentId !== "n_world"));
}

/**
 * Führt Binder-Knoten und Codex-Einträge zu einer einzigen, zentralen Datenquelle (Single Source of Truth) zusammen.
 *
 * Regeln:
 * 1. Figuren aus dem Binder unter „Figuren & Charaktere“ erhalten kanonische IDs (`node.id`) und den Titel als Namen.
 * 2. Schauplätze aus dem Binder unter „Weltenbau & Schauplätze“ erhalten kanonische IDs (`node.id`) und den Titel als Namen.
 * 3. Bestehende Codex-Einträge (Aliase, Notizen, Tags, dynamische Felder) bleiben vollständig erhalten und werden verschmolzen.
 * 4. Reine Codex-Einträge (Gegenstände, Fraktionen, Lore) bleiben ohne Datenverlust erhalten.
 * 5. Gelöschte Binder-Knoten (im Papierkorb) werden nicht mehr als aktive Figuren/Schauplätze bereitgestellt.
 */
export function buildUnifiedEntities(
  binderNodes: BinderNode[],
  codexEntries: CodexEntry[]
): CodexEntry[] {
  const result: CodexEntry[] = [];
  const handledIds = new Set<string>();
  const handledNames = new Set<string>();

  // Sammle alle IDs von Knoten im Papierkorb
  const trashedNodeIds = new Set<string>();
  for (const node of binderNodes) {
    if (node.type === "trash" || getNodeSectionType(binderNodes, node) === "trash") {
      trashedNodeIds.add(node.id);
    }
  }

  // 1. Binder-Figuren verarbeiten
  for (const node of binderNodes) {
    if (node.type === "trash" || node.type === "folder") continue;
    const section = getNodeSectionType(binderNodes, node);
    if (section !== "characters" || node.id === "n_chars") continue;

    const trimmedTitle = (node.title || "").trim();
    if (!trimmedTitle) continue;

    // Finde passenden vorhandenen Codex-Eintrag nach ID oder Name
    const existing = codexEntries.find(
      (c) =>
        c.id === node.id ||
        (c.category === "character" && c.name.trim().toLowerCase() === trimmedTitle.toLowerCase())
    );

    const unified: CodexEntry = {
      id: node.id,
      category: "character",
      name: trimmedTitle,
      aliases: existing?.aliases ? [...existing.aliases] : [],
      image: existing?.image,
      tags: existing?.tags ? [...existing.tags] : [],
      fields: existing?.fields ? { ...existing.fields } : {},
      dynamicFields: existing?.dynamicFields ? { ...existing.dynamicFields } : undefined,
      relatedEntryIds: existing?.relatedEntryIds ? [...existing.relatedEntryIds] : undefined,
      references: existing?.references ? [...existing.references] : undefined,
      body: existing?.body || "",
    };

    result.push(unified);
    handledIds.add(node.id);
    if (existing) handledIds.add(existing.id);
    handledNames.add(trimmedTitle.toLowerCase());
  }

  // 2. Binder-Weltenbau & Schauplätze verarbeiten
  for (const node of binderNodes) {
    if (node.type === "trash" || node.type === "folder") continue;
    const section = getNodeSectionType(binderNodes, node);
    if (section !== "world" || node.id === "n_world") continue;

    const trimmedTitle = (node.title || "").trim();
    if (!trimmedTitle) continue;

    const existing = codexEntries.find(
      (c) =>
        c.id === node.id ||
        (c.name.trim().toLowerCase() === trimmedTitle.toLowerCase())
    );

    const category = existing?.category && existing.category !== "character"
      ? existing.category
      : "location";

    const unified: CodexEntry = {
      id: node.id,
      category,
      name: trimmedTitle,
      aliases: existing?.aliases ? [...existing.aliases] : [],
      image: existing?.image,
      tags: existing?.tags ? [...existing.tags] : [],
      fields: existing?.fields ? { ...existing.fields } : {},
      dynamicFields: existing?.dynamicFields ? { ...existing.dynamicFields } : undefined,
      relatedEntryIds: existing?.relatedEntryIds ? [...existing.relatedEntryIds] : undefined,
      references: existing?.references ? [...existing.references] : undefined,
      body: existing?.body || "",
    };

    result.push(unified);
    handledIds.add(node.id);
    if (existing) handledIds.add(existing.id);
    handledNames.add(trimmedTitle.toLowerCase());
  }

  // 3. Verbleibende reine Codex-Einträge hinzufügen (ohne gelöschte Knoten)
  for (const entry of codexEntries) {
    if (trashedNodeIds.has(entry.id)) continue;
    if (handledIds.has(entry.id)) continue;
    const nameLower = (entry.name || "").trim().toLowerCase();
    if (nameLower && handledNames.has(nameLower)) continue;

    result.push(entry);
    handledIds.add(entry.id);
  }

  return result;
}

/**
 * Filtert alle Figuren aus den einheitlichen Entitäten.
 */
export function getCharacterEntities(entities: CodexEntry[]): CodexEntry[] {
  return entities.filter((e) => e.category === "character");
}

/**
 * Filtert alle Schauplätze aus den einheitlichen Entitäten.
 */
export function getLocationEntities(entities: CodexEntry[]): CodexEntry[] {
  return entities.filter((e) => e.category === "location");
}

/**
 * Sucht eine Entität nach ID.
 */
export function findEntityById(entities: CodexEntry[], id?: string | null): CodexEntry | undefined {
  if (!id) return undefined;
  return entities.find((e) => e.id === id);
}

/**
 * Sucht eine Entität nach Name oder Alias (ohne Beachtung von Groß-/Kleinschreibung).
 */
export function findEntityByName(entities: CodexEntry[], name?: string | null): CodexEntry | undefined {
  if (!name || !name.trim()) return undefined;
  const target = name.trim().toLowerCase();
  return entities.find((e) => {
    if (e.name.trim().toLowerCase() === target) return true;
    if (Array.isArray(e.aliases) && e.aliases.some((a) => a.trim().toLowerCase() === target)) return true;
    return false;
  });
}

/**
 * Asynchrone Hintergrund-Persistierung von neu zusammengeführten Entitäten auf die Festplatte.
 */
export async function persistUnifiedEntities(
  projectPath: string,
  unifiedEntities: CodexEntry[]
): Promise<void> {
  if (!projectPath || unifiedEntities.length === 0) return;

  try {
    for (const entry of unifiedEntities) {
      await projectApi.saveCodexEntry(projectPath, entry);
    }
  } catch (err) {
    console.warn("[entityCentralStore] Fehler bei der Persistierung von Entitäten:", err);
  }
}

/**
 * Konvertiert ein CharacterProfile in Codex-Schlüsselfelder.
 */
export function characterProfileToCodexFields(profile: CharacterProfile): Record<string, string> {
  const fields: Record<string, string> = {};
  if (profile.role) fields.role = profile.role;
  if (profile.age !== undefined) fields.age = profile.age;
  if (profile.gender) fields.gender = profile.gender;
  if (profile.species !== undefined) fields.species = profile.species;
  if (profile.occupation !== undefined) fields.occupation = profile.occupation;
  if (profile.mark !== undefined) fields.mark = profile.mark;
  if (profile.want !== undefined) fields.want = profile.want;
  if (profile.need !== undefined) fields.need = profile.need;
  if (profile.flaw !== undefined) fields.flaw = profile.flaw;
  if (profile.fear !== undefined) fields.fear = profile.fear;

  // Fantasy & Sci-Fi Eigenschaften
  if (profile.magicAbility !== undefined) fields.magicAbility = profile.magicAbility;
  if (profile.magicRank !== undefined) fields.magicRank = profile.magicRank;
  if (profile.antiMagic !== undefined) fields.antiMagic = profile.antiMagic;
  if (profile.psionics !== undefined) fields.psionics = profile.psionics;
  if (profile.cybernetics !== undefined) fields.cybernetics = profile.cybernetics;
  if (profile.specialAbilities !== undefined) fields.specialAbilities = profile.specialAbilities;

  // Benutzerdefinierte Spezialattribute
  if (Array.isArray(profile.customTraits) && profile.customTraits.length > 0) {
    fields.customTraits = JSON.stringify(profile.customTraits);
  }

  // TTS-Einstellungen
  if (profile.ttsVoiceId !== undefined && profile.ttsVoiceId !== null) fields.ttsVoiceId = profile.ttsVoiceId;
  if (profile.ttsLanguage !== undefined) fields.ttsLanguage = profile.ttsLanguage;
  if (profile.ttsSpeed !== undefined) fields.ttsSpeed = String(profile.ttsSpeed);

  return fields;
}

/**
 * Konvertiert einen CodexEntry in ein vollständiges CharacterProfile.
 */
export function codexEntryToCharacterProfile(
  entry: CodexEntry,
  existingProfile?: CharacterProfile
): CharacterProfile {
  let parsedCustomTraits = existingProfile?.customTraits || [];
  if (entry.fields?.customTraits) {
    try {
      const parsed = JSON.parse(entry.fields.customTraits);
      if (Array.isArray(parsed)) {
        parsedCustomTraits = parsed;
      }
    } catch {
      // Ignoriere Parsing-Fehler
    }
  }

  return {
    role: (entry.fields?.role as any) || existingProfile?.role || "protagonist",
    age: entry.fields?.age !== undefined ? entry.fields.age : existingProfile?.age || "",
    gender: (entry.fields?.gender as any) || existingProfile?.gender || "unknown",
    species: entry.fields?.species !== undefined ? entry.fields.species : existingProfile?.species || "",
    occupation: entry.fields?.occupation !== undefined ? entry.fields.occupation : existingProfile?.occupation || "",
    mark: entry.fields?.mark !== undefined ? entry.fields.mark : existingProfile?.mark || "",
    want: entry.fields?.want !== undefined ? entry.fields.want : existingProfile?.want || "",
    need: entry.fields?.need !== undefined ? entry.fields.need : existingProfile?.need || "",
    flaw: entry.fields?.flaw !== undefined ? entry.fields.flaw : existingProfile?.flaw || "",
    fear: entry.fields?.fear !== undefined ? entry.fields.fear : existingProfile?.fear || "",

    // Fantasy & Sci-Fi Eigenschaften
    magicAbility: entry.fields?.magicAbility !== undefined ? entry.fields.magicAbility : existingProfile?.magicAbility || "",
    magicRank: entry.fields?.magicRank !== undefined ? entry.fields.magicRank : existingProfile?.magicRank || "",
    antiMagic: entry.fields?.antiMagic !== undefined ? entry.fields.antiMagic : existingProfile?.antiMagic || "",
    psionics: entry.fields?.psionics !== undefined ? entry.fields.psionics : existingProfile?.psionics || "",
    cybernetics: entry.fields?.cybernetics !== undefined ? entry.fields.cybernetics : existingProfile?.cybernetics || "",
    specialAbilities: entry.fields?.specialAbilities !== undefined ? entry.fields.specialAbilities : existingProfile?.specialAbilities || "",
    customTraits: parsedCustomTraits,

    // TTS-Einstellungen
    ttsVoiceId: entry.fields?.ttsVoiceId !== undefined ? entry.fields.ttsVoiceId : existingProfile?.ttsVoiceId || null,
    ttsLanguage: (entry.fields?.ttsLanguage as any) || existingProfile?.ttsLanguage || undefined,
    ttsSpeed: entry.fields?.ttsSpeed !== undefined ? Number(entry.fields.ttsSpeed) : existingProfile?.ttsSpeed || 1.0,

    traits: Array.isArray(entry.tags) && entry.tags.length > 0 ? [...entry.tags] : existingProfile?.traits || [],
    relationships: Array.isArray(entry.references) && entry.references.length > 0
      ? entry.references.map((r, i) => ({
          id: `rel_${r.targetId}_${i}`,
          targetCharacterId: r.targetId,
          targetCharacterName: "",
          relationType: (r.relationType as any) || "friend",
          description: r.notes || "",
        }))
      : existingProfile?.relationships || [],
  };
}

/**
 * Konvertiert ein WorldProfile in Codex-Schlüsselfelder.
 */
export function worldProfileToCodexFields(profile: WorldProfile): Record<string, string> {
  const fields: Record<string, string> = {};
  if (profile.locationType) fields.locationType = profile.locationType;
  if (profile.dangerLevel !== undefined) fields.dangerLevel = String(profile.dangerLevel);
  if (profile.accessibility) fields.accessibility = profile.accessibility;
  if (profile.atmosphere) fields.atmosphere = profile.atmosphere;
  if (profile.secrets) fields.secrets = profile.secrets;
  if (profile.rulerOrOwner) fields.rulerOrOwner = profile.rulerOrOwner;
  return fields;
}

/**
 * Konvertiert einen CodexEntry in ein WorldProfile.
 */
export function codexEntryToWorldProfile(
  entry: CodexEntry,
  existingProfile?: WorldProfile
): WorldProfile {
  return {
    category: (entry.category as any) || existingProfile?.category || "location",
    locationType: (entry.fields?.locationType as any) || existingProfile?.locationType || "settlement",
    dangerLevel: entry.fields?.dangerLevel !== undefined ? Number(entry.fields.dangerLevel) || 10 : existingProfile?.dangerLevel ?? 10,
    accessibility: (entry.fields?.accessibility as any) || existingProfile?.accessibility || "public",
    atmosphere: entry.fields?.atmosphere !== undefined ? entry.fields.atmosphere : existingProfile?.atmosphere || "",
    secrets: entry.fields?.secrets !== undefined ? entry.fields.secrets : existingProfile?.secrets || "",
    rulerOrOwner: entry.fields?.rulerOrOwner !== undefined ? entry.fields.rulerOrOwner : existingProfile?.rulerOrOwner || "",
    customTraits: Array.isArray(entry.tags) && entry.tags.length > 0
      ? entry.tags.map((tag, i) => {
          const parts = tag.split(": ");
          return {
            id: `trait_${i}`,
            name: parts[0] || tag,
            value: parts.slice(1).join(": ") || "",
          };
        })
      : existingProfile?.customTraits || [],
    linkedEntities: Array.isArray(entry.references) && entry.references.length > 0
      ? entry.references.map((r, i) => ({
          id: `link_${r.targetId}_${i}`,
          name: "",
          type: (r.relationType as any) || "other",
          role: r.notes || "",
        }))
      : existingProfile?.linkedEntities || [],
  };
}

/**
 * Erzeugt oder aktualisiert einen vollständigen CodexEntry aus einem Binder-Figurenknoten und seinen Metadaten.
 */
export function syncCharacterToCodexEntry(
  node: BinderNode,
  meta: DocumentMeta | null,
  body: string,
  existingCodex?: CodexEntry | null
): CodexEntry {
  const profile = getCharacterProfile(meta);
  return {
    id: node.id,
    category: "character",
    name: (node.title || "").trim() || existingCodex?.name || "Unbenannte Figur",
    aliases: existingCodex?.aliases ? [...existingCodex.aliases] : [],
    image: existingCodex?.image,
    tags: Array.isArray(profile.traits) && profile.traits.length > 0
      ? [...profile.traits]
      : existingCodex?.tags ? [...existingCodex.tags] : [],
    fields: {
      ...(existingCodex?.fields || {}),
      ...characterProfileToCodexFields(profile),
    },
    dynamicFields: existingCodex?.dynamicFields,
    relatedEntryIds: existingCodex?.relatedEntryIds,
    references: Array.isArray(profile.relationships) && profile.relationships.length > 0
      ? profile.relationships.map((r) => ({
          targetId: r.targetCharacterId || "",
          relationType: r.relationType || "friend",
          notes: r.description || "",
        }))
      : existingCodex?.references || [],
    body: body !== undefined ? body : existingCodex?.body || "",
  };
}

/**
 * Erzeugt oder aktualisiert einen vollständigen CodexEntry aus einem Binder-Weltenbauknoten und seinen Metadaten.
 */
export function syncWorldToCodexEntry(
  node: BinderNode,
  meta: DocumentMeta | null,
  body: string,
  existingCodex?: CodexEntry | null
): CodexEntry {
  const profile = getWorldProfile(meta);
  const category = existingCodex?.category && existingCodex.category !== "character"
    ? existingCodex.category
    : (profile.category || "location");

  return {
    id: node.id,
    category,
    name: (node.title || "").trim() || existingCodex?.name || "Unbenannter Schauplatz",
    aliases: existingCodex?.aliases ? [...existingCodex.aliases] : [],
    image: existingCodex?.image,
    tags: Array.isArray(profile.customTraits) && profile.customTraits.length > 0
      ? profile.customTraits.map((t) => (t.value ? `${t.name}: ${t.value}` : t.name))
      : existingCodex?.tags ? [...existingCodex.tags] : [],
    fields: {
      ...(existingCodex?.fields || {}),
      ...worldProfileToCodexFields(profile),
    },
    dynamicFields: existingCodex?.dynamicFields,
    relatedEntryIds: existingCodex?.relatedEntryIds,
    references: Array.isArray(profile.linkedEntities) && profile.linkedEntities.length > 0
      ? profile.linkedEntities.map((l) => ({
          targetId: l.id || "",
          relationType: l.type || "other",
          notes: l.role || "",
        }))
      : existingCodex?.references || [],
    body: body !== undefined ? body : existingCodex?.body || "",
  };
}
