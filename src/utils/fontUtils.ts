/**
 * MiraNovel Schriftarten-Dienstprogramme
 * Zwischenspeicherung, Fallback-Generierung & Klassifizierung
 */

const FONT_CACHE_KEY = "miranovel_system_fonts_cache";
export const FONT_CACHE_TTL = 1000 * 60 * 60 * 24; // 24 Stunden

let memoryFontCache: { fonts: string[]; timestamp: number } | null = null;

export function clearFontCache(): void {
  memoryFontCache = null;
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(FONT_CACHE_KEY);
    } catch {
      // ignore
    }
  }
}

export function getCachedSystemFonts(): string[] | null {
  const now = Date.now();

  // 1. In-Memory-Cache mit Zeitstempelprüfung (ignoriert abgelaufene Caches)
  if (
    memoryFontCache &&
    memoryFontCache.fonts.length > 0 &&
    now - memoryFontCache.timestamp < FONT_CACHE_TTL
  ) {
    return memoryFontCache.fonts;
  }

  // 2. LocalStorage-Cache prüfen
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(FONT_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.fonts) &&
          typeof parsed.timestamp === "number" &&
          now - parsed.timestamp < FONT_CACHE_TTL
        ) {
          memoryFontCache = { fonts: parsed.fonts, timestamp: parsed.timestamp };
          return parsed.fonts;
        }
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export function setCachedSystemFonts(fonts: string[]): void {
  if (!fonts || fonts.length === 0) return;
  const now = Date.now();
  memoryFontCache = { fonts, timestamp: now };

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(
        FONT_CACHE_KEY,
        JSON.stringify({ fonts, timestamp: now })
      );
    } catch {
      // ignore
    }
  }
}

/**
 * Gibt eine vollständige CSS-Font-Family mit Fallbacks zurück.
 * Schützt die visuelle Darstellung bei fehlenden Schriften
 * und maskiert Sonderzeichen/Anführungszeichen sicher.
 */
export function getFontFamilyWithFallback(font: string): string {
  if (!font) return "Georgia, 'Palatino Linotype', 'Times New Roman', Garamond, serif";
  if (font.includes(",")) return font;

  // Maskieren von Anführungszeichen und Backslashes im Schriftnamen
  const cleanFont = font.replace(/["\\]/g, "").trim();
  const lower = cleanFont.toLowerCase();

  // Monospace (Schreibmaschine / Code)
  if (
    lower.includes("mono") ||
    lower.includes("consolas") ||
    lower.includes("courier") ||
    lower.includes("typewriter")
  ) {
    return `"${cleanFont}", Consolas, "Courier New", Courier, monospace`;
  }

  // Sans-Serif (Moderne serifenlose Schriften)
  if (
    lower.includes("sans") ||
    lower.includes("arial") ||
    lower.includes("helvetica") ||
    lower.includes("segoe") ||
    lower.includes("calibri") ||
    lower.includes("tahoma") ||
    lower.includes("verdana") ||
    lower.includes("gothic")
  ) {
    return `"${cleanFont}", "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  }

  // Standard-Roman & Belletristik: Serif-Fallback
  return `"${cleanFont}", Georgia, "Palatino Linotype", "Times New Roman", Garamond, serif`;
}

export const DEFAULT_SYSTEM_FONTS = [
  "Arial",
  "Baskerville",
  "Baskerville Old Face",
  "Book Antiqua",
  "Calibri",
  "Cambria",
  "Caslon",
  "Century Gothic",
  "Century Schoolbook",
  "Consolas",
  "Constantia",
  "Courier New",
  "Courier Prime",
  "Franklin Gothic",
  "Garamond",
  "Georgia",
  "Gill Sans",
  "Helvetica",
  "Lucida Bright",
  "Lucida Sans",
  "Minion Pro",
  "Palatino",
  "Palatino Linotype",
  "Segoe UI",
  "Times New Roman",
  "Trebuchet MS",
  "Verdana",
];
