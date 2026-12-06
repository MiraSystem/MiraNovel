import { htmlToPlainText } from "./plainText";

/**
 * Berechnet verlässliche Wort- und Zeichenstatistiken aus HTML- oder Plain-Text-Inhalt.
 * Verhindert, dass HTML-Tags als Zeichen oder Wörter mitgezählt werden.
 */
export interface TextMetrics {
  words: number;
  chars: number;
}

export function computeTextMetrics(content: string): TextMetrics {
  if (!content || !content.trim()) {
    return { words: 0, chars: 0 };
  }

  // Falls es HTML ist, in reinen Text konvertieren
  const plain = content.includes("<") && content.includes(">")
    ? htmlToPlainText(content)
    : content;

  const trimmed = plain.trim();
  if (!trimmed) {
    return { words: 0, chars: 0 };
  }

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const chars = trimmed.length;

  return { words, chars };
}
