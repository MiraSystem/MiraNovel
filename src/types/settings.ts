/**
 * Globale Anwendungseinstellungen für MiraNovel.
 *
 * Verwaltet UI-Sprache, Typografie, Stilanalyse, Rechtschreibprüfung
 * und modulare KI-Anbieterkonfigurationen.
 */

export type SettingsTabId =
  | "general"
  | "appearance"
  | "ai"
  | "style"
  | "spell"
  | "dict"
  | "lektorat"
  | "backup";

export type AiProvider = "openai" | "anthropic" | "gemini" | "ollama" | "custom";

/**
 * Konfiguration für einen einzelnen KI-Dienstanbieter.
 */
export interface AiProviderConfig {
  model: string;
  endpoint: string;
  hasApiKey?: boolean; // Kennzeichnet, ob ein gültiger Schlüssel im sicheren Speicher hinterlegt ist
  temperature?: number;
  maxTokens?: number;
}

/**
 * Schnittstelle für sichere Schlüsselverwaltung (OS Keychain / verschlüsselter Speicher).
 */
export interface SecureApiKeyStore {
  getKey: (provider: AiProvider) => Promise<string | null>;
  setKey: (provider: AiProvider, apiKey: string) => Promise<void>;
  deleteKey: (provider: AiProvider) => Promise<void>;
}

export interface AiSettings {
  provider: AiProvider;
  model: string;
  endpoint: string;
  /**
   * @deprecated Aus Sicherheitsgründen sollten API-Schlüssel im sicheren Speicher
   * oder über SecureApiKeyStore abgelegt werden, nicht unverschlüsselt im Projekt-/Einstellungs-JSON.
   */
  apiKey: string;
  providers?: Partial<Record<AiProvider, AiProviderConfig>>;
}

export type UiLanguageCode =
  | "de"
  | "en"
  | "tr"
  | "fr"
  | "es"
  | "it"
  | "pt-BR"
  | "nl"
  | "pl";

export interface AppSettings {
  uiLanguage: UiLanguageCode | string;
  projectLanguage: string;
  smartQuotes: string;
  fontScaleWithScreen: boolean;
  showMarginNotes: boolean;
  showMarginChapterOverview: boolean;
  typewriterMode: boolean;
  focusDimming: boolean;
  highlightRepetitions: boolean;
  highlightFillerWords: boolean;
  entityHoverEnabled?: boolean;
  repetitionDistance?: number;
  customFillerWords?: string[];
  spellcheckEnabled: boolean;
  spellcheckAuto: boolean;
  spellcheckRules?: {
    ignoreAllCaps?: boolean;
    ignoreWithNumbers?: boolean;
    ignoreUrls?: boolean;
  };
  manuscriptLanguage: string;
  authorDictionary: string[];
  authorDictionariesByLanguage?: Record<string, string[]>;
  ignoredWords: string[];
  ai: AiSettings;
}
