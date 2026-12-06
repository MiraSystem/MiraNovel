import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "../../i18n/config";
import { CharacterRelationship } from "../../types/entityProfiles";
import {
  CharacterRelationsTab,
  isPreset,
  generateId,
} from "./CharacterRelationsTab";
import { validateCharacterPatch } from "./CharacterEditorView";

describe("Character Relationships Data Model & RelationsTab", () => {
  it("supports both ID and name based linking for backwards compatibility", () => {
    const legacyRel: CharacterRelationship = {
      id: "rel_123",
      targetCharacterName: "Gandalf",
      relationType: "mentor",
      description: "Weiser Berater",
    };
    expect(legacyRel.targetCharacterName).toBe("Gandalf");
    expect(legacyRel.targetCharacterId).toBeUndefined();

    const modernRel: CharacterRelationship = {
      id: "rel_456",
      targetCharacterId: "char_node_789",
      targetCharacterName: "Gandalf",
      relationType: "mentor",
      description: "Weiser Berater",
    };
    expect(modernRel.targetCharacterId).toBe("char_node_789");
    expect(modernRel.targetCharacterName).toBe("Gandalf");
  });

  it("checks presets and generates valid IDs", () => {
    expect(isPreset("friend")).toBe(true);
    expect(isPreset("enemy")).toBe(true);
    expect(isPreset("erzfeind")).toBe(false);
    expect(isPreset("custom")).toBe(false);

    const relId = generateId("rel");
    expect(relId.startsWith("rel_")).toBe(true);

    const ctId = generateId("ct");
    expect(ctId.startsWith("ct_")).toBe(true);
  });

  it("renders relationships, duplicate hint, missing target hint and incoming relations", () => {
    const relationships: CharacterRelationship[] = [
      {
        id: "rel_1",
        targetCharacterId: "char_watson",
        targetCharacterName: "John Watson",
        relationType: "friend",
        description: "Bester Freund",
      },
      {
        id: "rel_2",
        targetCharacterId: "char_watson",
        targetCharacterName: "John Watson",
        relationType: "colleague",
        description: "Praxis-Partner",
      },
      {
        id: "rel_3",
        targetCharacterId: "char_deleted",
        targetCharacterName: "Moriarty",
        relationType: "enemy",
        description: "Erzfeind",
      },
    ];

    const availableCharacters = [
      { id: "char_watson", name: "Dr. John H. Watson" },
      { id: "char_lestrade", name: "Inspector Lestrade" },
    ];

    const incoming = [
      {
        fromCharacterId: "char_lestrade",
        fromCharacterName: "Inspector Lestrade",
        relationType: "colleague",
        description: "Konsultierender Detektiv",
      },
    ];

    const html = renderToStaticMarkup(
      React.createElement(CharacterRelationsTab, {
        relationships,
        onChange: vi.fn(),
        availableCharacters,
        currentCharacterId: "char_sherlock",
        incomingRelationships: incoming,
      })
    );

    // Ziel-Figur aufgelöst
    expect(html).toContain("Dr. John H. Watson");

    // Duplikat-Hinweis bei Mehrfachbeziehung zur selben Figur
    expect(html).toContain("Mit dieser Figur besteht bereits eine weitere Beziehung.");

    // Gelöschte Figur erhält Hinweis
    expect(html).toContain("Figur nicht mehr vorhanden");

    // Eingehende Beziehungen
    expect(html).toContain("Eingehende Beziehungen");
    expect(html).toContain("Inspector Lestrade");
    expect(html).toContain("Konsultierender Detektiv");
  });

  describe("validateCharacterPatch", () => {
    it("preserves spaces while typing without trimming", () => {
      const patch = {
        age: "Mitte 20 Jahre ",
        want: " Die Welt retten ",
      };
      const validated = validateCharacterPatch(patch);
      expect(validated.age).toBe("Mitte 20 Jahre ");
      expect(validated.want).toBe(" Die Welt retten ");
    });

    it("defaults role to supporting", () => {
      expect(validateCharacterPatch({ role: "invalid_role" }).role).toBe("supporting");
      expect(validateCharacterPatch({ role: "protagonist" }).role).toBe("protagonist");
    });

    it("validates custom traits and relationships correctly", () => {
      const validated = validateCharacterPatch({
        customTraits: [
          { id: "ct_1", name: " Mana-Pool ", value: " 500 MP " },
          { id: "", name: "Ungültig", value: "" } as any, // ID fehlt
          { id: "ct_2", name: "   ", value: "Leerer Name" }, // Name leer
        ],
        relationships: [
          {
            id: "rel_1",
            relationType: "friend",
            targetCharacterName: "Watson",
            description: "Freund",
          },
          { id: 123 as any, relationType: "bad" } as any,
        ],
      });

      expect(validated.customTraits).toHaveLength(1);
      expect(validated.customTraits?.[0]).toEqual({
        id: "ct_1",
        name: "Mana-Pool",
        value: "500 MP",
      });

      expect(validated.relationships).toHaveLength(1);
      expect(validated.relationships?.[0].id).toBe("rel_1");
    });

    it("deduplicates traits case-insensitively", () => {
      const validated = validateCharacterPatch({
        traits: ["Loyal", "loyal", "MUTIG", "mutig", "Ehrlich"],
      });
      expect(validated.traits).toEqual(["Loyal", "MUTIG", "Ehrlich"]);
    });
  });
});

