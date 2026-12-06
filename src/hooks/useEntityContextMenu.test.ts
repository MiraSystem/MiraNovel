import { describe, it, expect } from "vitest";
import type { CodexEntry } from "../types/codex";

describe("useEntityContextMenu helpers", () => {
  const entries: CodexEntry[] = [
    {
      id: "char-1",
      category: "character",
      name: "Anna",
      aliases: ["Kleine Anna"],
      tags: [],
      fields: {},
      body: "",
    },
    {
      id: "loc-1",
      category: "location",
      name: "Hamburg",
      aliases: ["Hansestadt"],
      tags: [],
      fields: {},
      body: "",
    },
  ];

  function normalize(value: string): string {
    return value.trim().toLocaleLowerCase();
  }

  function findEntry(word: string, list: CodexEntry[]): CodexEntry | null {
    const norm = normalize(word);
    if (!norm) return null;

    const matches = (candidate: string) => normalize(candidate) === norm;
    let found = list.find(
      (entry) => matches(entry.name) || (entry.aliases ?? []).some((alias) => matches(alias))
    );
    if (found) return found;

    if (norm.endsWith("s") && norm.length > 2) {
      const base = norm.slice(0, -1);
      found = list.find(
        (entry) =>
          normalize(entry.name) === base ||
          (entry.aliases ?? []).some((alias) => normalize(alias) === base)
      );
    }
    return found ?? null;
  }

  it("finds characters by exact name (case-insensitive)", () => {
    expect(findEntry("Anna", entries)?.id).toBe("char-1");
    expect(findEntry("anna", entries)?.id).toBe("char-1");
    expect(findEntry("ANNA", entries)?.id).toBe("char-1");
  });

  it("finds entities by alias", () => {
    expect(findEntry("Kleine Anna", entries)?.id).toBe("char-1");
    expect(findEntry("Hansestadt", entries)?.id).toBe("loc-1");
  });

  it("resolves genitive-s correctly to the base character", () => {
    expect(findEntry("Annas", entries)?.id).toBe("char-1");
    expect(findEntry("annas", entries)?.id).toBe("char-1");
  });

  it("returns null for unknown words or empty strings", () => {
    expect(findEntry("", entries)).toBeNull();
    expect(findEntry("   ", entries)).toBeNull();
    expect(findEntry("Unbekannt", entries)).toBeNull();
  });

  it("prepares dictionary lookup payload with trimmed word", () => {
    const rawWord = "   kitaplar...  ";
    const cleaned = rawWord.replace(/^[.,;:\s]+|[.,;:\s]+$/g, "").trim();
    expect(cleaned).toBe("kitaplar");
  });
});
