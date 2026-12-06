/**
 * Automatische Dialogerkennung und Sprecherzuordnung (DialogueAnalyzer)
 * für MiraNovel gemäß docs/sprach.md
 */

import { CharacterGender } from "../types/entityProfiles";

export interface KnownCharacter {
  id: string;
  name: string;
  aliases?: string[];
  gender?: CharacterGender;
  voiceId?: string | null;
  speed?: number;
}

export type AssignmentReason =
  | "manual"
  | "inquit_name"
  | "inquit_pronoun"
  | "turn_taking"
  | "narrator";

export interface DialogueChunk {
  id: string;
  text: string;
  speakerId: string | null; // null = Erzähler
  speakerName?: string;
  isDialogue: boolean;
  from?: number;
  to?: number;
  confidence: number;
  reason: AssignmentReason;
}

// Erkannte Anführungszeichenpaare für Dialoge
const QUOTE_PAIRS = [
  { open: "„", close: "“" }, // Deutsch Standard
  { open: "»", close: "«" }, // Deutsch / Französisch Guillemets
  { open: "«", close: "»" }, // Schweizer Guillemets
  { open: "“", close: "”" }, // Englisch Curly Quotes
  { open: '"', close: '"' }, // Standard Straight Quotes
] as const;

// Typische Inquit-Verben (Redebegleitsätze)
const INQUIT_VERBS_DE = [
  "sagte", "fragte", "erwiderte", "antwortete", "rief", "meinte", "flüsterte",
  "schrie", "murmelte", "entgegnete", "zischte", "knurrte", "harkte nach", "harkte",
  "hauchte", "seufzte", "knirschte", "stammelte", "brüllte", "stellte fest",
];

const INQUIT_VERBS_EN = [
  "said", "asked", "replied", "answered", "shouted", "whispered", "yelled",
  "muttered", "countered", "cried", "called", "snapped", "gasped", "sighed",
  "screamed", "demanded", "stammered",
];

const INQUIT_VERBS_TR = [
  "dedi", "sordu", "cevap verdi", "yanıtladı", "bağırdı", "fısıldadı",
  "haykırdı", "mırıldandı", "ekledi", "diye sordu", "diye bağırdı", "söyledi",
];

// Plurale Inquit-Verben im Deutschen (schließen Singular "sie" aus)
const PLURAL_INQUIT_VERBS_DE = [
  "sagten", "fragten", "erwiderten", "antworteten", "riefen", "meinten",
  "flüsterten", "schrien", "murmelten", "zischten", "knurrten", "hauchten",
  "seufzten", "knirschten", "stammelten", "brüllten", "stellten fest",
];

const ALL_INQUIT_VERBS = new Set([
  ...INQUIT_VERBS_DE,
  ...PLURAL_INQUIT_VERBS_DE,
  ...INQUIT_VERBS_EN,
  ...INQUIT_VERBS_TR,
]);

/**
 * Zerlegt einen Rohtext in Dialog- und Erzählersegmente
 * und weist den Dialogen automatisch den passenden Sprecher zu.
 */
export function analyzeDialogueSegments(
  text: string,
  characters: KnownCharacter[],
  language: "de" | "en" | "tr" = "de"
): DialogueChunk[] {
  if (!text || !text.trim()) return [];

  const chunks: DialogueChunk[] = [];
  const normalizedChars = prepareCharacters(characters);

  // Statusverfolgung für Sprecherwechsel und Pronomenauflösung
  let lastSpeakerId: string | null = null;
  let previousSpeakerId: string | null = null; // Für Turn-Taking (A <-> B)
  let lastMentionedMaleId: string | null = null;
  let lastMentionedFemaleId: string | null = null;

  // Suche nach Dialogabschnitten anhand bekannter Anführungszeichen
  let cursor = 0;
  let chunkIndex = 0;

  while (cursor < text.length) {
    const nextQuote = findNextOpeningQuote(text, cursor);

    if (!nextQuote) {
      // Restlicher Text ist reiner Erzähltext
      const remaining = text.slice(cursor);
      if (remaining.trim()) {
        updateMentions(remaining, normalizedChars, (id, g) => {
          if (g === "male") lastMentionedMaleId = id;
          if (g === "female") lastMentionedFemaleId = id;
        });
        chunks.push({
          id: `chunk_${++chunkIndex}`,
          text: remaining.trim(),
          speakerId: null,
          isDialogue: false,
          confidence: 1.0,
          reason: "narrator",
          from: cursor,
          to: text.length,
        });
      }
      break;
    }

    // Text vor dem Dialog ist Erzähltext
    if (nextQuote.start > cursor) {
      const narratorSnippet = text.slice(cursor, nextQuote.start);
      if (narratorSnippet.trim()) {
        updateMentions(narratorSnippet, normalizedChars, (id, g) => {
          if (g === "male") lastMentionedMaleId = id;
          if (g === "female") lastMentionedFemaleId = id;
        });
        chunks.push({
          id: `chunk_${++chunkIndex}`,
          text: narratorSnippet.trim(),
          speakerId: null,
          isDialogue: false,
          confidence: 1.0,
          reason: "narrator",
          from: cursor,
          to: nextQuote.start,
        });
      }
    }

    // Finde das passende schließende Anführungszeichen
    const closeIndex = text.indexOf(nextQuote.closeChar, nextQuote.start + 1);
    if (closeIndex === -1) {
      // Kein schließendes Zeichen gefunden: Behandle als Erzähltext
      const rest = text.slice(nextQuote.start);
      if (rest.trim()) {
        chunks.push({
          id: `chunk_${++chunkIndex}`,
          text: rest.trim(),
          speakerId: null,
          isDialogue: false,
          confidence: 0.8,
          reason: "narrator",
          from: nextQuote.start,
          to: text.length,
        });
      }
      break;
    }

    // Dialogtext extrahieren
    const dialogueContent = text.slice(nextQuote.start + 1, closeIndex).trim();
    const dialogueEnd = closeIndex + 1;

    // Redebegleitsatz (Inquit) direkt hinter dem Dialog analysieren (z. B. ", fragte Anna.")
    const trailingContext = text.slice(dialogueEnd, dialogueEnd + 100);
    const leadingContext = text.slice(Math.max(0, nextQuote.start - 80), nextQuote.start);

    const assignment = resolveSpeaker(
      trailingContext,
      leadingContext,
      normalizedChars,
      {
        lastSpeakerId,
        previousSpeakerId,
        lastMentionedMaleId,
        lastMentionedFemaleId,
        language,
      }
    );

    chunks.push({
      id: `chunk_${++chunkIndex}`,
      text: dialogueContent,
      speakerId: assignment.speakerId,
      speakerName: assignment.speakerName,
      isDialogue: true,
      confidence: assignment.confidence,
      reason: assignment.reason,
      from: nextQuote.start,
      to: dialogueEnd,
    });

    // Update Turn-Taking Verlauf
    if (assignment.speakerId) {
      if (lastSpeakerId && lastSpeakerId !== assignment.speakerId) {
        previousSpeakerId = lastSpeakerId;
      }
      lastSpeakerId = assignment.speakerId;
    }

    // Inquit-Erkennung & Schnitt:
    // Falls ein Redebegleitsatz direkt folgt, dessen Länge ermitteln und überspringen,
    // damit Inquits (z. B. "rief Anna.") nicht als Erzähler-Chunk vorgelesen werden.
    const inquitLen = detectTrailingInquitLength(trailingContext, language);
    let nextStart = dialogueEnd;

    if (inquitLen > 0) {
      nextStart = dialogueEnd + inquitLen;
    } else if (text[nextStart] === "," || text[nextStart] === "-") {
      nextStart++;
      if (text[nextStart] === " ") {
        nextStart++;
      }
    }

    // Führende Leerzeichen am Anfang des nächsten Erzähltexts überspringen
    while (nextStart < text.length && text[nextStart] === " ") {
      nextStart++;
    }

    cursor = nextStart;
  }

  return chunks;
}

interface SpeakerResolutionResult {
  speakerId: string | null;
  speakerName?: string;
  confidence: number;
  reason: AssignmentReason;
}

interface ContextState {
  lastSpeakerId: string | null;
  previousSpeakerId: string | null;
  lastMentionedMaleId: string | null;
  lastMentionedFemaleId: string | null;
  language: "de" | "en" | "tr";
}

/**
 * Ermittelt den Sprecher eines Dialogabschnitts anhand von Inquit-Formel, Pronomen oder Sprecherwechsel.
 */
function resolveSpeaker(
  trailingContext: string,
  leadingContext: string,
  characters: NormalizedCharacter[],
  state: ContextState
): SpeakerResolutionResult {
  // 1. Suche nach Namen / Aliasen im direkten Inquit-Kontext (z. B. ", fragte Anna" oder "Anna erwiderte:")
  const trailingInquit = extractInquitClause(trailingContext);
  const leadingInquit = extractLeadingInquitClause(leadingContext);

  const directTrailingMatch = findCharacterInClause(trailingInquit, characters);
  if (directTrailingMatch) {
    return {
      speakerId: directTrailingMatch.id,
      speakerName: directTrailingMatch.name,
      confidence: 0.95,
      reason: "inquit_name",
    };
  }

  const directLeadingMatch = findCharacterInClause(leadingInquit, characters);
  if (directLeadingMatch) {
    return {
      speakerId: directLeadingMatch.id,
      speakerName: directLeadingMatch.name,
      confidence: 0.9,
      reason: "inquit_name",
    };
  }

  // 2. Pronomen-Auflösung im Inquit-Satz (z. B. ", fragte er" / ", replied she")
  const pronounMatch = resolveInquitPronoun(trailingInquit, state, characters);
  if (pronounMatch) {
    return {
      speakerId: pronounMatch.id,
      speakerName: pronounMatch.name,
      confidence: 0.85,
      reason: "inquit_pronoun",
    };
  }

  // 3. Turn-Taking Kontext-Heuristik (schneller Schlagabtausch zwischen zwei Sprechern)
  if (state.lastSpeakerId && state.previousSpeakerId && state.lastSpeakerId !== state.previousSpeakerId) {
    const alternatingId = state.previousSpeakerId;
    const targetChar = characters.find((c) => c.id === alternatingId);
    if (targetChar) {
      return {
        speakerId: targetChar.id,
        speakerName: targetChar.name,
        confidence: 0.7,
        reason: "turn_taking",
      };
    }
  }

  // 4. Fallback auf den letzten aktiven Sprecher oder Erzähler
  if (state.lastSpeakerId) {
    const char = characters.find((c) => c.id === state.lastSpeakerId);
    if (char) {
      return {
        speakerId: char.id,
        speakerName: char.name,
        confidence: 0.5,
        reason: "turn_taking",
      };
    }
  }

  // Keine verlässliche Zuordnung -> Erzählerstimme
  return {
    speakerId: null,
    confidence: 0.4,
    reason: "narrator",
  };
}

interface NormalizedCharacter extends KnownCharacter {
  searchTerms: string[];
}

function prepareCharacters(characters: KnownCharacter[]): NormalizedCharacter[] {
  return characters.map((c) => {
    const terms = [c.name, ...(c.aliases || [])]
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    return {
      ...c,
      searchTerms: terms,
    };
  });
}

function findNextOpeningQuote(
  text: string,
  startFrom: number
): { start: number; openChar: string; closeChar: string } | null {
  let closestIndex = -1;
  let matchingPair: { open: string; close: string } | null = null;

  for (const pair of QUOTE_PAIRS) {
    const idx = text.indexOf(pair.open, startFrom);
    if (idx !== -1 && (closestIndex === -1 || idx < closestIndex)) {
      closestIndex = idx;
      matchingPair = pair;
    }
  }

  if (closestIndex === -1 || !matchingPair) return null;

  return {
    start: closestIndex,
    openChar: matchingPair.open,
    closeChar: matchingPair.close,
  };
}

function extractInquitClause(context: string): string {
  // Nimmt den Text bis zum nächsten Satzzeichen (. ! ? \n)
  const match = context.match(/^[^.!?\n]+/);
  return (match ? match[0] : context).trim().toLowerCase();
}

function extractLeadingInquitClause(context: string): string {
  // Nimmt den letzten Satzteil vor dem Dialog
  const parts = context.split(/[.!?\n]/);
  return (parts[parts.length - 1] || "").trim().toLowerCase();
}

function findCharacterInClause(
  clause: string,
  characters: NormalizedCharacter[]
): NormalizedCharacter | null {
  if (!clause) return null;

  for (const char of characters) {
    for (const term of char.searchTerms) {
      const regex = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
      if (regex.test(clause)) {
        return char;
      }
    }
  }
  return null;
}

/**
 * Prüft, ob direkt nach dem Dialog ein Redebegleitsatz (Inquit) folgt
 * und gibt die exakte Zeichenlänge des Inquits zurück, um ihn aus
 * dem Erzähler-Chunk herauszuschneiden.
 */
function detectTrailingInquitLength(
  trailingText: string,
  language: "de" | "en" | "tr"
): number {
  if (!trailingText || !trailingText.trim()) return 0;

  // Typisches Inquit-Muster: optionales Satzzeichen (, - – —) gefolgt von Text bis Satzende (. ! ? \n)
  // oder bis zum nächsten Anführungszeichen.
  const match = trailingText.match(/^([,\-–—]\s*)?([^.!?\n„»"“]+([.!?\n]|(?=[„»"“])|$))/);
  if (!match) return 0;

  const candidate = match[0];
  const candidateLower = candidate.toLowerCase();

  const verbsForLang =
    language === "en"
      ? INQUIT_VERBS_EN
      : language === "tr"
      ? INQUIT_VERBS_TR
      : [...INQUIT_VERBS_DE, ...PLURAL_INQUIT_VERBS_DE];

  // Prüfen, ob ein Inquit-Verb der Zielsprache (oder allgemeines Inquit-Verb) im Kandidaten enthalten ist
  const hasInquitVerb =
    verbsForLang.some((verb) =>
      new RegExp(`\\b${escapeRegExp(verb)}\\b`, "i").test(candidateLower)
    ) ||
    Array.from(ALL_INQUIT_VERBS).some((verb) =>
      new RegExp(`\\b${escapeRegExp(verb)}\\b`, "i").test(candidateLower)
    );

  if (hasInquitVerb) {
    return candidate.length;
  }

  return 0;
}

function resolveInquitPronoun(
  clause: string,
  state: ContextState,
  characters: NormalizedCharacter[]
): NormalizedCharacter | null {
  if (!clause) return null;

  const lang = state.language || "de";
  const verbsForLang =
    lang === "en"
      ? INQUIT_VERBS_EN
      : lang === "tr"
      ? INQUIT_VERBS_TR
      : [...INQUIT_VERBS_DE, ...PLURAL_INQUIT_VERBS_DE];

  // Prüfe, ob ein Inquit-Verb im Satzteil vorkommt
  const hasInquitVerb =
    verbsForLang.some((verb) =>
      new RegExp(`\\b${escapeRegExp(verb)}\\b`, "i").test(clause)
    ) ||
    Array.from(ALL_INQUIT_VERBS).some((verb) =>
      new RegExp(`\\b${escapeRegExp(verb)}\\b`, "i").test(clause)
    );

  if (!hasInquitVerb) return null;

  if (lang === "de") {
    // 1. Plural-Prüfung: "riefen sie", "sagten sie" etc. -> Plural ("they"), KEINE einzelne weibliche Figur
    const hasPluralVerb = PLURAL_INQUIT_VERBS_DE.some((verb) =>
      new RegExp(`\\b${escapeRegExp(verb)}\\b`, "i").test(clause)
    );
    if (hasPluralVerb && /\bsie\b/i.test(clause)) {
      return null;
    }

    // Männliche Pronomen
    if (/\b(er|ihm|ihn)\b/i.test(clause) && state.lastMentionedMaleId) {
      return characters.find((c) => c.id === state.lastMentionedMaleId) || null;
    }

    // Weibliche Pronomen (Singular)
    if (/\b(sie|ihr)\b/i.test(clause) && state.lastMentionedFemaleId) {
      return characters.find((c) => c.id === state.lastMentionedFemaleId) || null;
    }
  } else if (lang === "en") {
    // Plural-Prüfung: "they said" -> kein Einzelcharakter
    if (/\b(they|them|their)\b/i.test(clause)) {
      return null;
    }

    if (/\b(he|him|his)\b/i.test(clause) && state.lastMentionedMaleId) {
      return characters.find((c) => c.id === state.lastMentionedMaleId) || null;
    }

    if (/\b(she|her)\b/i.test(clause) && state.lastMentionedFemaleId) {
      return characters.find((c) => c.id === state.lastMentionedFemaleId) || null;
    }
  } else if (lang === "tr") {
    // Türkisch: "o", "ona", "onu" ist geschlechtsneutral
    if (/\b(o|ona|onu)\b/i.test(clause)) {
      if (state.lastSpeakerId) {
        return characters.find((c) => c.id === state.lastSpeakerId) || null;
      }
      if (state.lastMentionedFemaleId) {
        return characters.find((c) => c.id === state.lastMentionedFemaleId) || null;
      }
      if (state.lastMentionedMaleId) {
        return characters.find((c) => c.id === state.lastMentionedMaleId) || null;
      }
    }
  }

  return null;
}

function updateMentions(
  textSnippet: string,
  characters: NormalizedCharacter[],
  onMention: (charId: string, gender: CharacterGender) => void
) {
  const lower = textSnippet.toLowerCase();
  for (const char of characters) {
    for (const term of char.searchTerms) {
      if (new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(lower)) {
        onMention(char.id, char.gender || "unknown");
        break;
      }
    }
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
