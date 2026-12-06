import { Extension } from "@tiptap/core";
import { EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { getWordLists } from "../wordLists";

export interface StyleAnalysisOptions {
  getHighlightRepetitions: () => boolean;
  getHighlightFillerWords: () => boolean;
  getAuthorDictionary: () => string[];
  getIgnoredWords: () => string[];
  getLanguage: () => string;
  getRepetitionDistance?: () => number;
  getCustomFillerWords?: () => string[];
}

interface FlaggedWord {
  from: number;
  to: number;
  isFiller: boolean;
  isRepetition: boolean;
  word: string;
}

function getLocalizedTooltips(lang: string, word: string) {
  const norm = (lang || "de").toLowerCase();
  if (norm.startsWith("en")) {
    return {
      both: `Filler word & repetition: “${word}”`,
      filler: `Filler word: “${word}”`,
      repetition: `Word repetition: “${word}”`,
    };
  }
  if (norm.startsWith("fr")) {
    return {
      both: `Mot de remplissage et répétition : «\u00A0${word}\u00A0»`,
      filler: `Mot de remplissage : «\u00A0${word}\u00A0»`,
      repetition: `Répétition de mot : «\u00A0${word}\u00A0»`,
    };
  }
  if (norm.startsWith("es")) {
    return {
      both: `Palabra de relleno y repetición: «${word}»`,
      filler: `Palabra de relleno: «${word}»`,
      repetition: `Repetición de palabra: «${word}»`,
    };
  }
  if (norm.startsWith("tr")) {
    return {
      both: `Dolgu sözcük ve tekrar: “${word}”`,
      filler: `Dolgu sözcük: “${word}”`,
      repetition: `Kelime tekrarı: “${word}”`,
    };
  }
  if (norm.startsWith("it")) {
    return {
      both: `Parola di riempimento e ripetizione: «${word}»`,
      filler: `Parola di riempimento: «${word}»`,
      repetition: `Ripetizione di parola: «${word}»`,
    };
  }
  return {
    both: `Füllwort & Wiederholung: „${word}“`,
    filler: `Füllwort: „${word}“`,
    repetition: `Wortwiederholung: „${word}“`,
  };
}

function computeStyleDecorations(state: EditorState, options: StyleAnalysisOptions): DecorationSet {
  const doRep = options.getHighlightRepetitions();
  const doFiller = options.getHighlightFillerWords();
  if (!doRep && !doFiller) {
    return DecorationSet.empty;
  }

  const lang = options.getLanguage() || "de";
  const authorDict = new Set(options.getAuthorDictionary().map((w) => w.toLowerCase()));
  const ignoredDict = new Set(options.getIgnoredWords().map((w) => w.toLowerCase()));
  const isCustom = (w: string) => authorDict.has(w) || ignoredDict.has(w);

  const customFillers = options.getCustomFillerWords?.() || [];
  const { fillers, phraseFillers, stopwords } = getWordLists(lang, customFillers);

  const words: { word: string; lower: string; from: number; to: number }[] = [];
  const regex = /[\p{L}\p{M}]+/gu;

  state.doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      const text = node.text;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null) {
        words.push({
          word: match[0],
          lower: match[0].toLowerCase(),
          from: pos + match.index,
          to: pos + match.index + match[0].length,
        });
      }
    }
  });

  const flagged = new Map<number, FlaggedWord>();

  // 1. Einzelwort-Füllwörter markieren
  if (doFiller) {
    for (const w of words) {
      if (fillers.has(w.lower) && !isCustom(w.lower)) {
        flagged.set(w.from, {
          from: w.from,
          to: w.to,
          isFiller: true,
          isRepetition: false,
          word: w.word,
        });
      }
    }

    // 2. Mehrwort-Ausdrücke (Phrasen) erkennen (z.B. "kind of", "en fait", "im Grunde genommen")
    if (phraseFillers.length > 0) {
      state.doc.descendants((node, pos) => {
        if (node.isText && node.text) {
          const text = node.text;
          const textLower = text.toLowerCase();
          for (const phrase of phraseFillers) {
            let idx = 0;
            while ((idx = textLower.indexOf(phrase, idx)) !== -1) {
              const beforeChar = idx > 0 ? textLower[idx - 1] : " ";
              const afterChar =
                idx + phrase.length < textLower.length ? textLower[idx + phrase.length] : " ";
              const isBoundaryBefore = /[\s\p{P}]/u.test(beforeChar);
              const isBoundaryAfter = /[\s\p{P}]/u.test(afterChar);

              if (isBoundaryBefore && isBoundaryAfter && !isCustom(phrase)) {
                const from = pos + idx;
                const to = from + phrase.length;
                const originalWord = text.slice(idx, idx + phrase.length);
                const existing = flagged.get(from);
                if (existing) {
                  existing.isFiller = true;
                } else {
                  flagged.set(from, {
                    from,
                    to,
                    isFiller: true,
                    isRepetition: false,
                    word: originalWord,
                  });
                }
              }
              idx += phrase.length;
            }
          }
        }
      });
    }
  }

  // 3. Wortwiederholungen mit O(N)-Index und reduzierten Fehlalarmen
  if (doRep && words.length > 0) {
    const rawDistance = options.getRepetitionDistance?.() ?? 35;
    const windowSize = Math.max(10, Math.min(100, rawDistance));
    const lastSeenIndices = new Map<string, number[]>();

    for (let i = 0; i < words.length; i++) {
      const cur = words[i];

      // Fehlalarme reduzieren: Wörter unter 4 Zeichen, Zahlen, Stoppwörter oder Autor-Wörter
      if (
        cur.lower.length < 4 ||
        /^\d+$/.test(cur.word) ||
        stopwords.has(cur.lower) ||
        isCustom(cur.lower)
      ) {
        continue;
      }

      const prevOccurrences = lastSeenIndices.get(cur.lower) || [];
      const activeOccurrences = prevOccurrences.filter((idx) => i - idx <= windowSize);

      if (activeOccurrences.length > 0) {
        // Aktuelles Wort markieren
        const existingCur = flagged.get(cur.from);
        if (existingCur) existingCur.isRepetition = true;
        else {
          flagged.set(cur.from, {
            from: cur.from,
            to: cur.to,
            isFiller: false,
            isRepetition: true,
            word: cur.word,
          });
        }

        // Vorherige Treffer innerhalb des Fensters markieren
        for (const prevIdx of activeOccurrences) {
          const prev = words[prevIdx];
          const existingPrev = flagged.get(prev.from);
          if (existingPrev) existingPrev.isRepetition = true;
          else {
            flagged.set(prev.from, {
              from: prev.from,
              to: prev.to,
              isFiller: false,
              isRepetition: true,
              word: prev.word,
            });
          }
        }
      }

      activeOccurrences.push(i);
      lastSeenIndices.set(cur.lower, activeOccurrences);
    }
  }

  if (flagged.size === 0) {
    return DecorationSet.empty;
  }

  const decos: Decoration[] = [];
  for (const item of flagged.values()) {
    let cls = "";
    const tooltips = getLocalizedTooltips(lang, item.word);
    let title = "";

    if (item.isFiller && item.isRepetition) {
      cls = "miranovel-filler miranovel-repetition";
      title = tooltips.both;
    } else if (item.isFiller) {
      cls = "miranovel-filler";
      title = tooltips.filler;
    } else {
      cls = "miranovel-repetition";
      title = tooltips.repetition;
    }

    decos.push(Decoration.inline(item.from, item.to, { class: cls, title }));
  }

  decos.sort((a, b) => a.from - b.from);
  return DecorationSet.create(state.doc, decos);
}

export const StyleAnalysisExtension = Extension.create<StyleAnalysisOptions>({
  name: "styleAnalysis",

  addOptions() {
    return {
      getHighlightRepetitions: () => true,
      getHighlightFillerWords: () => true,
      getAuthorDictionary: () => [],
      getIgnoredWords: () => [],
      getLanguage: () => "de",
      getRepetitionDistance: () => 35,
      getCustomFillerWords: () => [],
    };
  },

  addProseMirrorPlugins() {
    const pluginKey = new PluginKey<DecorationSet>("styleAnalysis");

    return [
      new Plugin<DecorationSet>({
        key: pluginKey,
        state: {
          init: (_, state) => {
            return computeStyleDecorations(state, this.options);
          },
          apply: (tr, oldPluginState, _oldState, newState) => {
            // Nur neu berechnen, wenn sich das Dokument geändert hat oder Einstellungen aktualisiert wurden
            if (!tr.docChanged && !tr.getMeta("settingsRefresh")) {
              return oldPluginState ? oldPluginState.map(tr.mapping, tr.doc) : DecorationSet.empty;
            }
            return computeStyleDecorations(newState, this.options);
          },
        },
        props: {
          decorations: (state) => {
            return pluginKey.getState(state) ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});
