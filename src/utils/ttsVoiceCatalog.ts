import { VoiceModelInfo, SupportedLanguage, DefaultVoicesConfig } from "../types/tts";

/**
 * Standard-Stimmenkatalog für MiraNovel (Piper / Sherpa-ONNX Modelle).
 * Jedes Modell verfügt über feste Sprach- und Geschlechtsattribute für automatische Fallbacks.
 */
export const AVAILABLE_VOICES: readonly VoiceModelInfo[] = [
  // --- Deutsch (de) ---
  {
    id: "de_DE-thorsten-high",
    name: "Thorsten (Klar & Natürlich)",
    language: "de",
    gender: "male",
    quality: "high",
    sampleText: "Willkommen bei MiraNovel. Ich wünsche dir viel Inspiration beim Schreiben.",
  },
  {
    id: "de_DE-kerstin-low",
    name: "Kerstin (Sanft)",
    language: "de",
    gender: "female",
    quality: "medium",
    sampleText: "Die Sonne ging langsam hinter den Bergen unter und tauchte die Welt in goldenes Licht.",
  },
  {
    id: "de_DE-eva-high",
    name: "Eva (Kräftig & Lebendig)",
    language: "de",
    gender: "female",
    quality: "high",
    sampleText: "Wir müssen sofort aufbrechen, bevor die Dämmerung einbricht!",
  },
  {
    id: "de_DE-karlsson-low",
    name: "Karlsson (Tief & Ruhig)",
    language: "de",
    gender: "male",
    quality: "medium",
    sampleText: "In den alten Archiven fand sich schließlich der entscheidende Hinweis.",
  },
  {
    id: "de_DE-narrator-neutral",
    name: "Erzähler Deutsch (Neutral)",
    language: "de",
    gender: "neutral",
    quality: "high",
    sampleText: "Kapitel eins. Der Wind pfiff durch die engen Gassen der alten Stadt.",
  },

  // --- Englisch (en) ---
  {
    id: "en_US-amy-medium",
    name: "Amy (Clear & Warm)",
    language: "en",
    gender: "female",
    quality: "medium",
    sampleText: "Welcome to MiraNovel. May your words flow effortlessly onto the page.",
  },
  {
    id: "en_US-ryan-medium",
    name: "Ryan (Dynamic)",
    language: "en",
    gender: "male",
    quality: "medium",
    sampleText: "There was no turning back now. The adventure had only just begun.",
  },
  {
    id: "en_GB-alan-medium",
    name: "Alan (British Accent)",
    language: "en",
    gender: "male",
    quality: "medium",
    sampleText: "It was a dark and tempestuous night in the heart of London.",
  },
  {
    id: "en_US-narrator-neutral",
    name: "Narrator English (Neutral)",
    language: "en",
    gender: "neutral",
    quality: "high",
    sampleText: "Chapter one. The journey began long before the first step was taken.",
  },

  // --- Türkisch (tr) ---
  {
    id: "tr_TR-ahmet-medium",
    name: "Ahmet (Tok & Güvenli)",
    language: "tr",
    gender: "male",
    quality: "medium",
    sampleText: "MiraNovel'e hoş geldiniz. Romanınızı yazarken keyifli dakikalar dilerim.",
  },
  {
    id: "tr_TR-fatma-medium",
    name: "Fatma (Duru & Akıcı)",
    language: "tr",
    gender: "female",
    quality: "medium",
    sampleText: "Güneş yavaşça batarken ufuk çizgisi kızıla boyandı.",
  },
  {
    id: "tr_TR-narrator-neutral",
    name: "Anlatıcı Türkçe (Doğal)",
    language: "tr",
    gender: "neutral",
    quality: "high",
    sampleText: "Birinci Bölüm. Rüzgar eski sokaklarda fısıldayarak esiyordu.",
  },
] as const;

export const DEFAULT_VOICES_BY_LANGUAGE: Record<SupportedLanguage, DefaultVoicesConfig> = {
  de: {
    defaultNarratorVoice: "de_DE-narrator-neutral",
    defaultMaleVoice: "de_DE-thorsten-high",
    defaultFemaleVoice: "de_DE-kerstin-low",
  },
  en: {
    defaultNarratorVoice: "en_US-narrator-neutral",
    defaultMaleVoice: "en_US-ryan-medium",
    defaultFemaleVoice: "en_US-amy-medium",
  },
  tr: {
    defaultNarratorVoice: "tr_TR-narrator-neutral",
    defaultMaleVoice: "tr_TR-ahmet-medium",
    defaultFemaleVoice: "tr_TR-fatma-medium",
  },
};

/**
 * Filtert verfügbare Stimmen nach Sprache und optional nach Geschlecht.
 */
export function getVoicesForLanguage(
  lang: string,
  genderFilter?: "female" | "male" | "diverse" | "unknown" | null
): VoiceModelInfo[] {
  const normLang = (lang === "en" || lang === "tr" ? lang : "de") as SupportedLanguage;
  const inLang = AVAILABLE_VOICES.filter((v) => v.language === normLang);

  if (!genderFilter || genderFilter === "unknown" || genderFilter === "diverse") {
    return inLang;
  }

  // Bevorzuge passendes Geschlecht + neutrale Stimmen
  const matched = inLang.filter((v) => v.gender === genderFilter || v.gender === "neutral");
  return matched.length > 0 ? matched : inLang;
}

/**
 * Findet die optimale Standardstimme für eine Figur basierend auf Sprache und Geschlecht.
 */
export function resolveVoiceForCharacter(
  characterVoiceId: string | null | undefined,
  gender: "female" | "male" | "diverse" | "unknown" | undefined,
  language: string = "de"
): string {
  const normLang = (language === "en" || language === "tr" ? language : "de") as SupportedLanguage;
  const defaults = DEFAULT_VOICES_BY_LANGUAGE[normLang];

  // 1. Manuell zugewiesene Stimme hat strikte Priorität
  if (characterVoiceId) {
    const exists = AVAILABLE_VOICES.some((v) => v.id === characterVoiceId);
    if (exists) return characterVoiceId;
  }

  // 2. Automatischer Fallback nach Geschlecht
  if (gender === "male") return defaults.defaultMaleVoice;
  if (gender === "female") return defaults.defaultFemaleVoice;

  // 3. Fallback für diverse / unbekannt -> Erzähler
  return defaults.defaultNarratorVoice;
}
