import { PrintSettings } from "../types/print";

export function escapeHtml(text: string): string {
  if (!text) return "";
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Ersetzt {{key}}. Mit Ersetzungsfunktion, damit "$" in Titeln nicht als Sonderzeichen wirkt. */
export function interpolatePlaceholders(template: string, vars: Record<string, string | number>): string {
  return (template ?? "").replace(/\{\{(\w+)\}\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export function getSceneBreakHtml(style: PrintSettings["sceneBreak"], index: number): string {
  switch (style) {
    case "asterisks":
      return '<div class="text-center my-6 text-slate-500">* * *</div>';
    case "ornament":
      return '<div class="text-center my-6 text-slate-500">✦ ✦ ✦</div>';
    case "numbered":
      return `<div class="text-center my-6 font-semibold text-slate-600">~ ${index + 1} ~</div>`;
    default:
      return '<div class="h-6"></div>';
  }
}

export interface PrintParagraph {
  /** Inline-HTML (fett, kursiv …) ohne umschließendes <p>. */
  html: string;
  /** Reiner Text, für Umbruch-Schätzung und Teilung langer Absätze. */
  text: string;
}

const BLOCK_TAGS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "PRE"]);
const HAS_BLOCK_TAGS = /<\/?(p|div|h[1-6]|li|blockquote|pre)[\s>/]/i;

function plainTextParagraphs(text: string): PrintParagraph[] {
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ html: escapeHtml(p).replace(/\n/g, "<br/>"), text: p }));
}

/**
 * Zerlegt Szenen-HTML in Absätze und behält Fett/Kursiv.
 * Vorher wurde das HTML als Text maskiert, deshalb standen "<p>" und "<strong>" sichtbar im Druck.
 */
export function htmlToPrintParagraphs(input: string): PrintParagraph[] {
  if (!input || !input.trim()) return [];
  if (!HAS_BLOCK_TAGS.test(input)) return plainTextParagraphs(input);
  if (typeof DOMParser === "undefined") {
    const stripped = input.replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "");
    return plainTextParagraphs(stripped);
  }

  const body = new DOMParser().parseFromString(input, "text/html").body;
  const result: PrintParagraph[] = [];
  let loose = "";
  const flushLoose = () => {
    if (loose.trim()) result.push(...plainTextParagraphs(loose));
    loose = "";
  };

  const visit = (parent: Element) => {
    parent.childNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has((node as Element).tagName)) {
        flushLoose();
        const el = node as Element;
        const hasInnerBlocks = Array.from(el.children).some((c) => BLOCK_TAGS.has(c.tagName));
        if (hasInnerBlocks) return visit(el);
        const text = (el.textContent ?? "").replace(/\u00a0/g, " ").trim();
        if (!text) return;
        const inner = el.innerHTML.trim();
        result.push({ html: /^H[1-6]$/.test(el.tagName) ? `<strong>${inner}</strong>` : inner, text });
      } else {
        loose += node.textContent ?? "";
      }
    });
  };
  visit(body);
  flushLoose();
  return result;
}
