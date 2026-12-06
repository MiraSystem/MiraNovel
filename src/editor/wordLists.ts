// Literarische Wortlisten für Stilprüfung und Füllwort-Scanner (Papyrus-Modus)

// ==================== DEUTSCH ====================
export const GERMAN_FILLER_WORDS = new Set<string>([
  "eigentlich", "nämlich", "irgendwie", "gewissermaßen", "halt", "eben",
  "doch", "mal", "schon", "wohl", "quasi", "sozusagen", "überhaupt",
  "durchaus", "bereits", "vielleicht", "wirklich", "tatsächlich", "plötzlich",
  "offenbar", "anscheinend", "gewiss", "ziemlich", "relativ", "höchst",
  "äußerst", "total", "voll", "überaus", "geradezu", "schlicht", "einfach",
  "selbstredend", "bekanntlich", "selbstverständlich", "ohnehin", "sowieso",
  "immerhin", "wenigstens", "zumindest", "bloß", "freilich", "etwa", "gar",
  "fraglos", "zweifellos", "irgendwann", "irgendwo", "irgendwas", "irgendwer"
]);

export const GERMAN_PHRASE_FILLERS: string[] = [
  "im grunde genommen",
  "mehr oder weniger",
  "nach wie vor",
  "in der tat",
  "unter umständen",
  "im großen und ganzen",
  "wie dem auch sei",
  "so zu sagen",
  "zu guter letzt",
  "nichtsdestotrotz",
];

export const GERMAN_STOPWORDS = new Set<string>([
  // Artikel & Pronomen
  "der", "die", "das", "dem", "den", "des", "ein", "eine", "einer", "eines",
  "einem", "einen", "ich", "du", "er", "sie", "es", "wir", "ihr", "mich",
  "dich", "ihn", "ihm", "uns", "euch", "ihnen", "mein", "meine", "dein",
  "deine", "sein", "seine", "ihre", "unser", "unsere", "euer", "eure",
  "sich", "wer", "was", "wen", "wem", "welcher", "welche", "welches",
  "dieser", "diese", "dieses", "diesem", "diesen", "jener", "jene", "jenes",
  "man", "jemand", "niemand", "alle", "alles", "etwas", "nichts",
  // Konjunktionen & Präpositionen
  "und", "oder", "aber", "denn", "doch", "sondern", "wie", "als", "dass",
  "daß", "wenn", "weil", "obwohl", "während", "indem", "damit", "in", "im",
  "an", "am", "auf", "aufs", "aus", "bei", "beim", "mit", "nach", "von",
  "vom", "zu", "zum", "zur", "über", "unter", "vor", "hinter", "zwischen",
  "durch", "für", "fürs", "gegen", "ohne", "um", "bis", "seit", "ab",
  // Hilfsverben & Zeitwörter
  "ist", "sind", "war", "waren", "sei", "seien", "gewesen", "wird",
  "werden", "wurde", "wurden", "hat", "hatte", "hatten", "haben", "hab",
  "hast", "kann", "können", "konnte", "konnten", "muss", "müssen",
  "musste", "mussten", "will", "wollen", "wollte", "wollten", "soll",
  "sollen", "sollte", "sollten", "darf", "dürfen", "durfte", "durften",
  "gibt", "gab",
  // Partikeln & Adverbien
  "nicht", "auch", "noch", "hier", "dort", "da", "dann", "jetzt", "nun",
  "wieder", "mehr", "sehr", "immer", "nie", "oft", "so"
]);

// ==================== ENGLISCH ====================
export const ENGLISH_FILLER_WORDS = new Set<string>([
  "really", "very", "actually", "basically", "literally", "just", "quite",
  "somewhat", "somehow", "perhaps", "maybe", "obviously", "definitely",
  "certainly", "simply", "virtually", "totally", "absolutely", "clearly",
  "fairly", "rather", "pretty", "honestly", "frankly", "presumably",
  "supposedly", "apparently"
]);

export const ENGLISH_PHRASE_FILLERS: string[] = [
  "kind of",
  "sort of",
  "as a matter of fact",
  "at the end of the day",
  "for the most part",
  "in terms of",
  "in a way",
  "by and large",
  "all in all",
  "more or less",
];

export const ENGLISH_STOPWORDS = new Set<string>([
  "the", "a", "an", "and", "but", "or", "nor", "for", "yet", "so",
  "in", "on", "at", "by", "with", "about", "against", "between", "into",
  "through", "during", "before", "after", "above", "below", "to", "from",
  "up", "down", "off", "over", "under", "again", "further", "then",
  "once", "here", "there", "when", "where", "why", "how", "all", "any",
  "both", "each", "few", "more", "most", "other", "some", "such", "no",
  "not", "only", "own", "same", "than", "too", "very", "can", "will",
  "should", "now", "i", "me", "my", "myself", "we", "our", "ours",
  "ourselves", "you", "your", "yours", "yourself", "yourselves", "he",
  "him", "his", "himself", "she", "her", "hers", "herself", "it", "its",
  "itself", "they", "them", "their", "theirs", "themselves", "what",
  "which", "who", "whom", "this", "that", "these", "those", "am", "is",
  "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "having", "do", "does", "did", "doing"
]);

// ==================== TÜRKISCH ====================
export const TURKISH_FILLER_WORDS = new Set<string>([
  "aslında", "yani", "şey", "zaten", "galiba", "belki", "adeta", "resmen",
  "tabii", "tabi", "sanki", "mesela", "güya", "açıkçası", "tamamen",
  "kesinlikle", "neredeyse", "esas", "esasen", "hakikaten", "zahir", "acaba",
  "nitekim", "muhakkak", "şüphesiz", "besbelli", "adeta", "adeta"
]);

export const TURKISH_PHRASE_FILLERS: string[] = [
  "bir nevi",
  "bununla birlikte",
  "öyle ya da böyle",
  "her neyse",
  "en nihayetinde",
  "aşağı yukarı",
  "az çok",
  "her halükarda",
  "yeri gelmişken",
  "sözün özü",
];

export const TURKISH_STOPWORDS = new Set<string>([
  "ve", "ile", "bir", "bu", "şu", "o", "da", "de", "ta", "te", "ki",
  "için", "gibi", "kadar", "daha", "en", "çok", "ama", "fakat", "ancak",
  "lakin", "çünkü", "veya", "ya", "yahut", "ise", "diye", "ne", "nasıl",
  "neden", "niçin", "kim", "hangi", "her", "tüm", "bütün", "bazı", "hiç",
  "biri", "ben", "sen", "biz", "siz", "onlar", "bana", "sana", "ona",
  "bizi", "sizi", "onları", "benim", "senin", "onun", "bizim", "sizin", "onların",
  "var", "yok", "ise", "iken", "mi", "mı", "mu", "mü"
]);

// ==================== FRANZÖSISCH ====================
export const FRENCH_FILLER_WORDS = new Set<string>([
  "vraiment", "actuellement", "enfin", "voilà", "quoi", "bref", "donc",
  "justement", "apparemment", "probablement", "peut-être", "absolument",
  "totalement", "certes", "évidemment", "franchement", "naturellement",
  "pratiquement", "quasiment", "plutôt", "tellement"
]);

export const FRENCH_PHRASE_FILLERS: string[] = [
  "en fait",
  "en quelque sorte",
  "d'une certaine manière",
  "tout à fait",
  "au bout du compte",
  "pour ainsi dire",
  "dans une certaine mesure",
  "plus ou moins",
  "en gros",
  "à vrai dire",
];

export const FRENCH_STOPWORDS = new Set<string>([
  "le", "la", "les", "un", "une", "des", "du", "de", "d", "au", "aux",
  "et", "ou", "mais", "donc", "car", "ni", "que", "qui", "quoi", "dont",
  "où", "si", "comme", "quand", "dans", "sur", "sous", "par", "pour",
  "avec", "sans", "chez", "vers", "entre", "pendant", "je", "tu", "il",
  "elle", "on", "nous", "vous", "ils", "elles", "me", "te", "se", "lui",
  "leur", "y", "en", "ce", "cet", "cette", "ces", "mon", "ma", "mes",
  "ton", "ta", "tes", "son", "sa", "ses", "notre", "nos", "votre", "vos",
  "suis", "es", "est", "sommes", "êtes", "sont", "ai", "as", "a", "avons",
  "avez", "ont", "été", "avoir", "être", "fait", "faire"
]);

// ==================== SPANISCH ====================
export const SPANISH_FILLER_WORDS = new Set<string>([
  "realmente", "básicamente", "literalmente", "bueno", "pues", "entonces",
  "obviamente", "definitivamente", "ciertamente", "simplemente", "totalmente",
  "claramente", "quizás", "tal vez", "bastante", "acaso", "francamente"
]);

export const SPANISH_PHRASE_FILLERS: string[] = [
  "por así decirlo",
  "en cierto modo",
  "de hecho",
  "a fin de cuentas",
  "más o menos",
  "en gran medida",
  "por regla general",
  "la verdad es que",
];

export const SPANISH_STOPWORDS = new Set<string>([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "y", "o", "pero",
  "sino", "porque", "pues", "que", "quien", "cual", "donde", "cuando",
  "como", "si", "en", "a", "de", "con", "por", "para", "sobre", "entre",
  "sin", "hasta", "desde", "hacia", "yo", "tú", "él", "ella", "ello",
  "nosotros", "vosotros", "ellos", "ellas", "me", "te", "se", "nos",
  "os", "le", "les", "lo", "mi", "mis", "tu", "tus", "su", "sus",
  "nuestro", "vuestro", "es", "son", "era", "eran", "fue", "fueron",
  "ser", "estar", "ha", "han", "había", "hecho", "tener", "hacer"
]);

// ==================== ITALIENISCH ====================
export const ITALIAN_FILLER_WORDS = new Set<string>([
  "veramente", "davvero", "praticamente", "fondamentalmente", "insomma",
  "quindi", "allora", "magari", "forse", "ovviamente", "sicuramente",
  "chiaramente", "semplicemente", "totalmente", "assolutamente"
]);

export const ITALIAN_PHRASE_FILLERS: string[] = [
  "in un certo senso",
  "a dir il vero",
  "più o meno",
  "in fin dei conti",
  "di fatto",
  "a quanto pare",
];

export const ITALIAN_STOPWORDS = new Set<string>([
  "il", "lo", "la", "i", "gli", "le", "un", "uno", "una", "e", "ed",
  "o", "ma", "però", "quindi", "perché", "che", "chi", "cui", "quale",
  "dove", "quando", "come", "se", "in", "a", "da", "su", "per", "con",
  "tra", "fra", "senza", "verso", "io", "tu", "lui", "lei", "noi", "voi",
  "loro", "mi", "ti", "si", "ci", "vi", "ne", "mio", "tuo", "suo",
  "nostro", "vostro", "loro", "è", "sono", "era", "erano", "stato",
  "essere", "avere", "ha", "hanno", "aveva", "fatto", "fare"
]);

export interface WordListsResult {
  fillers: Set<string>;
  phraseFillers: string[];
  stopwords: Set<string>;
}

export function getWordLists(lang: string = "de", customFillers: string[] = []): WordListsResult {
  const norm = (lang || "de").toLowerCase();

  let baseFillers: Set<string>;
  let basePhrases: string[];
  let baseStopwords: Set<string>;

  if (norm.startsWith("en")) {
    baseFillers = ENGLISH_FILLER_WORDS;
    basePhrases = ENGLISH_PHRASE_FILLERS;
    baseStopwords = ENGLISH_STOPWORDS;
  } else if (norm.startsWith("tr")) {
    baseFillers = TURKISH_FILLER_WORDS;
    basePhrases = TURKISH_PHRASE_FILLERS;
    baseStopwords = TURKISH_STOPWORDS;
  } else if (norm.startsWith("fr")) {
    baseFillers = FRENCH_FILLER_WORDS;
    basePhrases = FRENCH_PHRASE_FILLERS;
    baseStopwords = FRENCH_STOPWORDS;
  } else if (norm.startsWith("es")) {
    baseFillers = SPANISH_FILLER_WORDS;
    basePhrases = SPANISH_PHRASE_FILLERS;
    baseStopwords = SPANISH_STOPWORDS;
  } else if (norm.startsWith("it")) {
    baseFillers = ITALIAN_FILLER_WORDS;
    basePhrases = ITALIAN_PHRASE_FILLERS;
    baseStopwords = ITALIAN_STOPWORDS;
  } else {
    // Standard: Deutsch (auch für de-AT, de-CH)
    baseFillers = GERMAN_FILLER_WORDS;
    basePhrases = GERMAN_PHRASE_FILLERS;
    baseStopwords = GERMAN_STOPWORDS;
  }

  const fillers = new Set<string>(baseFillers);
  const phraseFillers = [...basePhrases];

  if (customFillers && customFillers.length > 0) {
    for (const raw of customFillers) {
      const clean = raw.trim().toLowerCase();
      if (!clean) continue;
      if (clean.includes(" ")) {
        if (!phraseFillers.includes(clean)) phraseFillers.push(clean);
      } else {
        fillers.add(clean);
      }
    }
  }

  return {
    fillers,
    phraseFillers,
    stopwords: baseStopwords,
  };
}
