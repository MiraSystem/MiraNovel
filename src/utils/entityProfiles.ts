import { DocumentMeta } from "../types/project";
import { CharacterProfile, WorldProfile, ResearchProfile } from "../types/entityProfiles";

export const DEFAULT_CHARACTER_PROFILE: CharacterProfile = {
  role: "protagonist",
  age: "",
  gender: "unknown",
  species: "",
  occupation: "",
  want: "",
  need: "",
  flaw: "",
  fear: "",
  mark: "",
  traits: [],
  relationships: [],
  magicAbility: "",
  magicRank: "",
  antiMagic: "",
  psionics: "",
  cybernetics: "",
  specialAbilities: "",
  customTraits: [],
  ttsVoiceId: null,
  ttsSpeed: 1.0,
};

export const DEFAULT_WORLD_PROFILE: WorldProfile = {
  category: "location",
  locationType: "settlement",
  dangerLevel: 10,
  accessibility: "public",
  atmosphere: "",
  secrets: "",
  rulerOrOwner: "",
  customTraits: [],
  linkedEntities: [],
};

export const DEFAULT_RESEARCH_PROFILE: ResearchProfile = {
  sourceType: "web",
  sourceUrlOrRef: "",
  authorOrOrigin: "",
  publicationDate: "",
  keyTakeaway: "",
  tags: [],
  status: "draft",
};

export const getCharacterProfile = (meta: DocumentMeta | null): CharacterProfile => {
  if (!meta?.custom?.characterProfile) {
    return { ...DEFAULT_CHARACTER_PROFILE };
  }
  try {
    const parsed = JSON.parse(meta.custom.characterProfile);
    if (typeof parsed === "object" && parsed !== null) {
      return {
        ...DEFAULT_CHARACTER_PROFILE,
        ...parsed,
        traits: Array.isArray(parsed.traits) ? parsed.traits : [],
        relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
        customTraits: Array.isArray(parsed.customTraits) ? parsed.customTraits : [],
      };
    }
    return { ...DEFAULT_CHARACTER_PROFILE };
  } catch {
    return { ...DEFAULT_CHARACTER_PROFILE };
  }
};

export const setCharacterProfileInMeta = (
  meta: DocumentMeta | null,
  nodeId: string,
  profile: CharacterProfile
): DocumentMeta => {
  const current = meta || {
    nodeId,
    synopsis: "",
    notes: "",
    keywords: [],
    targets: {},
    custom: {},
  };
  return {
    ...current,
    custom: {
      ...current.custom,
      characterProfile: JSON.stringify(profile),
    },
  };
};

export const getWorldProfile = (meta: DocumentMeta | null): WorldProfile => {
  if (!meta?.custom?.worldProfile) {
    return { ...DEFAULT_WORLD_PROFILE };
  }
  try {
    const parsed = JSON.parse(meta.custom.worldProfile);
    if (typeof parsed === "object" && parsed !== null) {
      return {
        ...DEFAULT_WORLD_PROFILE,
        ...parsed,
        customTraits: Array.isArray(parsed.customTraits) ? parsed.customTraits : [],
        linkedEntities: Array.isArray(parsed.linkedEntities) ? parsed.linkedEntities : [],
      };
    }
    return { ...DEFAULT_WORLD_PROFILE };
  } catch {
    return { ...DEFAULT_WORLD_PROFILE };
  }
};

export const setWorldProfileInMeta = (
  meta: DocumentMeta | null,
  nodeId: string,
  profile: WorldProfile
): DocumentMeta => {
  const current = meta || {
    nodeId,
    synopsis: "",
    notes: "",
    keywords: [],
    targets: {},
    custom: {},
  };
  return {
    ...current,
    custom: {
      ...current.custom,
      worldProfile: JSON.stringify(profile),
    },
  };
};

export const getResearchProfile = (meta: DocumentMeta | null): ResearchProfile => {
  if (!meta?.custom?.researchProfile) {
    return { ...DEFAULT_RESEARCH_PROFILE };
  }
  try {
    const parsed = JSON.parse(meta.custom.researchProfile);
    if (typeof parsed === "object" && parsed !== null) {
      return {
        ...DEFAULT_RESEARCH_PROFILE,
        ...parsed,
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      };
    }
    return { ...DEFAULT_RESEARCH_PROFILE };
  } catch {
    return { ...DEFAULT_RESEARCH_PROFILE };
  }
};

export const setResearchProfileInMeta = (
  meta: DocumentMeta | null,
  nodeId: string,
  profile: ResearchProfile
): DocumentMeta => {
  const current = meta || {
    nodeId,
    synopsis: "",
    notes: "",
    keywords: [],
    targets: {},
    custom: {},
  };
  return {
    ...current,
    custom: {
      ...current.custom,
      researchProfile: JSON.stringify(profile),
    },
  };
};
