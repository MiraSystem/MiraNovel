import { describe, it, expect } from "vitest";
import { analyzeDialogueSegments, KnownCharacter } from "./dialogueAnalyzer";
import { resolveVoiceForCharacter, getVoicesForLanguage } from "./ttsVoiceCatalog";

describe("DialogueAnalyzer", () => {
  const characters: KnownCharacter[] = [
    {
      id: "char_anna",
      name: "Anna",
      aliases: ["Ännchen"],
      gender: "female",
      voiceId: "de_DE-kerstin-low",
    },
    {
      id: "char_ben",
      name: "Ben",
      aliases: ["Benjamin"],
      gender: "male",
      voiceId: "de_DE-thorsten-high",
    },
  ];

  it("erkennt direkte Sprechernamen im Inquit-Satz (Deutsch)", () => {
    const text = '„Wo warst du?“, fragte Anna.\n„Ich war in Hamburg“, antwortete Ben.';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    const dialogues = chunks.filter((c) => c.isDialogue);
    expect(dialogues).toHaveLength(2);

    expect(dialogues[0].speakerId).toBe("char_anna");
    expect(dialogues[0].text).toBe("Wo warst du?");
    expect(dialogues[0].reason).toBe("inquit_name");

    expect(dialogues[1].speakerId).toBe("char_ben");
    expect(dialogues[1].text).toBe("Ich war in Hamburg");
    expect(dialogues[1].reason).toBe("inquit_name");
  });

  it("löst Pronomen im Redebegleitsatz anhand zuvor erwähnter Figuren auf", () => {
    const text = 'Anna sah Ben an. Er lächelte. „Kommst du mit?“, fragte er.';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    const dialogues = chunks.filter((c) => c.isDialogue);
    expect(dialogues).toHaveLength(1);
    expect(dialogues[0].speakerId).toBe("char_ben");
    expect(dialogues[0].reason).toBe("inquit_pronoun");
  });

  it("erkennt Guillemets »...« und weibliches Pronomen 'sagte sie'", () => {
    const text = 'Anna stand am Fenster. »Das Wetter wird schlechter«, sagte sie leise.';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    const dialogues = chunks.filter((c) => c.isDialogue);
    expect(dialogues).toHaveLength(1);
    expect(dialogues[0].speakerId).toBe("char_anna");
    expect(dialogues[0].text).toBe("Das Wetter wird schlechter");
    expect(dialogues[0].reason).toBe("inquit_pronoun");
  });

  it("nutzt Turn-Taking bei schnellem Schlagabtausch ohne Inquit-Verb", () => {
    const text = '„Guten Morgen!“, rief Anna.\n„Guten Morgen auch dir!“, erwiderte Ben.\n„Hast du den Schlüssel?“\n„Ja, hier ist er.“';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    const dialogues = chunks.filter((c) => c.isDialogue);
    expect(dialogues).toHaveLength(4);

    expect(dialogues[0].speakerId).toBe("char_anna");
    expect(dialogues[1].speakerId).toBe("char_ben");
    // Zeile 3: Anna sollte wieder an der Reihe sein
    expect(dialogues[2].speakerId).toBe("char_anna");
    // Zeile 4: Ben sollte antworten
    expect(dialogues[3].speakerId).toBe("char_ben");
  });

  it("trennt Erzähltext und Dialog sauber und schneidet Inquits aus dem Erzähler-Chunk", () => {
    const text = 'Der Tag begann sonnig. „Aufstehen!“, rief Anna. Draußen sangen die Vögel.';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    expect(chunks).toHaveLength(3);
    expect(chunks[0].isDialogue).toBe(false);
    expect(chunks[0].text).toBe("Der Tag begann sonnig.");
    expect(chunks[0].speakerId).toBeNull();

    expect(chunks[1].isDialogue).toBe(true);
    expect(chunks[1].speakerId).toBe("char_anna");

    expect(chunks[2].isDialogue).toBe(false);
    expect(chunks[2].text).toBe("Draußen sangen die Vögel.");
    expect(chunks[2].speakerId).toBeNull();
  });

  it("schneidet Inquits am Textende vollständig weg ohne leeren Erzähler-Chunk", () => {
    const text = '„Guten Morgen allerseits“, sagte Ben.';
    const chunks = analyzeDialogueSegments(text, characters, "de");

    expect(chunks).toHaveLength(1);
    expect(chunks[0].isDialogue).toBe(true);
    expect(chunks[0].text).toBe("Guten Morgen allerseits");
    expect(chunks[0].speakerId).toBe("char_ben");
  });

  it("unterscheidet deutsches 'sie' im Plural ('riefen sie') von femininem Singular ('rief sie')", () => {
    // Singular 'rief sie' -> Anna
    const textSingular = 'Anna sah sich um. „Das gefällt mir gar nicht“, rief sie.';
    const chunksSingular = analyzeDialogueSegments(textSingular, characters, "de");
    const dialogueSingular = chunksSingular.find((c) => c.isDialogue);
    expect(dialogueSingular?.speakerId).toBe("char_anna");

    // Plural 'riefen sie' -> Nicht Anna, da plurales Verb
    const textPlural = 'Anna und Ben sahen die Flammen. „Lauft schnell!“, riefen sie.';
    const chunksPlural = analyzeDialogueSegments(textPlural, characters, "de");
    const dialoguePlural = chunksPlural.find((c) => c.isDialogue);
    // Plurales Inquit darf nicht fälschlich Anna als Einzelfigur zugeordnet werden
    expect(dialoguePlural?.speakerId).not.toBe("char_anna");
  });

  it("beachtet die Zielsprache bei englischen Pronomen ('said he' vs 'they shouted')", () => {
    const textEn = 'Ben walked in. "Is anyone here?", asked he.';
    const chunksEn = analyzeDialogueSegments(textEn, characters, "en");
    const dialogueEn = chunksEn.find((c) => c.isDialogue);
    expect(dialogueEn?.speakerId).toBe("char_ben");

    const textEnPlural = 'Anna and Ben stood still. "Watch out!", they shouted.';
    const chunksEnPlural = analyzeDialogueSegments(textEnPlural, characters, "en");
    const dialogueEnPlural = chunksEnPlural.find((c) => c.isDialogue);
    expect(dialogueEnPlural?.speakerId).toBeNull();
  });
});

describe("ttsVoiceCatalog", () => {
  it("löst Fallback-Stimmen basierend auf Geschlecht auf", () => {
    // Weiblich ohne manuelle Stimme -> Kerstin
    expect(resolveVoiceForCharacter(null, "female", "de")).toBe("de_DE-kerstin-low");
    // Männlich ohne manuelle Stimme -> Thorsten
    expect(resolveVoiceForCharacter(null, "male", "de")).toBe("de_DE-thorsten-high");
    // Unbekannt -> Neutraler Erzähler
    expect(resolveVoiceForCharacter(null, "unknown", "de")).toBe("de_DE-narrator-neutral");
    // Explizit gesetzte Stimme bleibt erhalten
    expect(resolveVoiceForCharacter("de_DE-eva-high", "male", "de")).toBe("de_DE-eva-high");
  });

  it("filtert Stimmen nach Sprache und Geschlecht", () => {
    const femaleVoicesDe = getVoicesForLanguage("de", "female");
    expect(femaleVoicesDe.some((v) => v.gender === "female")).toBe(true);
    expect(femaleVoicesDe.every((v) => v.language === "de")).toBe(true);

    const enVoices = getVoicesForLanguage("en");
    expect(enVoices.length).toBeGreaterThanOrEqual(3);
    expect(enVoices.every((v) => v.language === "en")).toBe(true);
  });
});
