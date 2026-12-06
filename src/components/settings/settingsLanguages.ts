export const AVAILABLE_UI_LANGUAGES = [
  { code: "de", label: "Deutsch 🇩🇪", native: "Deutsch" },
  { code: "en", label: "English 🇬🇧", native: "English" },
  { code: "tr", label: "Türkçe 🇹🇷", native: "Türkçe" },
  { code: "fr", label: "Français 🇫🇷", native: "Français" },
  { code: "es", label: "Español 🇪🇸", native: "Español" },
  { code: "it", label: "Italiano 🇮🇹", native: "Italiano" },
  { code: "pt-BR", label: "Português 🇧🇷", native: "Português (Brasil)" },
  { code: "nl", label: "Nederlands 🇳🇱", native: "Nederlands" },
  { code: "pl", label: "Polski 🇵🇱", native: "Polski" },
] as const;

/**
 * quoteId verweist IMMER auf eine ID aus SMART_QUOTES.
 * Sprachen ohne eigenes Preset nutzen das nächstliegende vorhandene.
 */
export const MANUSCRIPT_LANGUAGES = [
  { code: "de-DE", baseCode: "de", label: "Deutsch (Deutschland)", flag: "🇩🇪", quoteId: "german" },
  { code: "de-AT", baseCode: "de", label: "Deutsch (Österreich)", flag: "🇦🇹", quoteId: "german" },
  { code: "de-CH", baseCode: "de", label: "Deutsch (Schweiz)", flag: "🇨🇭", quoteId: "swiss" },
  { code: "en-US", baseCode: "en", label: "English (United States)", flag: "🇺🇸", quoteId: "english" },
  { code: "en-GB", baseCode: "en", label: "English (United Kingdom)", flag: "🇬🇧", quoteId: "english" },
  { code: "tr-TR", baseCode: "tr", label: "Türkçe (Türkiye)", flag: "🇹🇷", quoteId: "none" },
  { code: "fr-FR", baseCode: "fr", label: "Français (France)", flag: "🇫🇷", quoteId: "french" },
  { code: "es-ES", baseCode: "es", label: "Español (España)", flag: "🇪🇸", quoteId: "spanish" },
  { code: "it-IT", baseCode: "it", label: "Italiano (Italia)", flag: "🇮🇹", quoteId: "spanish" },
  { code: "pt-BR", baseCode: "pt-BR", label: "Português (Brasil)", flag: "🇧🇷", quoteId: "english" },
  { code: "nl-NL", baseCode: "nl", label: "Nederlands", flag: "🇳🇱", quoteId: "english" },
  { code: "pl-PL", baseCode: "pl", label: "Polski", flag: "🇵🇱", quoteId: "german" },
] as const;

export const SMART_QUOTES = [
  { id: "german", label: "„Deutsch“", sample: "„Guten Morgen!“, rief er." },
  { id: "swiss", label: "«Schweiz»", sample: "«Guten Morgen!», rief er." },
  { id: "english", label: "“English”", sample: "“Good morning!”, he said." },
  { id: "french", label: "« Français »", sample: "« Bonjour ! », dit-il." },
  { id: "spanish", label: "«Español»", sample: "«Buenos días», dijo él." },
  { id: "none", label: "Standard (\" \")", sample: '"Gerade Anführungszeichen"' },
] as const;

export const DEFAULT_MANUSCRIPT_LANGUAGE = "de-DE";

/** Findet die Manuskriptsprache, auch für alte Einstellungen mit reinem Basiscode ("de"). */
export function findManuscriptLanguage(code: string | undefined) {
  if (!code) return undefined;
  return (
    MANUSCRIPT_LANGUAGES.find((m) => m.code === code) ??
    MANUSCRIPT_LANGUAGES.find((m) => m.baseCode === code)
  );
}
