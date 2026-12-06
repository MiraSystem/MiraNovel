import { describe, it, expect } from "vitest";
import { BinderNode } from "../types/project";
import { CodexEntry } from "../types/codex";
import { CharacterProfile, WorldProfile } from "../types/entityProfiles";
import { setCharacterProfileInMeta, setWorldProfileInMeta } from "./entityProfiles";
import {
  buildUnifiedEntities,
  getCharacterEntities,
  getLocationEntities,
  findEntityById,
  findEntityByName,
  characterProfileToCodexFields,
  codexEntryToCharacterProfile,
  worldProfileToCodexFields,
  codexEntryToWorldProfile,
  syncCharacterToCodexEntry,
  syncWorldToCodexEntry,
} from "./entityCentralStore";

describe("entityCentralStore", () => {
  const mockBinderNodes: BinderNode[] = [
    { id: "n_ms", title: "Manuskript", type: "folder", parentId: null, order: 10, includeInCompile: true },
    { id: "s1", title: "Szene 1", type: "text", parentId: "n_ms", order: 20, includeInCompile: true },
    { id: "n_chars", title: "Figuren & Charaktere", type: "folder", parentId: null, order: 30, includeInCompile: false },
    { id: "folder_chars", title: "Hauptfiguren", type: "folder", parentId: "n_chars", order: 35, includeInCompile: false },
    { id: "char_1", title: "Sherlock Holmes", type: "text", parentId: "n_chars", order: 40, includeInCompile: false },
    { id: "char_2", title: "Dr. John Watson", type: "text", parentId: "n_chars", order: 50, includeInCompile: false },
    { id: "n_world", title: "Weltenbau & Schauplätze", type: "folder", parentId: null, order: 60, includeInCompile: false },
    { id: "loc_1", title: "221B Baker Street", type: "text", parentId: "n_world", order: 70, includeInCompile: false },
    { id: "n_trash", title: "Papierkorb", type: "trash", parentId: null, order: 80, includeInCompile: false },
    { id: "char_trash", title: "Gelöschte Figur", type: "text", parentId: "n_trash", order: 90, includeInCompile: false },
  ];

  const mockCodexEntries: CodexEntry[] = [
    {
      id: "char_1",
      category: "character",
      name: "Sherlock Holmes",
      aliases: ["Sherlock", "Meisterdetektiv"],
      tags: ["Detektiv", "Genie"],
      fields: { role: "protagonist" },
      body: "Lebt in der Baker Street.",
    },
    {
      id: "char_trash",
      category: "character",
      name: "Gelöschte Figur",
      aliases: [],
      tags: [],
      fields: {},
      body: "War früher aktiv.",
    },
    {
      id: "item_1",
      category: "item",
      name: "Geige",
      aliases: ["Stradivari"],
      tags: ["Musik"],
      fields: {},
      body: "Sherlocks Instrument.",
    },
  ];

  it("unifies Binder characters into Codex entries preserving aliases and fields", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const sherlock = unified.find((e) => e.id === "char_1");

    expect(sherlock).toBeDefined();
    expect(sherlock?.name).toBe("Sherlock Holmes");
    expect(sherlock?.category).toBe("character");
    expect(sherlock?.aliases).toContain("Sherlock");
    expect(sherlock?.fields.role).toBe("protagonist");
  });

  it("automatically creates entities for Binder characters without prior Codex entry", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const watson = unified.find((e) => e.id === "char_2");

    expect(watson).toBeDefined();
    expect(watson?.name).toBe("Dr. John Watson");
    expect(watson?.category).toBe("character");
  });

  it("automatically creates entities for Binder locations under Weltenbau", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const bakerStreet = unified.find((e) => e.id === "loc_1");

    expect(bakerStreet).toBeDefined();
    expect(bakerStreet?.name).toBe("221B Baker Street");
    expect(bakerStreet?.category).toBe("location");
  });

  it("preserves standalone Codex entries that have no Binder representation", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const geige = unified.find((e) => e.id === "item_1");

    expect(geige).toBeDefined();
    expect(geige?.name).toBe("Geige");
    expect(geige?.category).toBe("item");
  });

  it("ignores deleted Binder nodes in the trash even if they had a Codex entry", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const deleted = unified.find((e) => e.id === "char_trash");

    expect(deleted).toBeUndefined();
  });

  it("does not treat organizational folder nodes as characters", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const folder = unified.find((e) => e.id === "folder_chars");

    expect(folder).toBeUndefined();
  });

  it("filters characters and locations correctly", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);
    const chars = getCharacterEntities(unified);
    const locs = getLocationEntities(unified);

    expect(chars.map((c) => c.name)).toContain("Sherlock Holmes");
    expect(chars.map((c) => c.name)).toContain("Dr. John Watson");
    expect(locs.map((l) => l.name)).toContain("221B Baker Street");
  });

  it("finds entities by ID and by Name/Alias", () => {
    const unified = buildUnifiedEntities(mockBinderNodes, mockCodexEntries);

    expect(findEntityById(unified, "char_1")?.name).toBe("Sherlock Holmes");
    expect(findEntityByName(unified, "Meisterdetektiv")?.id).toBe("char_1");
    expect(findEntityByName(unified, "221b baker street")?.id).toBe("loc_1");
  });

  describe("Character Profile & Codex Synchronization", () => {
    it("converts all character profile fields to Codex key-value fields and back losslessly", () => {
      const fullProfile: CharacterProfile = {
        role: "protagonist",
        age: "34 Jahre",
        occupation: "Beratender Detektiv",
        mark: "Falkennase, Gehrock",
        want: "Das Moriarty-Komplott vereiteln",
        need: "Menschliche Nähe und Vertrauen zulassen",
        flaw: "Gefühlskälte und Arroganz",
        fear: "Geistige Untätigkeit",
        traits: ["brillant", "analytisch", "beobachtungsgabe"],
        relationships: [
          {
            id: "rel_watson_1",
            targetCharacterId: "char_2",
            targetCharacterName: "Dr. Watson",
            relationType: "friend",
            description: "Bester Freund und Chronist",
          },
        ],
      };

      const fields = characterProfileToCodexFields(fullProfile);
      expect(fields.role).toBe("protagonist");
      expect(fields.age).toBe("34 Jahre");
      expect(fields.occupation).toBe("Beratender Detektiv");
      expect(fields.mark).toBe("Falkennase, Gehrock");
      expect(fields.want).toBe("Das Moriarty-Komplott vereiteln");
      expect(fields.need).toBe("Menschliche Nähe und Vertrauen zulassen");
      expect(fields.flaw).toBe("Gefühlskälte und Arroganz");
      expect(fields.fear).toBe("Geistige Untätigkeit");

      const node: BinderNode = {
        id: "char_1",
        title: "Sherlock Holmes",
        type: "text",
        parentId: "n_chars",
        order: 10,
        includeInCompile: false,
      };

      const meta = setCharacterProfileInMeta(null, "char_1", fullProfile);
      const syncedCodex = syncCharacterToCodexEntry(node, meta, "Biografie: Lebt in London.", null);

      expect(syncedCodex.id).toBe("char_1");
      expect(syncedCodex.name).toBe("Sherlock Holmes");
      expect(syncedCodex.tags).toEqual(["brillant", "analytisch", "beobachtungsgabe"]);
      expect(syncedCodex.fields.want).toBe("Das Moriarty-Komplott vereiteln");
      expect(syncedCodex.references).toHaveLength(1);
      expect(syncedCodex.references?.[0].targetId).toBe("char_2");
      expect(syncedCodex.body).toBe("Biografie: Lebt in London.");

      // Rückkonvertierung testen
      const backProfile = codexEntryToCharacterProfile(syncedCodex);
      expect(backProfile.age).toBe("34 Jahre");
      expect(backProfile.occupation).toBe("Beratender Detektiv");
      expect(backProfile.want).toBe("Das Moriarty-Komplott vereiteln");
      expect(backProfile.need).toBe("Menschliche Nähe und Vertrauen zulassen");
      expect(backProfile.flaw).toBe("Gefühlskälte und Arroganz");
      expect(backProfile.fear).toBe("Geistige Untätigkeit");
      expect(backProfile.traits).toEqual(["brillant", "analytisch", "beobachtungsgabe"]);
      expect(backProfile.relationships?.[0].targetCharacterId).toBe("char_2");
    });

    it("synchronizes fantasy and sci-fi traits, magic, anti-magic, and custom attributes seamlessly", () => {
      const fantasyScifiProfile: CharacterProfile = {
        role: "protagonist",
        age: "120 Jahre (sieht aus wie 28)",
        gender: "female",
        species: "Mond-Elfe / Kyborg-Hybrid",
        occupation: "Kampfmagierin & Void-Pilotin",
        mark: "Bionisches rechtes Auge, leuchtende Runen auf linker Hand",
        want: "Das uralte Arkanum vor der Konzerndiktatur retten",
        need: "Lernen, ihre zerstörerische Antimagie zu zähmen",
        flaw: "Gnadenlose Impulsivität",
        fear: "Vollständiger Verlust ihrer Magie",
        magicAbility: "Elementare Blitzmagie & Chrono-Verzerrung",
        magicRank: "Erzmagierin (Rang S, 3200 MP)",
        antiMagic: "Antimagie-Aura (zerstört feindliche Zauber im Umkreis von 5m)",
        psionics: "Telepathie & Gedankenbarriere",
        cybernetics: "Neural-Interface v4.2, Bionischer Reflex-Verstärker",
        specialAbilities: "Phasensprung, Leerenklinge",
        customTraits: [
          { id: "ct_1", name: "Mana-Regeneration", value: "+40% bei Sternenlicht" },
          { id: "ct_2", name: "Cyberware-Toleranz", value: "98% (Exzellent)" },
        ],
        traits: ["Magiebegabt", "Antimagie", "Cyborg", "Psioniker", "Klingenmeister"],
        relationships: [],
      };

      const fields = characterProfileToCodexFields(fantasyScifiProfile);
      expect(fields.gender).toBe("female");
      expect(fields.species).toBe("Mond-Elfe / Kyborg-Hybrid");
      expect(fields.magicAbility).toBe("Elementare Blitzmagie & Chrono-Verzerrung");
      expect(fields.magicRank).toBe("Erzmagierin (Rang S, 3200 MP)");
      expect(fields.antiMagic).toBe("Antimagie-Aura (zerstört feindliche Zauber im Umkreis von 5m)");
      expect(fields.psionics).toBe("Telepathie & Gedankenbarriere");
      expect(fields.cybernetics).toBe("Neural-Interface v4.2, Bionischer Reflex-Verstärker");
      expect(fields.specialAbilities).toBe("Phasensprung, Leerenklinge");
      expect(fields.customTraits).toContain("Mana-Regeneration");

      const node: BinderNode = {
        id: "char_elyra",
        title: "Elyra Sternenläufer",
        type: "text",
        parentId: "n_chars",
        order: 1,
        includeInCompile: true,
      };

      const meta = setCharacterProfileInMeta(null, "char_elyra", fantasyScifiProfile);
      const syncedCodex = syncCharacterToCodexEntry(node, meta, "Hintergrundnotizen zur Heldin.", null);

      expect(syncedCodex.id).toBe("char_elyra");
      expect(syncedCodex.name).toBe("Elyra Sternenläufer");
      expect(syncedCodex.fields.magicAbility).toBe("Elementare Blitzmagie & Chrono-Verzerrung");
      expect(syncedCodex.fields.antiMagic).toBe("Antimagie-Aura (zerstört feindliche Zauber im Umkreis von 5m)");
      expect(syncedCodex.fields.cybernetics).toBe("Neural-Interface v4.2, Bionischer Reflex-Verstärker");
      expect(syncedCodex.tags).toEqual(["Magiebegabt", "Antimagie", "Cyborg", "Psioniker", "Klingenmeister"]);

      // Rückkonvertierung prüfen
      const back = codexEntryToCharacterProfile(syncedCodex);
      expect(back.gender).toBe("female");
      expect(back.species).toBe("Mond-Elfe / Kyborg-Hybrid");
      expect(back.magicAbility).toBe("Elementare Blitzmagie & Chrono-Verzerrung");
      expect(back.magicRank).toBe("Erzmagierin (Rang S, 3200 MP)");
      expect(back.antiMagic).toBe("Antimagie-Aura (zerstört feindliche Zauber im Umkreis von 5m)");
      expect(back.psionics).toBe("Telepathie & Gedankenbarriere");
      expect(back.cybernetics).toBe("Neural-Interface v4.2, Bionischer Reflex-Verstärker");
      expect(back.specialAbilities).toBe("Phasensprung, Leerenklinge");
      expect(back.customTraits).toHaveLength(2);
      expect(back.customTraits?.[0].name).toBe("Mana-Regeneration");
      expect(back.customTraits?.[0].value).toBe("+40% bei Sternenlicht");
      expect(back.traits).toContain("Magiebegabt");
      expect(back.traits).toContain("Antimagie");
    });

    it("synchronizes world profile to Codex entry accurately", () => {
      const worldProfile: WorldProfile = {
        category: "location",
        locationType: "settlement",
        dangerLevel: 45,
        accessibility: "public",
        atmosphere: "Dunkel und verregnet",
        secrets: "Unterirdisches Schmugglerlabyrinth",
        rulerOrOwner: "Scotland Yard",
        customTraits: [
          { id: "t1", name: "historisch", value: "viktorianisch" },
          { id: "t2", name: "neblig", value: "oft" },
        ],
        linkedEntities: [
          {
            id: "link_sherlock",
            name: "Sherlock Holmes",
            type: "character",
            role: "Ermittler vor Ort",
          },
        ],
      };

      const worldFields = worldProfileToCodexFields(worldProfile);
      expect(worldFields.dangerLevel).toBe("45");
      expect(worldFields.atmosphere).toBe("Dunkel und verregnet");

      const node: BinderNode = {
        id: "loc_1",
        title: "221B Baker Street",
        type: "text",
        parentId: "n_world",
        order: 20,
        includeInCompile: false,
      };

      const meta = setWorldProfileInMeta(null, "loc_1", worldProfile);
      const syncedCodex = syncWorldToCodexEntry(node, meta, "Schauplatznotizen.", null);

      expect(syncedCodex.id).toBe("loc_1");
      expect(syncedCodex.name).toBe("221B Baker Street");
      expect(syncedCodex.category).toBe("location");
      expect(syncedCodex.fields.dangerLevel).toBe("45");
      expect(syncedCodex.fields.atmosphere).toBe("Dunkel und verregnet");
      expect(syncedCodex.fields.secrets).toBe("Unterirdisches Schmugglerlabyrinth");
      expect(syncedCodex.tags).toEqual(["historisch: viktorianisch", "neblig: oft"]);
      expect(syncedCodex.body).toBe("Schauplatznotizen.");

      const backProfile = codexEntryToWorldProfile(syncedCodex);
      expect(backProfile.dangerLevel).toBe(45);
      expect(backProfile.atmosphere).toBe("Dunkel und verregnet");
      expect(backProfile.secrets).toBe("Unterirdisches Schmugglerlabyrinth");
      expect(backProfile.customTraits?.[0].name).toBe("historisch");
      expect(backProfile.customTraits?.[0].value).toBe("viktorianisch");
    });
  });
});
