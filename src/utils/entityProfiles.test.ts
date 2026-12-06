import { describe, it, expect } from "vitest";
import {
  getCharacterProfile,
  setCharacterProfileInMeta,
  getWorldProfile,
  setWorldProfileInMeta,
  getResearchProfile,
  setResearchProfileInMeta,
  DEFAULT_CHARACTER_PROFILE,
  DEFAULT_WORLD_PROFILE,
  DEFAULT_RESEARCH_PROFILE,
} from "./entityProfiles";
import { DocumentMeta } from "../types/project";

describe("entityProfiles", () => {
  describe("Character Profile", () => {
    it("returns default profile when meta is null or custom field is missing", () => {
      expect(getCharacterProfile(null)).toEqual(DEFAULT_CHARACTER_PROFILE);
      expect(getCharacterProfile({ nodeId: "1", synopsis: "", notes: "", keywords: [], targets: {}, custom: {} })).toEqual(
        DEFAULT_CHARACTER_PROFILE
      );
    });

    it("returns default profile when JSON is corrupted", () => {
      const meta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: { characterProfile: "NOT_VALID_JSON{" },
      };
      expect(getCharacterProfile(meta)).toEqual(DEFAULT_CHARACTER_PROFILE);
    });

    it("merges partial stored values with defaults and ensures arrays for traits and relationships", () => {
      const meta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {
          characterProfile: JSON.stringify({
            role: "antagonist",
            age: "35",
            traits: null, // invalid array, should fallback to []
          }),
        },
      };
      const profile = getCharacterProfile(meta);
      expect(profile.role).toBe("antagonist");
      expect(profile.age).toBe("35");
      expect(profile.want).toBe(""); // default value
      expect(Array.isArray(profile.traits)).toBe(true);
      expect(Array.isArray(profile.relationships)).toBe(true);
    });

    it("serializes and deserializes character profile correctly", () => {
      const original = {
        ...DEFAULT_CHARACTER_PROFILE,
        role: "mentor" as const,
        age: "60",
        traits: ["weise", "geduldig"],
      };
      const meta = setCharacterProfileInMeta(null, "node1", original);
      const retrieved = getCharacterProfile(meta);
      expect(retrieved).toEqual(original);
    });
  });

  describe("World Profile", () => {
    it("returns default world profile when meta is null or corrupted", () => {
      expect(getWorldProfile(null)).toEqual(DEFAULT_WORLD_PROFILE);
      const corruptedMeta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: { worldProfile: "{invalid" },
      };
      expect(getWorldProfile(corruptedMeta)).toEqual(DEFAULT_WORLD_PROFILE);
    });

    it("merges world profile and ensures customTraits and linkedEntities arrays", () => {
      const meta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {
          worldProfile: JSON.stringify({
            category: "magic_system",
            dangerLevel: 50,
            customTraits: "not-array",
          }),
        },
      };
      const profile = getWorldProfile(meta);
      expect(profile.category).toBe("magic_system");
      expect(profile.dangerLevel).toBe(50);
      expect(Array.isArray(profile.customTraits)).toBe(true);
      expect(Array.isArray(profile.linkedEntities)).toBe(true);
    });

    it("serializes and deserializes world profile", () => {
      const original = {
        ...DEFAULT_WORLD_PROFILE,
        category: "culture" as const,
        atmosphere: "Dunkel und mystisch",
      };
      const meta = setWorldProfileInMeta(null, "node2", original);
      expect(getWorldProfile(meta)).toEqual(original);
    });
  });

  describe("Research Profile", () => {
    it("returns default research profile when meta is null or corrupted", () => {
      expect(getResearchProfile(null)).toEqual(DEFAULT_RESEARCH_PROFILE);
      const corruptedMeta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: { researchProfile: "null" },
      };
      expect(getResearchProfile(corruptedMeta)).toEqual(DEFAULT_RESEARCH_PROFILE);
    });

    it("merges research profile and ensures tags array", () => {
      const meta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {
          researchProfile: JSON.stringify({
            sourceType: "book",
            authorOrOrigin: "Max Mustermann",
            tags: ["historisch", "architektur"],
          }),
        },
      };
      const profile = getResearchProfile(meta);
      expect(profile.sourceType).toBe("book");
      expect(profile.authorOrOrigin).toBe("Max Mustermann");
      expect(profile.tags).toEqual(["historisch", "architektur"]);
      expect(profile.status).toBe("draft"); // default
    });

    it("serializes and deserializes research profile", () => {
      const original = {
        ...DEFAULT_RESEARCH_PROFILE,
        sourceType: "archive" as const,
        keyTakeaway: "Wichtige Erkenntnis",
      };
      const meta = setResearchProfileInMeta(null, "node3", original);
      expect(getResearchProfile(meta)).toEqual(original);
    });
  });
});
