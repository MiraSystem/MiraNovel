import { Extension, InputRule } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";

export interface SmartQuotesOptions {
  getSmartQuotes: () => string;
}

interface QuotePair {
  openDouble: string;
  closeDouble: string;
  openSingle: string;
  closeSingle: string;
  apostrophe: string;
}

const QUOTE_STYLES: Record<string, QuotePair> = {
  german: {
    openDouble: "„",
    closeDouble: "“",
    openSingle: "‚",
    closeSingle: "‘",
    apostrophe: "’",
  },
  swiss: {
    openDouble: "«",
    closeDouble: "»",
    openSingle: "‹",
    closeSingle: "›",
    apostrophe: "’",
  },
  french: {
    // Französische Typografie: Guillemets mit geschütztem Leerzeichen (non-breaking space)
    openDouble: "«\u00A0",
    closeDouble: "\u00A0»",
    openSingle: "‹\u00A0",
    closeSingle: "\u00A0›",
    apostrophe: "’",
  },
  spanish: {
    openDouble: "«",
    closeDouble: "»",
    openSingle: "“",
    closeSingle: "”",
    apostrophe: "’",
  },
  italian: {
    openDouble: "«",
    closeDouble: "»",
    openSingle: "“",
    closeSingle: "”",
    apostrophe: "’",
  },
  dutch: {
    openDouble: "„",
    closeDouble: "”",
    openSingle: "‚",
    closeSingle: "’",
    apostrophe: "’",
  },
  polish: {
    openDouble: "„",
    closeDouble: "”",
    openSingle: "‚",
    closeSingle: "’",
    apostrophe: "’",
  },
  english: {
    openDouble: "“",
    closeDouble: "”",
    openSingle: "‘",
    closeSingle: "’",
    apostrophe: "’",
  },
};

function getQuoteConfig(mode: string): QuotePair | null {
  if (mode === "none") return null;
  return QUOTE_STYLES[mode] || QUOTE_STYLES.german;
}

function applyQuote(
  state: EditorState,
  range: { from: number; to: number },
  match: RegExpMatchArray,
  insertChar: string
) {
  let insert = insertChar;
  let start = range.from;
  const end = range.to;
  if (match[1]) {
    const offset = match[0].lastIndexOf(match[1]);
    insert += match[0].slice(offset + match[1].length);
    start += offset;
    const cutOff = start - end;
    if (cutOff > 0) {
      insert = match[0].slice(offset - cutOff, offset) + insert;
      start = end;
    }
  }
  state.tr.insertText(insert, start, end);
}

export const SmartQuotesExtension = Extension.create<SmartQuotesOptions>({
  name: "smartQuotes",

  addOptions() {
    return {
      getSmartQuotes: () => "german",
    };
  },

  addInputRules() {
    const getMode = () => this.options.getSmartQuotes();

    // 1. Typografischer Apostroph bei Kontraktionen und Elisionen:
    //    z.B. don't, it's, c'est, l'amour, geht's, hat's, rock'n'roll, 90's
    //    Wird getriggert, wenn ein Apostroph direkt auf einen Buchstaben oder eine Ziffer folgt.
    const apostrophe = new InputRule({
      find: /(\p{L}|\p{N})(')$/u,
      handler: ({ state, range }) => {
        const mode = getMode();
        const config = getQuoteConfig(mode);
        if (!config) return;

        // Ersetze nur das Apostroph-Zeichen am Ende des Matches
        const start = range.to - 1;
        const end = range.to;
        state.tr.insertText(config.apostrophe, start, end);
      },
    });

    // 2. Öffnendes doppeltes Anführungszeichen (nach Leerzeichen, Satzzeichen oder Zeilenanfang)
    const openDouble = new InputRule({
      find: /(?:^|[\s{[(<'"\u2018\u201C\u201E—–])(")$/,
      handler: ({ state, range, match }) => {
        const mode = getMode();
        const config = getQuoteConfig(mode);
        if (!config) return;
        applyQuote(state, range, match, config.openDouble);
      },
    });

    // 3. Schließendes doppeltes Anführungszeichen
    //    Bei Französisch: Falls der Nutzer vor dem Anführungszeichen bereits ein Leerzeichen getippt hat,
    //    wird dieses Leerzeichen durch das typografische geschützte Leerzeichen ersetzt.
    const closeDouble = new InputRule({
      find: /([^\S\r\n]*)(")$/,
      handler: ({ state, range, match }) => {
        const mode = getMode();
        const config = getQuoteConfig(mode);
        if (!config) return;

        if (mode === "french") {
          // Ersetze optionales vorangehendes Leerzeichen + " durch "\u00A0»"
          const spaceLen = match[1] ? match[1].length : 0;
          const start = range.to - 1 - spaceLen;
          const end = range.to;
          state.tr.insertText(config.closeDouble, start, end);
        } else {
          applyQuote(state, range, match, config.closeDouble);
        }
      },
    });

    // 4. Öffnendes einfaches Anführungszeichen
    const openSingle = new InputRule({
      find: /(?:^|[\s{[(<'"\u2018\u201C\u201E—–])(')$/,
      handler: ({ state, range, match }) => {
        const mode = getMode();
        const config = getQuoteConfig(mode);
        if (!config) return;
        applyQuote(state, range, match, config.openSingle);
      },
    });

    // 5. Schließendes einfaches Anführungszeichen (falls nicht bereits als Apostroph behandelt)
    const closeSingle = new InputRule({
      find: /([^\S\r\n]*)(')$/,
      handler: ({ state, range, match }) => {
        const mode = getMode();
        const config = getQuoteConfig(mode);
        if (!config) return;

        if (mode === "french") {
          const spaceLen = match[1] ? match[1].length : 0;
          const start = range.to - 1 - spaceLen;
          const end = range.to;
          state.tr.insertText(config.closeSingle, start, end);
        } else {
          applyQuote(state, range, match, config.closeSingle);
        }
      },
    });

    // Die Reihenfolge ist wichtig: Apostroph-Prüfung muss VOR generic closeSingle stehen
    return [apostrophe, openDouble, closeDouble, openSingle, closeSingle];
  },
});
