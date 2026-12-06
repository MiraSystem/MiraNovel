import { describe, it, expect } from "vitest";
import { isValidLanguage, getValidatedLanguage, SUPPORTED_UI_LANGUAGES } from "./config";

describe("i18n config language validation", () => {
  it("validates all 9 supported languages", () => {
    for (const lang of SUPPORTED_UI_LANGUAGES) {
      expect(isValidLanguage(lang)).toBe(true);
      expect(getValidatedLanguage(lang)).toBe(lang);
    }
  });

  it("extracts base language if locale with region is provided", () => {
    expect(getValidatedLanguage("de-DE")).toBe("de");
    expect(getValidatedLanguage("en-US")).toBe("en");
    expect(getValidatedLanguage("fr-FR")).toBe("fr");
  });

  it("falls back to 'de' for invalid or unknown languages", () => {
    expect(isValidLanguage("unknown")).toBe(false);
    expect(getValidatedLanguage("unknown")).toBe("de");
    expect(getValidatedLanguage("")).toBe("de");
    expect(getValidatedLanguage(null)).toBe("de");
    expect(getValidatedLanguage(undefined)).toBe("de");
  });
});
