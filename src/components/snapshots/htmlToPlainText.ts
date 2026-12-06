const BLOCK_END = /<\/(p|div|h[1-6]|li|blockquote|pre)>|<br\s*\/?>/gi;

/**
 * Editor-HTML in lesbaren Text umwandeln, damit der Vergleich keine "<p>"- oder
 * "<strong>"-Tags als Wörter zählt. Absätze werden zu Zeilenumbrüchen.
 */
export function htmlToPlainText(input: string): string {
  if (!input || !input.includes("<")) return input ?? "";
  const withBreaks = input.replace(BLOCK_END, (match) => `${match}\n`);
  let text: string;
  if (typeof DOMParser !== "undefined") {
    text = new DOMParser().parseFromString(withBreaks, "text/html").body.textContent ?? "";
  } else {
    text = withBreaks.replace(/<[^>]*>/g, "");
  }
  return text.replace(/\u00a0/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
