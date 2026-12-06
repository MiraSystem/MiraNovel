import { decodeEntities, normalizePlainText } from "./plainText";

export interface DocumentPreview {
  heading: string | null;
  firstParagraph: string | null;
}

export const decodeAllEntities = (text: string): string => {
  let res = decodeEntities(text);
  // Häufige typografische und Umlaut-Entities erweitern
  res = res
    .replace(/&Auml;/g, "Ä")
    .replace(/&auml;/g, "ä")
    .replace(/&Ouml;/g, "Ö")
    .replace(/&ouml;/g, "ö")
    .replace(/&Uuml;/g, "Ü")
    .replace(/&uuml;/g, "ü")
    .replace(/&szlig;/g, "ß")
    .replace(/&bdquo;/g, "„")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’");
  return res;
};

/**
 * Extrahiert eine optionale Überschrift und den ersten Textabsatz
 * aus TipTap-HTML oder Markdown-Inhalten für Vorschauzwecke (z. B. Corkboard).
 */
export function extractDocumentPreview(content: string | null | undefined): DocumentPreview {
  if (!content || !content.trim()) {
    return { heading: null, firstParagraph: null };
  }

  const trimmed = content.trim();

  // 1. Wenn ein DOM-Kontext verfügbar ist (Browser / Desktop UI)
  if (typeof document !== "undefined") {
    try {
      const container = document.createElement("div");
      container.innerHTML = trimmed;

      // Überschrift suchen (h1, h2, h3, h4)
      let heading: string | null = null;
      const headingEl = container.querySelector("h1, h2, h3, h4, h5, h6");
      if (headingEl) {
        const hText = headingEl.textContent?.trim() || "";
        if (hText) {
          heading = decodeAllEntities(hText);
        }
      }

      // Paragraphen oder Fließtext durchsuchen
      let firstParagraph: string | null = null;
      const paragraphs = container.querySelectorAll("p, div, blockquote, li");
      for (let i = 0; i < paragraphs.length; i++) {
        const p = paragraphs[i];
        // Überschriften ignorieren, wenn sie als p dargestellt sind
        const text = p.textContent?.trim() || "";
        if (text && text !== heading) {
          firstParagraph = normalizePlainText(decodeAllEntities(text));
          break;
        }
      }

      // Falls keine Absatztags vorhanden waren, aber Text existiert
      if (!firstParagraph) {
        const fullText = normalizePlainText(decodeAllEntities(container.textContent || ""));
        const lines = fullText.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length > 0) {
          const startIdx = heading && lines[0] === heading ? 1 : 0;
          if (lines[startIdx]) {
            firstParagraph = lines[startIdx];
          }
        }
      }

      return { heading, firstParagraph };
    } catch {
      // Fallback auf Plaintext / Regex unten
    }
  }

  // 2. Fallback ohne DOM (z. B. Plain Text, Tests oder reines Markdown)
  let heading: string | null = null;
  let firstParagraph: string | null = null;

  // HTML Überschrift match
  const hMatch = trimmed.match(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/is);
  if (hMatch && hMatch[1]) {
    const rawH = hMatch[1].replace(/<[^>]*>/g, "").trim();
    if (rawH) {
      heading = decodeAllEntities(rawH);
    }
  }

  // Absätze aus HTML isolieren
  const pMatches = Array.from(trimmed.matchAll(/<(?:p|div|blockquote|li)[^>]*>(.*?)<\/(?:p|div|blockquote|li)>/gis));
  for (const m of pMatches) {
    const inner = m[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim();
    const clean = normalizePlainText(decodeAllEntities(inner));
    if (clean && clean !== heading) {
      firstParagraph = clean;
      break;
    }
  }

  // Falls keine HTML-Absätze gefunden wurden (z.B. Markdown oder Plain Text)
  if (!firstParagraph) {
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const cleanLine = decodeAllEntities(line.replace(/<[^>]*>/g, "")).trim();
      if (!cleanLine) continue;

      if (!heading && line.startsWith("#")) {
        heading = cleanLine.replace(/^#+\s*/, "");
        continue;
      }

      if (!firstParagraph) {
        firstParagraph = cleanLine;
        break;
      }
    }
  }

  return { heading, firstParagraph };
}
