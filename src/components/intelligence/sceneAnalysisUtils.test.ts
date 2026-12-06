import { describe, it, expect } from "vitest";
import {
  matchesWordBoundary,
  countOccurrences,
  findMentionedEntities,
  runContinuityChecks,
} from "./sceneAnalysisUtils";
import { CodexEntry } from "../../types/codex";
import { DocumentMeta } from "../../types/project";

const createMockMeta = (overrides: Partial<DocumentMeta> = {}): DocumentMeta => ({
  nodeId: "mock_node_1",
  synopsis: "",
  notes: "",
  keywords: [],
  targets: {},
  custom: {},
  ...overrides,
});

describe("sceneAnalysisUtils", () => {
  it("distinguishes whole names from sub-words using word boundaries", () => {
    const text = "The pianist played a melancholic tune. Outside, Ian waited in the rain with Ian.";
    expect(matchesWordBoundary(text, "Ian")).toBe(true);
    expect(countOccurrences(text, "Ian")).toBe(2);

    const falsePositiveText = "The pianist played a tune.";
    expect(matchesWordBoundary(falsePositiveText, "Ian")).toBe(false);
    expect(countOccurrences(falsePositiveText, "Ian")).toBe(0);
  });

  it("handles German umlauts in word boundaries correctly", () => {
    const text = "Müller ging durch das Tor. Müller sah sich um.";
    expect(matchesWordBoundary(text, "Müller")).toBe(true);
    expect(countOccurrences(text, "Müller")).toBe(2);

    const nonMatch = "Vormüllerei war bekannt.";
    expect(matchesWordBoundary(nonMatch, "Müller")).toBe(false);
  });

  it("finds mentioned entities from codex entries", () => {
    const entries: CodexEntry[] = [
      { id: "c1", category: "character", name: "Valentin", aliases: [], tags: [], fields: {}, body: "" },
      { id: "c2", category: "location", name: "Burg Rabenstein", aliases: [], tags: [], fields: {}, body: "" },
    ];
    const text = "Valentin erreichte die Burg Rabenstein am Abend.";
    const { mentionedCharacters, mentionedLocations } = findMentionedEntities(text, entries);

    expect(mentionedCharacters.length).toBe(1);
    expect(mentionedCharacters[0].name).toBe("Valentin");
    expect(mentionedLocations.length).toBe(1);
    expect(mentionedLocations[0].name).toBe("Burg Rabenstein");
  });

  it("detects continuity contradiction when scene is marked done but empty", () => {
    const issues = runContinuityChecks(
      "",
      createMockMeta({ status: "done" }),
      5,
      [],
      []
    );
    const statusIssue = issues.find((i) => i.id === "status-wordcount-mismatch");
    expect(statusIssue).toBeDefined();
    expect(statusIssue?.severity).toBe("error");
  });

  it("flags warning when POV character is missing from the scene text", () => {
    const text = "Es war eine dunkle und stürmische Nacht im Schloss.";
    const issues = runContinuityChecks(
      text,
      createMockMeta({ synopsis: "Kapitelbeginn", pov: "Valentin" }),
      200,
      [],
      []
    );
    const povIssue = issues.find((i) => i.id === "pov-missing");
    expect(povIssue).toBeDefined();
    expect(povIssue?.severity).toBe("warning");
  });

  it("confirms POV when character is present in the scene text", () => {
    const text = "Valentin blickte auf die Karte des Reichs. Der Nebel stieg langsam auf.";
    const issues = runContinuityChecks(
      text,
      createMockMeta({ synopsis: "Planung", pov: "Valentin" }),
      200,
      [{ id: "1", name: "Valentin", category: "character", count: 1 }],
      []
    );
    const povIssue = issues.find((i) => i.id === "pov-ok");
    expect(povIssue).toBeDefined();
    expect(povIssue?.severity).toBe("ok");
  });
});
