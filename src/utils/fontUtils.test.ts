import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getFontFamilyWithFallback,
  getCachedSystemFonts,
  setCachedSystemFonts,
  clearFontCache,
  FONT_CACHE_TTL,
} from "./fontUtils";

describe("Font Utilities & Fallbacks", () => {
  let store: Record<string, string> = {};
  let originalLocalStorage: any;

  beforeEach(() => {
    store = {};
    clearFontCache();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, val: string) => {
        store[key] = val;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };
  });

  afterEach(() => {
    clearFontCache();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("Fallback Generation & Sanitization", () => {
    it("generates correct serif fallbacks for book novel fonts", () => {
      const fallback = getFontFamilyWithFallback("Baskerville");
      expect(fallback).toContain('"Baskerville"');
      expect(fallback).toContain("Georgia");
      expect(fallback).toContain("serif");

      const caslon = getFontFamilyWithFallback("Adobe Caslon Pro");
      expect(caslon).toContain("serif");
    });

    it("generates monospace fallbacks for typewriter and code fonts", () => {
      const mono = getFontFamilyWithFallback("Courier Prime");
      expect(mono).toContain("monospace");
      expect(mono).toContain("Courier New");

      const consolas = getFontFamilyWithFallback("Consolas");
      expect(consolas).toContain("monospace");
    });

    it("generates sans-serif fallbacks for modern UI fonts", () => {
      const arial = getFontFamilyWithFallback("Arial");
      expect(arial).toContain("sans-serif");
      expect(arial).toContain("Segoe UI");

      const helvetica = getFontFamilyWithFallback("Helvetica Neue");
      expect(helvetica).toContain("sans-serif");
    });

    it("escapes quotes and backslashes in font names to prevent CSS injection", () => {
      const dangerousFont = 'MyFont"OnFire\\Extra';
      const result = getFontFamilyWithFallback(dangerousFont);
      expect(result).not.toContain('"OnFire\\');
      expect(result.startsWith('"MyFontOnFireExtra"')).toBe(true);
    });

    it("returns default serif fallback when font is empty or null", () => {
      const fallback = getFontFamilyWithFallback("");
      expect(fallback).toContain("Georgia");
      expect(fallback).toContain("serif");
    });

    it("returns as-is when font already contains comma-separated font stack", () => {
      const stack = "CustomFont, Arial, sans-serif";
      expect(getFontFamilyWithFallback(stack)).toBe(stack);
    });
  });

  describe("Cache Handling & TTL", () => {
    it("caches and retrieves font lists correctly within TTL", () => {
      const testFonts = ["Arial", "Baskerville", "Garamond"];
      setCachedSystemFonts(testFonts);
      const cached = getCachedSystemFonts();
      expect(cached).toEqual(testFonts);
    });

    it("clears font cache with clearFontCache()", () => {
      setCachedSystemFonts(["Arial", "Baskerville"]);
      expect(getCachedSystemFonts()).not.toBeNull();
      clearFontCache();
      expect(getCachedSystemFonts()).toBeNull();
    });

    it("expires cache after 24 hours (TTL)", () => {
      const testFonts = ["Arial", "Times New Roman"];
      // Simulate stored cache older than 24 hours
      const expiredTimestamp = Date.now() - FONT_CACHE_TTL - 5000;
      store["miranovel_system_fonts_cache"] = JSON.stringify({
        fonts: testFonts,
        timestamp: expiredTimestamp,
      });

      // Clear memory cache so it reads from localStorage
      clearFontCache();
      // restore localStorage entry cleared by clearFontCache
      store["miranovel_system_fonts_cache"] = JSON.stringify({
        fonts: testFonts,
        timestamp: expiredTimestamp,
      });

      expect(getCachedSystemFonts()).toBeNull();
    });

    it("handles corrupted or malformed data in localStorage gracefully", () => {
      store["miranovel_system_fonts_cache"] = "NOT_A_VALID_JSON{";
      expect(getCachedSystemFonts()).toBeNull();

      store["miranovel_system_fonts_cache"] = JSON.stringify({
        fonts: "not-an-array",
        timestamp: Date.now(),
      });
      expect(getCachedSystemFonts()).toBeNull();

      store["miranovel_system_fonts_cache"] = JSON.stringify({
        fonts: ["Arial"],
        timestamp: "not-a-number",
      });
      expect(getCachedSystemFonts()).toBeNull();
    });

    it("works in-memory even when localStorage throws errors", () => {
      (globalThis as any).localStorage = {
        getItem: () => {
          throw new Error("QuotaExceeded / SecurityError");
        },
        setItem: () => {
          throw new Error("QuotaExceeded / SecurityError");
        },
        removeItem: () => {
          throw new Error("QuotaExceeded / SecurityError");
        },
      };

      setCachedSystemFonts(["Arial", "Courier"]);
      expect(getCachedSystemFonts()).toEqual(["Arial", "Courier"]);
      clearFontCache();
      expect(getCachedSystemFonts()).toBeNull();
    });
  });
});
