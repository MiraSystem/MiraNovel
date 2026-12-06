import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import de from "./locales/de.json";
import en from "./locales/en.json";
import tr from "./locales/tr.json";
import fr from "./locales/fr.json";
import es from "./locales/es.json";
import it from "./locales/it.json";
import ptBR from "./locales/pt-BR.json";
import nl from "./locales/nl.json";
import pl from "./locales/pl.json";

export const SUPPORTED_UI_LANGUAGES = [
  "de",
  "en",
  "tr",
  "fr",
  "es",
  "it",
  "pt-BR",
  "nl",
  "pl",
] as const;

export type SupportedUiLanguage = (typeof SUPPORTED_UI_LANGUAGES)[number];

export const STORAGE_LANG_KEY = "mira_novel_lang";

/**
 * Validiert einen Sprachcode gegen die Liste der unterstützten UI-Sprachen.
 */
export function isValidLanguage(code: unknown): code is SupportedUiLanguage {
  return (
    typeof code === "string" &&
    (SUPPORTED_UI_LANGUAGES as readonly string[]).includes(code)
  );
}

/**
 * Liefert einen garantierten, gültigen Sprachcode (Standard: "de").
 */
export function getValidatedLanguage(code: unknown): SupportedUiLanguage {
  if (isValidLanguage(code)) return code;
  if (typeof code === "string") {
    const base = code.split("-")[0];
    if (isValidLanguage(base)) return base;
  }
  return "de";
}

/**
 * Liest die zentral gespeicherte Sprachpräferenz sicher aus dem LocalStorage.
 */
export function getStoredLanguage(): SupportedUiLanguage {
  if (typeof localStorage === "undefined") return "de";
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return getValidatedLanguage(saved);
  } catch {
    return "de";
  }
}

/**
 * Speichert die Sprachpräferenz zentral und synchronisiert i18next.
 */
export function setStoredLanguage(code: string): SupportedUiLanguage {
  const valid = getValidatedLanguage(code);
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, valid);
    } catch {
      // Ignorieren bei blockiertem Speicher
    }
  }
  void i18n.changeLanguage(valid);
  return valid;
}

const initialLang = getStoredLanguage();

i18n
  .use(initReactI18next)
  .init({
    resources: {
      de: { translation: de },
      en: { translation: en },
      tr: { translation: tr },
      fr: { translation: fr },
      es: { translation: es },
      it: { translation: it },
      "pt-BR": { translation: ptBR },
      nl: { translation: nl },
      pl: { translation: pl },
    },
    lng: initialLang,
    fallbackLng: "de",
    returnEmptyString: false,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
