import { AppSettings, AiSettings, AiProvider } from "../types/settings";

const DEFAULT_AI: AiSettings = {
  provider: "ollama",
  model: "llama3",
  endpoint: "http://localhost:11434",
  apiKey: "",
};

export const DEFAULT_SETTINGS: AppSettings = {
  uiLanguage: "de",
  projectLanguage: "de",
  smartQuotes: "german",
  fontScaleWithScreen: true,
  showMarginNotes: true,
  showMarginChapterOverview: true,
  typewriterMode: false,
  focusDimming: false,
  highlightRepetitions: true,
  highlightFillerWords: true,
  entityHoverEnabled: true,
  repetitionDistance: 35,
  customFillerWords: [],
  spellcheckEnabled: false,
  spellcheckAuto: true,
  manuscriptLanguage: "de",
  authorDictionary: [],
  ignoredWords: [],
  ai: DEFAULT_AI,
};

function safeGet(key: string, fallback: string): string {
  try {
    const val = localStorage.getItem(key);
    return val !== null && val !== "" ? val : fallback;
  } catch {
    return fallback;
  }
}

function safeGetBool(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val === "true" : fallback;
  } catch {
    return fallback;
  }
}

function safeGetJson<T>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    if (!val) return fallback;
    const parsed = JSON.parse(val);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function sanitizeNumber(val: unknown, fallback: number, min = 5, max = 500): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }
  return fallback;
}

function sanitizeStringArray(val: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(val)) {
    return val.filter((item): item is string => typeof item === "string");
  }
  return fallback;
}

function sanitizeAiSettings(raw: unknown): AiSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_AI };
  const obj = raw as Partial<AiSettings>;
  const validProviders: AiProvider[] = ["openai", "anthropic", "gemini", "ollama", "custom"];
  const provider = validProviders.includes(obj.provider as AiProvider)
    ? (obj.provider as AiProvider)
    : DEFAULT_AI.provider;

  return {
    provider,
    model: typeof obj.model === "string" ? obj.model : DEFAULT_AI.model,
    endpoint: typeof obj.endpoint === "string" ? obj.endpoint : DEFAULT_AI.endpoint,
    apiKey: typeof obj.apiKey === "string" ? obj.apiKey : "",
    providers: typeof obj.providers === "object" && obj.providers !== null ? obj.providers : {},
  };
}

export function loadStoredSettings(): AppSettings {
  const manuscriptLanguage = safeGet("mira_novel_manuscript_lang", DEFAULT_SETTINGS.manuscriptLanguage);
  // Getrennte Schlüsselspeicherung: projectLanguage greift auf mira_novel_project_lang zu
  // mit Fallback auf die gespeicherte Manuskriptsprache
  const projectLanguage = safeGet("mira_novel_project_lang", manuscriptLanguage);

  const rawRepDistance = safeGetJson<unknown>("mira_novel_rep_distance", 35);
  const repetitionDistance = sanitizeNumber(rawRepDistance, 35, 5, 200);

  const rawFillers = safeGetJson<unknown>("mira_novel_custom_fillers", []);
  const customFillerWords = sanitizeStringArray(rawFillers, []);

  const rawAuthorDict = safeGetJson<unknown>("mira_novel_author_dict", []);
  const authorDictionary = sanitizeStringArray(rawAuthorDict, []);

  const rawIgnored = safeGetJson<unknown>("mira_novel_ignored_words", []);
  const ignoredWords = sanitizeStringArray(rawIgnored, []);

  const rawAi = safeGetJson<unknown>("mira_novel_ai_settings", DEFAULT_AI);
  const ai = sanitizeAiSettings(rawAi);

  return {
    uiLanguage: safeGet("mira_novel_lang", DEFAULT_SETTINGS.uiLanguage),
    projectLanguage,
    smartQuotes: safeGet("mira_novel_smart_quotes", DEFAULT_SETTINGS.smartQuotes),
    fontScaleWithScreen: safeGetBool("mira_novel_font_scale", DEFAULT_SETTINGS.fontScaleWithScreen),
    showMarginNotes: safeGetBool("mira_novel_show_margin_notes", DEFAULT_SETTINGS.showMarginNotes),
    showMarginChapterOverview: safeGetBool(
      "mira_novel_show_margin_chapters",
      DEFAULT_SETTINGS.showMarginChapterOverview
    ),
    typewriterMode: safeGetBool("mira_novel_typewriter", DEFAULT_SETTINGS.typewriterMode),
    focusDimming: safeGetBool("mira_novel_focus_dim", DEFAULT_SETTINGS.focusDimming),
    highlightRepetitions: safeGetBool("mira_novel_highlight_rep", DEFAULT_SETTINGS.highlightRepetitions),
    highlightFillerWords: safeGetBool(
      "mira_novel_highlight_filler",
      DEFAULT_SETTINGS.highlightFillerWords
    ),
    entityHoverEnabled: safeGetBool(
      "mira_novel_entity_hover",
      DEFAULT_SETTINGS.entityHoverEnabled ?? true
    ),
    repetitionDistance,
    customFillerWords,
    spellcheckEnabled: safeGetBool(
      "mira_novel_spellcheck_enabled",
      DEFAULT_SETTINGS.spellcheckEnabled
    ),
    spellcheckAuto: safeGetBool("mira_novel_spellcheck_auto", DEFAULT_SETTINGS.spellcheckAuto),
    spellcheckRules: safeGetJson("mira_novel_spellcheck_rules", {
      ignoreAllCaps: true,
      ignoreWithNumbers: true,
      ignoreUrls: true,
    }),
    manuscriptLanguage,
    authorDictionary,
    authorDictionariesByLanguage: safeGetJson<Record<string, string[]>>(
      "mira_novel_author_dicts_by_lang",
      {}
    ),
    ignoredWords,
    ai,
  };
}

export function saveStoredSettings(settings: AppSettings): void {
  try {
    localStorage.setItem("mira_novel_lang", settings.uiLanguage);
    // Getrennte Speicherung von projectLanguage und manuscriptLanguage
    localStorage.setItem(
      "mira_novel_project_lang",
      settings.projectLanguage || settings.manuscriptLanguage || DEFAULT_SETTINGS.projectLanguage
    );
    localStorage.setItem("mira_novel_manuscript_lang", settings.manuscriptLanguage);
    localStorage.setItem("mira_novel_smart_quotes", settings.smartQuotes);
    localStorage.setItem("mira_novel_font_scale", String(settings.fontScaleWithScreen));
    localStorage.setItem("mira_novel_show_margin_notes", String(settings.showMarginNotes));
    localStorage.setItem(
      "mira_novel_show_margin_chapters",
      String(settings.showMarginChapterOverview)
    );
    localStorage.setItem("mira_novel_typewriter", String(settings.typewriterMode));
    localStorage.setItem("mira_novel_focus_dim", String(settings.focusDimming));
    localStorage.setItem("mira_novel_highlight_rep", String(settings.highlightRepetitions));
    localStorage.setItem("mira_novel_highlight_filler", String(settings.highlightFillerWords));
    localStorage.setItem(
      "mira_novel_entity_hover",
      String(settings.entityHoverEnabled ?? true)
    );

    if (settings.repetitionDistance !== undefined) {
      localStorage.setItem("mira_novel_rep_distance", String(settings.repetitionDistance));
    }
    if (settings.customFillerWords) {
      localStorage.setItem("mira_novel_custom_fillers", JSON.stringify(settings.customFillerWords));
    }
    localStorage.setItem("mira_novel_spellcheck_enabled", String(settings.spellcheckEnabled));
    localStorage.setItem("mira_novel_spellcheck_auto", String(settings.spellcheckAuto));
    if (settings.spellcheckRules) {
      localStorage.setItem("mira_novel_spellcheck_rules", JSON.stringify(settings.spellcheckRules));
    }
    localStorage.setItem("mira_novel_author_dict", JSON.stringify(settings.authorDictionary));
    if (settings.authorDictionariesByLanguage) {
      localStorage.setItem(
        "mira_novel_author_dicts_by_lang",
        JSON.stringify(settings.authorDictionariesByLanguage)
      );
    }
    localStorage.setItem("mira_novel_ignored_words", JSON.stringify(settings.ignoredWords));
    localStorage.setItem("mira_novel_ai_settings", JSON.stringify(settings.ai));
  } catch {
    // ignore
  }
}
