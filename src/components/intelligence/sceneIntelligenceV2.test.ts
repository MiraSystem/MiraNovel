import { describe, it, expect } from "vitest";
import { BinderNode, DocumentMeta } from "../../types/project";
import { CodexEntry } from "../../types/codex";
import { resolveEntities, matchesWordBoundary } from "./entityResolver";
import { getOrderedManuscriptScenes, getAdjacentScenes } from "./sceneNavigation";
import { runContinuityEngine } from "./continuityEngine";
import { migrateDocumentMeta } from "./metaMigration";

const createMockNode = (id: string, order: number, title: string, parentId: string | null = "n_manuscript"): BinderNode => ({
  id,
  order,
  title,
  parentId,
  type: "text",
  includeInCompile: true,
});

const createMockMeta = (overrides: Partial<DocumentMeta> = {}): DocumentMeta => ({
  nodeId: "mock_node_1",
  synopsis: "",
  notes: "",
  keywords: [],
  targets: {},
  custom: {},
  ...overrides,
});

describe("Szenen-Intelligenz V2", () => {
  // Test 1: Ich-Perspektive ohne namentliche POV-Erwähnung
  it("erzeugt keine Fehlwarnung bei Ich-Perspektive ohne namentliche POV-Erwähnung", () => {
    const povChar: CodexEntry = {
      id: "char_valentin",
      category: "character",
      name: "Valentin",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    };

    const firstPersonText =
      "Ich blickte über die nebelverhangenen Dächer der Stadt. Meine Hände zitterten leicht vor Kälte, doch ich wusste genau, was ich zu tun hatte. Es gab kein Zurück mehr.";

    const node = createMockNode("s1", 1, "Kapitel 1 - Szene 1");
    const meta = createMockMeta({
      povCharacterId: "char_valentin",
      pov: "Valentin",
      synopsis: "Einführung in die Mission",
      characterIds: ["char_valentin"],
    });

    const issues = runContinuityEngine({
      currentNode: node,
      currentMeta: meta,
      words: 250,
      chars: 1200,
      body: firstPersonText,
      codexEntries: [povChar],
    });

    // Keine Warnung, dass POV nicht im Text steht!
    const povWarning = issues.find((i) => i.id === "pov-missing" || (i.severity === "warning" && i.id.includes("pov")));
    expect(povWarning).toBeUndefined();

    // POV-Bestätigung vorhanden mit severity "ok"
    const povConfirmed = issues.find((i) => i.id === "pov-confirmed");
    expect(povConfirmed).toBeDefined();
    expect(povConfirmed?.severity).toBe("ok");
  });

  // Test 2: Identische oder ähnliche Figurennamen & Überlappungsschutz
  it("verhindert doppelte oder falsche Treffer bei ähnlichen und überlappenden Namen", () => {
    const entries: CodexEntry[] = [
      { id: "c1", category: "character", name: "Arthur Conan Doyle", aliases: [], tags: [], fields: {}, body: "" },
      { id: "c2", category: "character", name: "Arthur", aliases: [], tags: [], fields: {}, body: "" },
      { id: "c3", category: "character", name: "Anna-Lena", aliases: [], tags: [], fields: {}, body: "" },
      { id: "c4", category: "character", name: "Anna", aliases: [], tags: [], fields: {}, body: "" },
    ];

    const text = "Arthur Conan Doyle traf Anna-Lena gestern im Park. Später kam auch noch Arthur dazu.";
    const detected = resolveEntities(text, entries, "character");

    const doyle = detected.find((d) => d.id === "c1");
    const arthur = detected.find((d) => d.id === "c2");
    const annaLena = detected.find((d) => d.id === "c3");
    const anna = detected.find((d) => d.id === "c4");

    // "Arthur Conan Doyle" genau 1x
    expect(doyle?.count).toBe(1);
    // "Arthur" allein genau 1x (der zweite Satz), NICHT fälschlicherweise im längeren Namen mitgezählt!
    expect(arthur?.count).toBe(1);
    // "Anna-Lena" genau 1x
    expect(annaLena?.count).toBe(1);
    // "Anna" darf NICHT als Teilwort von "Anna-Lena" gematcht werden!
    expect(anna).toBeUndefined();
  });

  // Test 3: Unicode-Namen (Deutsch und Türkisch)
  it("erkennt deutsche und türkische Unicode-Namen zuverlässig an Wortgrenzen", () => {
    const entries: CodexEntry[] = [
      { id: "u1", category: "character", name: "Görres", aliases: [], tags: [], fields: {}, body: "" },
      { id: "u2", category: "character", name: "Weiß", aliases: [], tags: [], fields: {}, body: "" },
      { id: "u3", category: "character", name: "Çağlar", aliases: [], tags: [], fields: {}, body: "" },
      { id: "u4", category: "character", name: "Şule", aliases: [], tags: [], fields: {}, body: "" },
      { id: "u5", category: "character", name: "Özlem", aliases: [], tags: [], fields: {}, body: "" },
      { id: "u6", category: "character", name: "İsmail", aliases: [], tags: [], fields: {}, body: "" },
    ];

    const text = "Görres diskutierte mit Weiß. Währenddessen sprachen Çağlar, Şule, Özlem und İsmail über den Plan.";
    const detected = resolveEntities(text, entries, "character");

    expect(detected.length).toBe(6);
    expect(detected.map((d) => d.name)).toContain("Görres");
    expect(detected.map((d) => d.name)).toContain("Weiß");
    expect(detected.map((d) => d.name)).toContain("Çağlar");
    expect(detected.map((d) => d.name)).toContain("Şule");
    expect(detected.map((d) => d.name)).toContain("Özlem");
    expect(detected.map((d) => d.name)).toContain("İsmail");

    // Teilwort-Test: "Gör" oder "lar" dürfen nicht matchen
    expect(matchesWordBoundary("Vorgörres", "Görres")).toBe(false);
    expect(matchesWordBoundary("Çağlarlar", "Çağlar")).toBe(false);
  });

  // Test 4: Aliasnamen
  it("erkennt Figuren auch anhand ihrer konfigurierten Aliase", () => {
    const entries: CodexEntry[] = [
      {
        id: "c_fuchs",
        category: "character",
        name: "Klaus von Staufen",
        aliases: ["Der Fuchs", "Klaus"],
        tags: [],
        fields: {},
        body: "",
      },
    ];

    const text = "Der Fuchs schlich durch die Gasse. Niemand ahnte, dass Klaus hier war.";
    const detected = resolveEntities(text, entries, "character");

    expect(detected.length).toBe(1);
    expect(detected[0].name).toBe("Klaus von Staufen");
    expect(detected[0].count).toBe(2);
    expect(detected[0].matchedPhrases).toContain("Der Fuchs");
    expect(detected[0].matchedPhrases).toContain("Klaus");
  });

  // Test 5: Verschieben von Szenen
  it("berücksichtigt das Verschieben und Umsortieren von Szenen in der Binder-Navigation", () => {
    const nodeA = createMockNode("scene_a", 0, "Szene A");
    const nodeB = createMockNode("scene_b", 10, "Szene B");
    const nodeC = createMockNode("scene_c", 20, "Szene C");

    const binderNodes = [
      { id: "n_manuscript", order: 0, title: "Manuskript", parentId: null, type: "folder" as const, includeInCompile: true },
      nodeA,
      nodeB,
      nodeC,
    ];

    // Ursprüngliche Reihenfolge: A -> B -> C
    let navB = getAdjacentScenes(binderNodes, "scene_b");
    expect(navB.prevScene?.id).toBe("scene_a");
    expect(navB.nextScene?.id).toBe("scene_c");

    // Verschieben: Szene C wird vor Szene B verschoben (order 5)
    const reorderedNodes = [
      binderNodes[0],
      nodeA,
      { ...nodeC, order: 5 },
      nodeB,
    ];

    // Neue Reihenfolge: A -> C -> B
    const ordered = getOrderedManuscriptScenes(reorderedNodes);
    expect(ordered.map((n) => n.id)).toEqual(["scene_a", "scene_c", "scene_b"]);

    navB = getAdjacentScenes(reorderedNodes, "scene_b");
    expect(navB.prevScene?.id).toBe("scene_c");
    expect(navB.nextScene).toBeNull();

    const navC = getAdjacentScenes(reorderedNodes, "scene_c");
    expect(navC.prevScene?.id).toBe("scene_a");
    expect(navC.nextScene?.id).toBe("scene_b");
  });

  // Test 6: Gelöschte Codex-Einträge
  it("erkennt ungültige Referenzen auf gelöschte Codex-Einträge", () => {
    const node = createMockNode("s1", 1, "Szene mit verwaisten IDs");
    const meta = createMockMeta({
      povCharacterId: "deleted_char_1",
      characterIds: ["deleted_char_2"],
      settingLocationId: "deleted_loc_1",
    });

    const issues = runContinuityEngine({
      currentNode: node,
      currentMeta: meta,
      words: 100,
      chars: 500,
      body: "Textinhalt",
      codexEntries: [], // Keine Einträge vorhanden
    });

    const invalidPov = issues.find((i) => i.id === "invalid-pov-ref-deleted_char_1");
    const invalidChar = issues.find((i) => i.id === "invalid-character-ref-deleted_char_2");
    const invalidLoc = issues.find((i) => i.id === "invalid-location-ref-deleted_loc_1");

    expect(invalidPov?.severity).toBe("error");
    expect(invalidChar?.severity).toBe("error");
    expect(invalidLoc?.severity).toBe("error");
  });

  // Test 7: Gleichzeitige Figurenpräsenz an unterschiedlichen Orten
  it("erkennt gleichzeitige Anwesenheit derselben Figur an unterschiedlichen Schauplätzen", () => {
    const charEntry: CodexEntry = {
      id: "char_sherlock",
      category: "character",
      name: "Sherlock",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    };

    const node1 = createMockNode("sc_london", 1, "Szene in London");
    const node2 = createMockNode("sc_paris", 2, "Szene in Paris");

    const meta1 = createMockMeta({
      nodeId: "sc_london",
      storyDate: "1895-05-01",
      storyTime: "12:00",
      setting: "London",
      characterIds: ["char_sherlock"],
    });

    const meta2 = createMockMeta({
      nodeId: "sc_paris",
      storyDate: "1895-05-01",
      storyTime: "12:00",
      setting: "Paris",
      characterIds: ["char_sherlock"],
    });

    const issues = runContinuityEngine({
      currentNode: node1,
      currentMeta: meta1,
      words: 100,
      chars: 600,
      body: "Sherlock ermittelte in London.",
      allManuscriptNodes: [node1, node2],
      allMetas: {
        sc_london: meta1,
        sc_paris: meta2,
      },
      codexEntries: [charEntry],
    });

    const conflict = issues.find((i) => i.id.startsWith("simultaneous-presence-char_sherlock"));
    expect(conflict).toBeDefined();
    expect(conflict?.severity).toBe("error");
    expect(conflict?.sceneIds).toContain("sc_london");
    expect(conflict?.sceneIds).toContain("sc_paris");
  });

  // Test 8: Szenen ohne Zeitangaben
  it("löst bei fehlenden Zeitangaben keine ungerechtfertigten Zeitkonflikte aus", () => {
    const charEntry: CodexEntry = {
      id: "char_elena",
      category: "character",
      name: "Elena",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    };

    const node1 = createMockNode("s1", 1, "Szene 1");
    const node2 = createMockNode("s2", 2, "Szene 2");

    const meta1 = createMockMeta({
      nodeId: "s1",
      setting: "Hafen",
      characterIds: ["char_elena"],
      // Keine storyDate / storyTime
    });

    const meta2 = createMockMeta({
      nodeId: "s2",
      setting: "Burg",
      characterIds: ["char_elena"],
    });

    const issues = runContinuityEngine({
      currentNode: node1,
      currentMeta: meta1,
      words: 80,
      chars: 400,
      body: "Elena ging zum Hafen.",
      allManuscriptNodes: [node1, node2],
      allMetas: { s1: meta1, s2: meta2 },
      codexEntries: [charEntry],
    });

    const conflict = issues.find((i) => i.id.startsWith("simultaneous-presence"));
    expect(conflict).toBeUndefined();
  });

  // Test 9: Leere Szenen
  it("behandelt leere Szenen fehlerfrei und prüft Status-Widerspruch", () => {
    const node = createMockNode("empty_scene", 1, "Leere Szene");

    // 1. Unfertige leere Szene: keine Abstürze
    const draftMeta = createMockMeta({ status: "todo" });
    const draftIssues = runContinuityEngine({
      currentNode: node,
      currentMeta: draftMeta,
      words: 0,
      chars: 0,
      body: "",
      codexEntries: [],
    });
    expect(draftIssues.find((i) => i.id === "status-wordcount-mismatch")).toBeUndefined();

    // 2. Als 'done' markierte leere Szene: Status-Widerspruch
    const doneMeta = createMockMeta({ status: "done" });
    const doneIssues = runContinuityEngine({
      currentNode: node,
      currentMeta: doneMeta,
      words: 0,
      chars: 0,
      body: "",
      codexEntries: [],
    });
    const mismatch = doneIssues.find((i) => i.id === "status-wordcount-mismatch");
    expect(mismatch).toBeDefined();
    expect(mismatch?.severity).toBe("error");
  });

  // Test 10: Migration bestehender Projekte
  it("migriert alte Projekte mit reinen Namens-Metadaten sicher auf Entity-IDs", () => {
    const codex: CodexEntry[] = [
      {
        id: "char_99",
        category: "character",
        name: "Valentin Graf",
        aliases: ["Valentin"],
        tags: [],
        fields: {},
        body: "",
      },
      {
        id: "loc_55",
        category: "location",
        name: "Burg Rabenstein",
        aliases: ["Rabenstein"],
        tags: [],
        fields: {},
        body: "",
      },
    ];

    // Altes DocumentMeta ohne Entity-IDs
    const legacyMeta: DocumentMeta = {
      nodeId: "old_node_1",
      synopsis: "Alte Inhaltsangabe",
      notes: "Notizen",
      keywords: ["Spannung"],
      targets: {},
      pov: "Valentin", // alter String
      setting: "Burg Rabenstein", // alter String
      custom: {
        characterIds: JSON.stringify(["char_99"]),
      },
    };

    const migrated = migrateDocumentMeta(legacyMeta, "old_node_1", codex);

    // POV-ID aufgelöst
    expect(migrated.povCharacterId).toBe("char_99");
    expect(migrated.pov).toBe("Valentin Graf");

    // Setting-ID aufgelöst
    expect(migrated.settingLocationId).toBe("loc_55");
    expect(migrated.setting).toBe("Burg Rabenstein");

    // Bestehende Daten nicht überschrieben
    expect(migrated.synopsis).toBe("Alte Inhaltsangabe");
    expect(migrated.characterIds).toContain("char_99");
    expect(migrated.custom.characterIds).toBeDefined();
  });
});
