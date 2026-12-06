import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "../../i18n/config";
import { EntityCardContent } from "./EntityCardContent";
import type { CodexEntry } from "../../types/codex";

function makeEntry(partial: Partial<CodexEntry>): CodexEntry {
  return {
    id: "01TEST",
    category: "character",
    name: "Anna Berg",
    aliases: [],
    tags: [],
    fields: {},
    body: "",
    ...partial,
  };
}

describe("EntityCardContent (Hover-Vorschau)", () => {
  it("zeigt Name, Kategorie und die wichtigsten Figurenfelder mit Profilbeschriftungen", () => {
    const html = renderToStaticMarkup(
      <EntityCardContent
        entry={makeEntry({
          fields: {
            role: "protagonist",
            age: "30",
            occupation: "Kartenleserin",
            want: "die Wahrheit",
            ttsVoiceId: "voice-1",
            ttsSpeed: "1.2",
          },
        })}
      />
    );
    expect(html).toContain("Anna Berg");
    expect(html).toContain("Figur");
    expect(html).toContain("Protagonist");
    expect(html).toContain("Kartenleserin");
    // Technische TTS-Felder und leere Werte erscheinen nicht.
    expect(html).not.toContain("voice-1");
    expect(html).not.toContain("tts");
  });

  it("nutzt Ortsfelder mit uebersetzten Optionswerten und Prozentwerte", () => {
    const html = renderToStaticMarkup(
      <EntityCardContent
        entry={makeEntry({
          category: "location",
          name: "Alte Burg",
          fields: {
            locationType: "settlement",
            dangerLevel: "40",
            atmosphere: "neblig und still",
          },
        })}
      />
    );
    expect(html).toContain("Ort");
    expect(html).toContain("Siedlung");
    expect(html).toContain("40 %");
    expect(html).toContain("neblig und still");
  });

  it("zeigt Aliase und geordnete customTraits, aber keine unformatierten Objektwerte", () => {
    const html = renderToStaticMarkup(
      <EntityCardContent
        entry={makeEntry({
          aliases: ["die Anna"],
          fields: {
            customTraits: JSON.stringify([
              { id: "t1", name: "Mut", value: "gross" },
              { id: "t2", name: "Laster", value: "Nacht" },
            ]),
          },
          dynamicFields: {
            Hausfarbe: "blau",
            Liste: ["a", "b"],
            Struktur: { verschachtelt: true },
          },
        })}
      />
    );
    expect(html).toContain("auch:");
    expect(html).toContain("die Anna");
    expect(html).toContain("gross");
    expect(html).toContain("blau");
    expect(html).toContain("a, b");
    expect(html).not.toContain("verschachtelt");
  });

  it("begrenzt den Textkorper auf lesbaren Klartext", () => {
    const html = renderToStaticMarkup(
      <EntityCardContent
        entry={makeEntry({ body: "# ueberAnna\n\nSie *mag* Nebel." })}
      />
    );
    expect(html).toContain("ueberAnna");
    expect(html).not.toContain("#");
    expect(html).not.toContain("*mag*");
  });
});
