import { describe, it, expect } from "vitest";
import { getWordLists } from "./wordLists";

describe("getWordLists", () => {
  it("provides German filler words, phrases, and stopwords for 'de'", () => {
    const { fillers, phraseFillers, stopwords } = getWordLists("de");
    expect(fillers.has("eigentlich")).toBe(true);
    expect(fillers.has("sozusagen")).toBe(true);
    expect(phraseFillers).toContain("im grunde genommen");
    expect(stopwords.has("und")).toBe(true);
    expect(stopwords.has("der")).toBe(true);
  });

  it("provides English filler words, phrases, and stopwords for 'en'", () => {
    const { fillers, phraseFillers, stopwords } = getWordLists("en");
    expect(fillers.has("really")).toBe(true);
    expect(fillers.has("actually")).toBe(true);
    expect(phraseFillers).toContain("kind of");
    expect(phraseFillers).toContain("sort of");
    expect(stopwords.has("the")).toBe(true);
    expect(stopwords.has("and")).toBe(true);
  });

  it("provides Turkish filler words, phrases, and stopwords for 'tr'", () => {
    const { fillers, phraseFillers, stopwords } = getWordLists("tr");
    expect(fillers.has("aslında")).toBe(true);
    expect(fillers.has("zaten")).toBe(true);
    expect(phraseFillers).toContain("bir nevi");
    expect(stopwords.has("ve")).toBe(true);
    expect(stopwords.has("için")).toBe(true);
  });

  it("provides French filler words, phrases, and stopwords for 'fr'", () => {
    const { fillers, phraseFillers, stopwords } = getWordLists("fr");
    expect(fillers.has("vraiment")).toBe(true);
    expect(fillers.has("enfin")).toBe(true);
    expect(phraseFillers).toContain("en fait");
    expect(phraseFillers).toContain("en quelque sorte");
    expect(stopwords.has("le")).toBe(true);
    expect(stopwords.has("dans")).toBe(true);
  });

  it("provides Spanish filler words, phrases, and stopwords for 'es'", () => {
    const { fillers, phraseFillers, stopwords } = getWordLists("es");
    expect(fillers.has("realmente")).toBe(true);
    expect(phraseFillers).toContain("por así decirlo");
    expect(stopwords.has("el")).toBe(true);
    expect(stopwords.has("pero")).toBe(true);
  });

  it("handles custom multi-word phrases and single words cleanly", () => {
    const { fillers, phraseFillers } = getWordLists("en", ["at any rate", "gosh"]);
    expect(fillers.has("gosh")).toBe(true);
    expect(phraseFillers).toContain("at any rate");
  });
});
