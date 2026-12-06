/**
 * Umwandlung zwischen dem im Projekt gespeicherten Plain-Text (Datei docs/<id>.md)
 * und dem HTML-Inhalt des TipTap-Editors.
 *
 * Wichtig: Der Editor erwartet HTML. Wird reiner Text direkt als HTML gesetzt,
 * wandelt der HTML-Parser alle Zeilenumbrüche in Leerzeichen um - die Absatz-
 * struktur geht dabei verloren und wird beim Speichern überschrieben.
 *
 * Richtung der Umwandlung (wichtig für Vergleiche im Editor):
 *   plainTextToHtml  : Text  -> HTML
 *   htmlToPlainText  : HTML  -> Text
 * Beide Funktionen sind invers zueinander (abgesehen von Leerzeichen am Rand).
 */

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const decodeEntities = (text: string): string =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&hellip;/g, "…")
    .replace(/&bull;/g, "•")
    // Numerische HTML-Entities dezimal (z.B. &#8212;)
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    // Numerische HTML-Entities hexadezimal (z.B. &#x2014;)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, "&");

/**
 * Normalisiert Plain-Text: Windows-Zeilenenden, mehr als zwei Leerzeilen werden
 * zusammengefasst, Rand-Leerzeichen entfernt. Identische Normalisierung wird
 * fuer HTML-Eingaben verwendet, damit beide Seiten vergleichbar sind.
 */
export const normalizePlainText = (text: string): string =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+(?=\n)/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/**
 * Normalisiert Inhalte für den TipTap-Editor.
 * Erkennt vorhandenes HTML (z. B. <p>, <h1>, <blockquote>, <ul>, etc.) und übernimmt es direkt,
 * während reiner Plain-Text sauber in strukturierte Absätze überführt wird.
 */
export const normalizeContentToHtml = (content: string): string => {
  if (!content) return "";
  const trimmed = content.trim();
  if (
    trimmed.startsWith("<") &&
    (trimmed.includes("</p>") ||
      trimmed.includes("</h1>") ||
      trimmed.includes("</h2>") ||
      trimmed.includes("</h3>") ||
      trimmed.includes("</blockquote>") ||
      trimmed.includes("</ul>") ||
      trimmed.includes("</ol>") ||
      trimmed.includes("</div>") ||
      trimmed.endsWith("/>"))
  ) {
    return content;
  }
  return plainTextToHtml(content);
};

/**
 * Wandelt Plain-Text in HTML um:
 * - Leerzeilen trennen Absaetze (werden zu <p>)
 * - einzelne Zeilenumbrueche innerhalb eines Absatzes werden zu <br>
 * - HTML-Sonderzeichen werden escaped, damit der Text nicht als Markup interpretiert wird
 */
export const plainTextToHtml = (text: string): string => {
  if (!text) return "";
  const normalized = text.replace(/\r\n?/g, "\n");
  return normalized
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.split("\n").map(escapeHtml).join("<br>")}</p>`)
    .join("");
};

/**
 * Wandelt HTML in Plain-Text um - die Gegenrichtung zu plainTextToHtml:
 * - <br> wird zu einem Zeilenumbruch
 * - schliessende Block-Tags trennen Absaetze mit einer Leerzeile
 * - Dekorationen der Editor-Erweiterungen (span, mark, ...) werden entfernt,
 *   der Text bleibt erhalten
 * - HTML-Entities (benannt und numerisch) werden dekodiert
 */
export const htmlToPlainText = (html: string): string => {
  if (!html) return "";

  // Wenn ein DOM-Kontext verfügbar ist, nutzen wir strukturelle Konvertierung
  if (typeof document !== "undefined") {
    try {
      const div = document.createElement("div");
      div.innerHTML = html;

      // Listen-Punkte mit Aufzählungszeichen versehen
      const listItems = div.querySelectorAll("li");
      listItems.forEach((li) => {
        const text = li.textContent || "";
        li.textContent = `• ${text}`;
      });

      // Zeilenumbrüche für alle Block-Elemente anfügen (Leerzeichen/Umbruch davor und danach für saubere Worttrennung)
      const blockElements = div.querySelectorAll(
        "p, div, h1, h2, h3, h4, h5, h6, li, ul, ol, blockquote, pre, section, article"
      );
      blockElements.forEach((block) => {
        block.prepend(document.createTextNode("\n"));
        block.appendChild(document.createTextNode("\n\n"));
      });

      // <br> durch einfachen Zeilenumbruch ersetzen
      const brs = div.querySelectorAll("br");
      brs.forEach((br) => {
        br.replaceWith(document.createTextNode("\n"));
      });

      const text = div.textContent || div.innerText || "";
      return normalizePlainText(decodeEntities(text));
    } catch {
      // Regex-Fallback bei DOM-Fehler
    }
  }

  // Regex-Fallback für Umgebungen ohne volles DOM
  let text = html.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<(p|div|h[1-6]|li|ul|ol|blockquote|pre|section|article)[^>]*>/gi, "\n");
  text = text.replace(/<\/(p|div|h[1-6]|li|ul|ol|blockquote|pre|section|article)>/gi, "\n\n");
  text = text.replace(/<[^>]*>/g, "");
  text = decodeEntities(text);
  return normalizePlainText(text);
};
