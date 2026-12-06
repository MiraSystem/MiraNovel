import { describe, it, expect } from "vitest";
import { BinderNode } from "../types/project";
import { CodexEntry } from "../types/codex";
import { deriveAtlasCharacters, deriveAtlasLocations } from "./atlasFrontendSync";

describe("atlasFrontendSync", () => {
  const binderNodes: BinderNode[] = [
    { id: "n_ms", title: "Manuskript", type: "folder", parentId: null, order: 10, includeInCompile: true },
    { id: "n_chars", title: "Figuren & Charaktere", type: "folder", parentId: null, order: 20, includeInCompile: false },
    { id: "char_1", title: "Anna Leit", type: "text", parentId: "n_chars", order: 30, includeInCompile: false },
    { id: "n_world", title: "Weltenbau & Schauplätze", type: "folder", parentId: null, order: 40, includeInCompile: false },
    { id: "loc_1", title: "Hafenstadt Kolver", type: "text", parentId: "n_world", order: 50, includeInCompile: false },
    { id: "loc_2", title: "Bergfestung", type: "text", parentId: "n_world", order: 51, includeInCompile: false },
  ];

  it("leitet alle Figuren aus dem Binder ab, auch ohne Codex-Eintrag", () => {
    const chars = deriveAtlasCharacters(binderNodes, []);
    expect(chars.map((c) => c.name)).toContain("Anna Leit");
  });

  it("leitet reine Codex-Figuren ab, auch ohne Binder-Knoten", () => {
    const codex: CodexEntry[] = [
      { id: "codex_char", category: "character", name: "Fremdling", aliases: [], tags: [], fields: {}, body: "" },
    ];
    const chars = deriveAtlasCharacters([], codex);
    expect(chars.map((c) => c.name)).toContain("Fremdling");
  });

  it("zeigt alle Weltbau-Knoten als Orte, auch wenn der Codex-Kategorie abweicht", () => {
    const codex: CodexEntry[] = [
      // Abweichende Kategorie am Prime-Eintrag darf den Ort nicht aus dem Atlas verdrängen
      { id: "loc_1", category: "faction", name: "Hafenstadt Kolver", aliases: [], tags: [], fields: {}, body: "" },
    ];
    const locs = deriveAtlasLocations(binderNodes, codex);
    const names = locs.map((l) => l.name);
    expect(names).toContain("Hafenstadt Kolver");
    expect(names).toContain("Bergfestung");
  });

  it("berücksichtigt reine Codex-Orte ohne Binder-Knoten", () => {
    const codex: CodexEntry[] = [
      { id: "codex_loc", category: "location", name: "Nebelmoor", aliases: [], tags: [], fields: {}, body: "" },
    ];
    const locs = deriveAtlasLocations([], codex);
    expect(locs.map((l) => l.name)).toContain("Nebelmoor");
  });
});
