import { describe, it, expect } from "vitest";
import { dictionaryApi } from "./dictionaryApi";

describe("dictionaryApi", () => {
  it("provides correct info for Turkish Dilek dictionary", async () => {
    const info = await dictionaryApi.getInfo("tr-TR");
    expect(info.installed).toBe(true);
    expect(info.dictionaryName).toBe("Dilek Türkçe Sözlük");
    expect(info.language).toBe("tr-TR");
  });

  it("provides correct info for German dictionary", async () => {
    const info = await dictionaryApi.getInfo("de-DE");
    expect(info.installed).toBe(true);
    expect(info.dictionaryName).toContain("Duden");
    expect(info.language).toBe("de-DE");
  });

  it("handles uninstalled language correctly", async () => {
    const info = await dictionaryApi.getInfo("fr-FR");
    expect(info.installed).toBe(false);
    expect(info.description).toContain("kein Wörterbuch installiert");
  });

  it("looks up Turkish word 'dilek' in Dilek Sözlük", async () => {
    const res = await dictionaryApi.lookup("tr-TR", "dilek");
    expect(res.found).toBe(true);
    expect(res.entries.length).toBeGreaterThan(0);
    const entry = res.entries[0];
    expect(entry.word).toBe("dilek");
    expect(entry.meanings[0].definition).toContain("Bir kimsenin gerçekleşmesini istediği");
    expect(entry.idioms).toContain("dilek tutmak");
  });

  it("supports Turkish morphological plural stemming", async () => {
    const res = await dictionaryApi.lookup("tr-TR", "kitaplar");
    expect(res.found).toBe(true);
    expect(res.entries[0].word).toBe("kitap");
  });

  it("looks up German word 'roman'", async () => {
    const res = await dictionaryApi.lookup("de-DE", "roman");
    expect(res.found).toBe(true);
    expect(res.entries[0].word).toBe("Roman");
  });

  it("returns uninstalled message for unsupported language lookup", async () => {
    const res = await dictionaryApi.lookup("es-ES", "palabra");
    expect(res.found).toBe(false);
    expect(res.message).toContain("kein Wörterbuch installiert");
  });

  it("returns not found for unknown word", async () => {
    const res = await dictionaryApi.lookup("tr-TR", "hayalikelimeyok");
    expect(res.found).toBe(false);
    expect(res.entries.length).toBe(0);
  });
});
