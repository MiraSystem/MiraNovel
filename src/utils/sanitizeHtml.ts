/**
 * Sicherer HTML-Sanitizer für Compile-, Druck- und Editor-Vorschauen.
 *
 * Schützt zuverlässig vor XSS-Vektoren, einschließlich:
 * - <script>, <iframe>, <object>, <embed>, <svg>, <form>, <link>, <meta>
 * - Inline-Event-Handlern (onclick, onerror, onload, onmouseover usw.)
 * - Gefährlichen URIs (javascript:, vbscript:, data:text/html)
 * - CSS-basierten Angriffen im style-Attribut (expression, url(javascript), behavior, @import)
 * - Nicht-erlaubten HTML-Tags über Whitelist-Erzwingung
 */

export const ALLOWED_TAGS = new Set([
  "A", "B", "BLOCKQUOTE", "BR", "CODE", "DIV", "EM", "H1", "H2", "H3", "H4", "H5", "H6",
  "HR", "I", "LI", "MARK", "OL", "P", "PRE", "S", "SPAN", "STRIKE", "STRONG", "SUB", "SUP",
  "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "U", "UL"
]);

export const ALLOWED_ATTRS = new Set([
  "class", "id", "style", "title", "dir", "lang", "colspan", "rowspan", "href"
]);

export const SAFE_STYLE_PROPERTIES = new Set([
  "color", "background-color", "font-family", "font-size", "font-weight", "font-style",
  "text-decoration", "text-align", "line-height", "margin", "margin-top", "margin-bottom",
  "margin-left", "margin-right", "padding", "padding-top", "padding-bottom", "padding-left",
  "padding-right", "border", "border-top", "border-bottom", "border-left", "border-right",
  "border-color", "border-style", "border-width", "width", "max-width", "min-width",
  "height", "max-height", "min-height", "display", "opacity", "letter-spacing",
  "text-indent", "box-sizing", "vertical-align"
]);

/**
 * Filtert CSS-Stile und lässt ausschließlich unbedenkliche Eigenschaften zu.
 * Verhindert url(), expression(), @import und browser-spezifische Script-Vektoren.
 */
export function sanitizeInlineStyle(styleText: string): string {
  if (!styleText || typeof styleText !== "string") return "";

  // Sofortige Zurückweisung bei bekannten gefährlichen Vektoren
  if (
    /expression\s*\(|url\s*\(|behavior\s*:|-moz-binding\s*:|@import|javascript:|vbscript:/i.test(
      styleText
    )
  ) {
    return "";
  }

  const declarations = styleText.split(";");
  const safeDeclarations: string[] = [];

  for (const decl of declarations) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;

    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();

    if (!SAFE_STYLE_PROPERTIES.has(prop)) continue;

    // Werte dürfen keine spitzen Klammern, Anführungszeichen oder Ausdrücke enthalten
    if (/[<>"'\\]/.test(val)) continue;
    if (/url\s*\(|expression\s*\(/i.test(val)) continue;

    safeDeclarations.push(`${prop}: ${val}`);
  }

  return safeDeclarations.join("; ");
}

/**
 * Prüft ob eine URL sicher für Link-Ziele (href) ist.
 */
export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
  return /^(https?|mailto):/i.test(trimmed);
}

/**
 * Bereinigt unvollständiges oder manipuliertes HTML.
 */
export function sanitizeHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";

  // 1. DOMParser-Verfahren (im Browser / JSDOM)
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(dirtyHtml, "text/html");

      const sanitizeNode = (node: Node) => {
        const toRemove: Node[] = [];

        for (let i = 0; i < node.childNodes.length; i++) {
          const child = node.childNodes[i];

          if (child.nodeType === Node.ELEMENT_NODE) {
            const el = child as HTMLElement;
            const tagName = el.tagName.toUpperCase();

            // Unerlaubte Tags (z.B. SCRIPT, IFRAME, SVG, OBJECT, FORM etc.) komplett entfernen
            if (!ALLOWED_TAGS.has(tagName)) {
              toRemove.push(child);
              continue;
            }

            // Alle Attribute bereinigen
            const attrNames = Array.from(el.attributes).map((a) => a.name);
            for (const name of attrNames) {
              const lowerName = name.toLowerCase();
              const val = el.getAttribute(name) || "";

              // Event-Handler (onclick, onerror, ...) entfernen
              if (lowerName.startsWith("on")) {
                el.removeAttribute(name);
                continue;
              }

              // Nur explizit erlaubte Attribute behalten
              if (!ALLOWED_ATTRS.has(lowerName)) {
                el.removeAttribute(name);
                continue;
              }

              // Link-Ziele (href) strikt prüfen
              if (lowerName === "href") {
                if (!isSafeUrl(val)) {
                  el.removeAttribute(name);
                  continue;
                }
              }

              // Style-Attribute sicher einschränken
              if (lowerName === "style") {
                const cleanedStyle = sanitizeInlineStyle(val);
                if (cleanedStyle) {
                  el.setAttribute(name, cleanedStyle);
                } else {
                  el.removeAttribute(name);
                }
              }
            }

            // Rekursiv Kinder prüfen
            sanitizeNode(child);
          } else if (child.nodeType === Node.COMMENT_NODE) {
            toRemove.push(child);
          }
        }

        for (const rem of toRemove) {
          node.removeChild(rem);
        }
      };

      sanitizeNode(doc.body);
      return doc.body.innerHTML;
    } catch {
      // Fallback bei DOM-Fehlern
    }
  }

  // 2. Robuster Regex-Fallback für Umgebungen ohne DOMParser
  return sanitizeHtmlWithRegex(dirtyHtml);
}

/**
 * Fallback-Sanitizer auf Basis regulärer Ausdrücke mit strikter Tag-Whitelist.
 */
export function sanitizeHtmlWithRegex(html: string): string {
  if (!html) return "";

  // 1. Entferne gefährliche Container samt Inhalt
  let sanitized = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, "")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
    .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, "");

  // 2. Entferne Event-Handler und Pseudoprotokolle
  sanitized = sanitized
    .replace(/\s*on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:[^"'\s>]*/gi, "")
    .replace(/vbscript:[^"'\s>]*/gi, "");

  // 3. Setze die Tag-Whitelist durch: Entferne alle Tags, die nicht in ALLOWED_TAGS liegen
  const tagPattern = /<\/?([a-z0-9]+)([^>]*)>/gi;
  sanitized = sanitized.replace(tagPattern, (match, rawTagName, rawAttrs) => {
    const tagName = (rawTagName as string).toUpperCase();
    if (!ALLOWED_TAGS.has(tagName)) {
      return "";
    }

    const isClosing = match.startsWith("</");
    if (isClosing) {
      return `</${rawTagName.toLowerCase()}>`;
    }

    // Attribute filtern
    let safeAttrs = "";
    const attrRegex = /([a-z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
    let attrMatch: RegExpExecArray | null;

    while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
      const attrName = attrMatch[1].toLowerCase();
      const attrVal = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";

      if (!ALLOWED_ATTRS.has(attrName)) continue;

      if (attrName === "href") {
        if (isSafeUrl(attrVal)) {
          safeAttrs += ` href="${attrVal}"`;
        }
      } else if (attrName === "style") {
        const cleanStyle = sanitizeInlineStyle(attrVal);
        if (cleanStyle) {
          safeAttrs += ` style="${cleanStyle}"`;
        }
      } else {
        safeAttrs += ` ${attrName}="${attrVal}"`;
      }
    }

    return `<${rawTagName.toLowerCase()}${safeAttrs}>`;
  });

  return sanitized;
}
