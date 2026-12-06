export interface DictionaryMeaning {
  definition: string;
  partOfSpeech?: string;
  examples?: string[];
  fieldOfUsage?: string;
}

export interface DictionaryEntry {
  word: string;
  phonetic?: string;
  etymology?: string;
  meanings: DictionaryMeaning[];
  idioms?: string[];
  synonyms?: string[];
}

export interface DictionaryLookupResult {
  found: boolean;
  query: string;
  language: string;
  dictionaryName: string;
  entries: DictionaryEntry[];
  message?: string;
}

export interface DictionaryInfo {
  language: string;
  languageLabel: string;
  dictionaryName: string;
  installed: boolean;
  description: string;
}
