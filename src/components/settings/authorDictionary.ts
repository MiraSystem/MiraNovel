import { AppSettings } from "../../types/settings";
import { DEFAULT_MANUSCRIPT_LANGUAGE } from "./settingsLanguages";

export const activeManuscriptLanguage = (settings: AppSettings): string =>
  settings.manuscriptLanguage || DEFAULT_MANUSCRIPT_LANGUAGE;

/**
 * Wörter des Autorenwörterbuchs für eine Sprache.
 * authorDictionary ist das alte Einzel-Wörterbuch und gilt nur als Fallback für die aktive Sprache.
 */
export function getAuthorWords(settings: AppSettings, lang: string): string[] {
  const byLang = settings.authorDictionariesByLanguage?.[lang];
  if (byLang) return byLang;
  return lang === activeManuscriptLanguage(settings) ? settings.authorDictionary ?? [] : [];
}

/** Patch zum Speichern; hält das alte Feld für die aktive Sprache synchron. */
export function buildAuthorWordsPatch(settings: AppSettings, lang: string, words: string[]): Partial<AppSettings> {
  const patch: Partial<AppSettings> = {
    authorDictionariesByLanguage: { ...(settings.authorDictionariesByLanguage ?? {}), [lang]: words },
  };
  if (lang === activeManuscriptLanguage(settings)) patch.authorDictionary = words;
  return patch;
}

/** Fügt neue Wörter hinzu, ohne Duplikate (Groß-/Kleinschreibung egal). Liefert nur die wirklich neuen. */
export function mergeNewWords(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map((w) => w.toLowerCase()));
  const added: string[] = [];
  for (const raw of incoming) {
    const word = raw.trim();
    if (!word || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    added.push(word);
  }
  return added;
}
