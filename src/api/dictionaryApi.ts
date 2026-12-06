import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../utils/isTauri";
import type { DictionaryInfo, DictionaryLookupResult, DictionaryEntry } from "../types/dictionary";

// Fallback-Lexikon für Browser- und Testumgebungen (!isTauri)
const MOCK_DILEK_ENTRIES: Record<string, DictionaryEntry[]> = {
  dilek: [
    {
      word: "dilek",
      phonetic: "di'lek",
      etymology: "Türkçe (dil- kökünden)",
      meanings: [
        {
          definition: "Bir kimsenin gerçekleşmesini istediği şey, arzu, temenni, istek.",
          partOfSpeech: "isim",
          examples: ["Yazarın tek dileği, romanının okurların yüreğine dokunmasıydı."],
        },
        {
          definition: "Hukukta veya resmî dairelerde bir talep bildiren yazı, rica.",
          partOfSpeech: "isim",
          examples: ["Dilekçesini yetkili makama teslim etti."],
          fieldOfUsage: "Hukuk / Bürokrasi",
        },
      ],
      idioms: ["dilek tutmak", "dilekte bulunmak", "dileği yerine gelmek"],
      synonyms: ["arzu", "istek", "temenni"],
    },
  ],
  kitap: [
    {
      word: "kitap",
      phonetic: "ki'tap",
      etymology: "Arapça kitāb (yazılmış şey)",
      meanings: [
        {
          definition: "Ciltli veya ciltsiz olarak bir araya getirilmiş basılı veya yazılı yapraklar bütünü.",
          partOfSpeech: "isim",
          examples: ["Kitap okumak insanı bilmediği dünyalara taşır."],
        },
      ],
      idioms: ["kitap gibi", "kitabına uydurmak", "kitap kurdu"],
      synonyms: ["eser", "yapıt"],
    },
  ],
  yazar: [
    {
      word: "yazar",
      phonetic: "ya'zar",
      etymology: "Türkçe yaz- fiilinden",
      meanings: [
        {
          definition: "Bilimsel, edebî veya sanatsal konularda kitap, roman vb. yazan kimse, edip.",
          partOfSpeech: "isim",
          examples: ["Genç yazar yeni romanı üzerinde gece gündüz çalışıyordu."],
          fieldOfUsage: "Edebiyat",
        },
      ],
      idioms: ["yazar çizer takımı"],
      synonyms: ["edip", "müellif"],
    },
  ],
};

const MOCK_GERMAN_ENTRIES: Record<string, DictionaryEntry[]> = {
  buch: [
    {
      word: "Buch",
      phonetic: "[buːx]",
      etymology: "Althochdeutsch buoh (ursprünglich Buchenholz-Täfelchen)",
      meanings: [
        {
          definition: "Größeres Druckwerk oder Manuskript aus beschriebenen, bedruckten oder leeren Blättern.",
          partOfSpeech: "Substantiv, Neutrum",
          examples: ["Sie schlug das Buch auf und vertiefte sich in die Geschichte."],
          fieldOfUsage: "Literatur",
        },
      ],
      idioms: ["ein Buch mit sieben Siegeln", "wie ein Buch sprechen", "zu Buche schlagen"],
      synonyms: ["Band", "Werk", "Schrift"],
    },
  ],
  schreiben: [
    {
      word: "schreiben",
      phonetic: "[ˈʃʁaɪ̯bn̩]",
      etymology: "Althochdeutsch scrīban, aus lateinisch scribere",
      meanings: [
        {
          definition: "Gedanken, Worte oder Sprache in Schriftzeichen auf einem Trägermedium festhalten.",
          partOfSpeech: "Verb",
          examples: ["Er schreibt jeden Tag konzentriert an seinem Manuskript."],
        },
      ],
      idioms: ["sich etwas hinter die Ohren schreiben", "großschreiben"],
      synonyms: ["verfassen", "tippen", "niederschreiben"],
    },
  ],
  roman: [
    {
      word: "Roman",
      phonetic: "[ʁoˈmaːn]",
      etymology: "Aus dem Französischen roman",
      meanings: [
        {
          definition: "Literarische Großform der erzählenden Prosa.",
          partOfSpeech: "Substantiv, Maskulinum",
          examples: ["Sie arbeitet intensiv an ihrem Debütroman."],
          fieldOfUsage: "Literatur",
        },
      ],
      idioms: ["einen Roman aus etwas machen"],
      synonyms: ["Erzählung", "Buch", "Werk"],
    },
  ],
};

function normalizeLang(lang: string): string {
  const lower = lang.trim().toLowerCase();
  if (lower.startsWith("tr")) return "tr-TR";
  if (lower.startsWith("de")) return "de-DE";
  if (lower.startsWith("en")) return "en-US";
  if (lower.startsWith("fr")) return "fr-FR";
  if (lower.startsWith("es")) return "es-ES";
  if (lower.startsWith("it")) return "it-IT";
  if (lower.startsWith("nl")) return "nl-NL";
  if (lower.startsWith("pl")) return "pl-PL";
  if (lower.startsWith("pt")) return "pt-BR";
  return lang;
}

export const dictionaryApi = {
  async getInfo(lang: string): Promise<DictionaryInfo> {
    if (isTauri()) {
      try {
        return await invoke<DictionaryInfo>("dictionary_get_info", { lang });
      } catch (err) {
        console.warn("[dictionaryApi] invoke dictionary_get_info failed, using fallback:", err);
      }
    }

    const norm = normalizeLang(lang);
    if (norm === "tr-TR") {
      return {
        language: "tr-TR",
        languageLabel: "Türkçe (tr-TR)",
        dictionaryName: "Dilek Türkçe Sözlük",
        installed: true,
        description: "Lokales Dilek-Wörterbuch mit Bedeutungen, Wortarten, Beispielsätzen, Herkunft und Redewendungen.",
      };
    }
    if (norm === "de-DE") {
      return {
        language: "de-DE",
        languageLabel: "Deutsch (de-DE)",
        dictionaryName: "Deutsches Wörterbuch (Duden & OpenThesaurus)",
        installed: true,
        description: "Integriertes deutsches Wörterbuch mit Bedeutungen, Beispielen, Wortarten und Herkunft.",
      };
    }
    if (norm === "en-US" || norm === "en-GB") {
      return {
        language: norm,
        languageLabel: norm === "en-GB" ? "English (en-GB)" : "English (en-US)",
        dictionaryName: "English Lexicon & Thesaurus",
        installed: true,
        description: "Built-in English dictionary with definitions, parts of speech, and idioms.",
      };
    }

    return {
      language: norm,
      languageLabel: norm,
      dictionaryName: `Wörterbuch (${norm})`,
      installed: false,
      description: `Für die Projektsprache '${norm}' ist derzeit kein Wörterbuch installiert.`,
    };
  },

  async lookup(lang: string, query: string): Promise<DictionaryLookupResult> {
    if (isTauri()) {
      try {
        return await invoke<DictionaryLookupResult>("dictionary_lookup", { lang, query });
      } catch (err) {
        console.warn("[dictionaryApi] invoke dictionary_lookup failed, using fallback:", err);
      }
    }

    const info = await this.getInfo(lang);
    const trimmed = query.trim();

    if (!info.installed) {
      return {
        found: false,
        query: trimmed,
        language: info.language,
        dictionaryName: info.dictionaryName,
        entries: [],
        message: `Für die Projektsprache '${info.languageLabel}' ist derzeit kein Wörterbuch installiert.`,
      };
    }

    if (!trimmed) {
      return {
        found: false,
        query: "",
        language: info.language,
        dictionaryName: info.dictionaryName,
        entries: [],
        message: "Bitte gib ein Wort zum Nachschlagen ein.",
      };
    }

    const key = trimmed.toLowerCase();
    let entries: DictionaryEntry[] | undefined;

    if (info.language === "tr-TR") {
      entries = MOCK_DILEK_ENTRIES[key];
      // einfache Plural-Stemming-Simulation für Tests
      if (!entries && (key.endsWith("lar") || key.endsWith("ler"))) {
        const root = key.slice(0, -3);
        entries = MOCK_DILEK_ENTRIES[root];
      }
    } else if (info.language === "de-DE") {
      entries = MOCK_GERMAN_ENTRIES[key];
      if (!entries && (key.endsWith("en") || key.endsWith("er"))) {
        const root = key.slice(0, -2);
        entries = MOCK_GERMAN_ENTRIES[root];
      }
    }

    if (entries && entries.length > 0) {
      return {
        found: true,
        query: trimmed,
        language: info.language,
        dictionaryName: info.dictionaryName,
        entries,
      };
    }

    return {
      found: false,
      query: trimmed,
      language: info.language,
      dictionaryName: info.dictionaryName,
      entries: [],
      message: `Kein Eintrag für „${trimmed}“ im ${info.dictionaryName} gefunden.`,
    };
  },
};
