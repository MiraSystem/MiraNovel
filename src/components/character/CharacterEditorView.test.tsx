import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "../../i18n/config";
import { CharacterEditorView } from "./CharacterEditorView";
import { BinderNode, DocumentMeta } from "../../types/project";
import { CharacterProfile } from "../../types/entityProfiles";
import { setCharacterProfileInMeta } from "../../utils/entityProfiles";

describe("CharacterEditorView", () => {
  const mockNode: BinderNode = {
    id: "char_1",
    title: "Sherlock Holmes",
    type: "text",
    parentId: "n_chars",
    order: 10,
    includeInCompile: false,
  };

  const initialProfile: CharacterProfile = {
    role: "protagonist",
    age: "34 Jahre",
    occupation: "Beratender Detektiv",
    mark: "Falkennase",
    want: "Moriartys Netzwerk zerschlagen",
    need: "Gefühle akzeptieren",
    flaw: "Arroganz",
    fear: "Untätigkeit",
    traits: ["brillant", "analytisch"],
    relationships: [],
  };

  const initialMeta: DocumentMeta = setCharacterProfileInMeta(
    {
      nodeId: "char_1",
      synopsis: "",
      notes: "",
      keywords: [],
      targets: {},
      custom: {},
    },
    "char_1",
    initialProfile
  );

  it("renders all character fields from metadata", () => {
    const html = renderToStaticMarkup(
      <CharacterEditorView
        activeNode={mockNode}
        body="Biografie Notizen"
        onChangeBody={vi.fn()}
        meta={initialMeta}
        onChangeMeta={vi.fn()}
      />
    );

    expect(html).toContain("Sherlock Holmes");
    expect(html).toContain("34 Jahre");
    expect(html).toContain("Beratender Detektiv");
    expect(html).toContain("Falkennase");
    expect(html).toContain("Moriartys Netzwerk zerschlagen");
    expect(html).toContain("Gefühle akzeptieren");
    expect(html).toContain("Arroganz");
    expect(html).toContain("Untätigkeit");
    expect(html).toContain("brillant");
    expect(html).toContain("analytisch");
  });

  it("renders default role and tabs correctly", () => {
    const html = renderToStaticMarkup(
      <CharacterEditorView
        activeNode={mockNode}
        body=""
        onChangeBody={vi.fn()}
        meta={initialMeta}
        onChangeMeta={vi.fn()}
      />
    );

    expect(html).toContain("Steckbrief");
    expect(html).toContain("Beziehungen");
    expect(html).toContain("Biografie");
  });

  it("renders gender, species, fantasy, and sci-fi sections with preset buttons", () => {
    const fantasyScifiProfile: CharacterProfile = {
      role: "protagonist",
      age: "25",
      gender: "female",
      species: "Elf / Cyborg",
      occupation: "Schwertmagierin",
      mark: "Glühendes Tattoo",
      want: "Die Zitadelle befreien",
      need: "Freunde finden",
      flaw: "Misstrauen",
      fear: "Dunkelheit",
      magicAbility: "Feuermagie",
      magicRank: "Rang 3",
      antiMagic: "Nullfeld-Bannung",
      psionics: "Telepathie",
      cybernetics: "Kyborg-Arm",
      specialAbilities: "Schattenklinge",
      traits: ["Magiebegabt"],
      relationships: [],
    };

    const fantasyMeta = setCharacterProfileInMeta(
      {
        nodeId: "char_1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
      },
      "char_1",
      fantasyScifiProfile
    );

    const html = renderToStaticMarkup(
      <CharacterEditorView
        activeNode={mockNode}
        body=""
        onChangeBody={vi.fn()}
        meta={fantasyMeta}
        onChangeMeta={vi.fn()}
      />
    );

    // Gender & Spezies
    expect(html).toContain("Weiblich");
    expect(html).toContain("Elf / Cyborg");

    // Magie & Antimagie
    expect(html).toContain("Feuermagie");
    expect(html).toContain("Rang 3");
    expect(html).toContain("Nullfeld-Bannung");

    // Sci-Fi
    expect(html).toContain("Telepathie");
    expect(html).toContain("Kyborg-Arm");
    expect(html).toContain("Schattenklinge");

    // Presets
    expect(html).toContain("+ Magiebegabt");
    expect(html).toContain("+ Antimagie");
    expect(html).toContain("+ Cyborg");
    expect(html).toContain("+ Psioniker");
  });

  it("renders overview without profile editor when active node is root characters folder", () => {
    const rootNode: BinderNode = {
      id: "n_chars",
      title: "Figuren & Charaktere",
      type: "folder",
      parentId: null,
      order: 1,
      includeInCompile: false,
    };

    const availableCharacters = [
      { id: "char_1", name: "Sherlock Holmes" },
      { id: "char_2", name: "John Watson" },
    ];

    const html = renderToStaticMarkup(
      <CharacterEditorView
        activeNode={rootNode}
        body=""
        onChangeBody={vi.fn()}
        meta={null}
        onChangeMeta={vi.fn()}
        availableCharacters={availableCharacters}
      />
    );

    // Root-Übersicht enthält Titel und Figurenliste
    expect(html).toContain("Figuren-Übersicht");
    expect(html).toContain("Sherlock Holmes");
    expect(html).toContain("John Watson");

    // Root enthält KEINEN Profil-Editor, keine Rollen-Auswahl und keine Tabs
    expect(html).not.toContain("char_role_select");
    expect(html).not.toContain("Steckbrief &amp; Psychologie");
  });

  it("renders TTS voice selection, speed slider, and preview button", () => {
    const ttsProfile: CharacterProfile = {
      role: "protagonist",
      age: "30",
      gender: "female",
      ttsVoiceId: "de_DE-eva-high",
      ttsSpeed: 1.15,
    };

    const ttsMeta: DocumentMeta = setCharacterProfileInMeta(
      {
        nodeId: "char_1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
      },
      "char_1",
      ttsProfile
    );

    const html = renderToStaticMarkup(
      <CharacterEditorView
        activeNode={mockNode}
        body=""
        onChangeBody={vi.fn()}
        meta={ttsMeta}
        onChangeMeta={vi.fn()}
        manuscriptLanguage="de"
      />
    );

    expect(html).toContain("Sprachausgabe (TTS)");
    expect(html).toContain("char_field_tts_voice");
    expect(html).toContain("char_field_tts_speed");
    expect(html).toContain("Stimmprobe anhören");
    expect(html).toContain("Eva (Kräftig &amp; Lebendig)");
    expect(html).toContain("1.15x");
  });
});

