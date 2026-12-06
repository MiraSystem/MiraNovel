/** Liest Wörter aus .txt (Zeilen oder Kommas) oder .json (String-Array). Wirft bei ungültigem JSON. */
export function parseDictionaryFile(fileName: string, text: string): string[] {
  if (fileName.toLowerCase().endsWith(".json")) {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error("JSON is not an array");
    return parsed
      .filter((item): item is string | number => typeof item === "string" || typeof item === "number")
      .map((item) => String(item).trim())
      .filter((w) => w.length > 0);
  }
  return text
    .split(/[\r\n,]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0);
}
