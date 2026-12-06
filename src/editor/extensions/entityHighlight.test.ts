import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import type { Decoration } from "@tiptap/pm/view";
import {
  ENTITY_HIGHLIGHT_KEY,
  ENTITY_RESCAN_META,
  computeEntityDecorations,
  createEntityHighlightPlugin,
  normalizeEntityName,
} from "./entityHighlight";
import type { CodexEntry } from "../../types/codex";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { content: "inline*", group: "block" },
    text: { inline: true, group: "inline" },
    hard_break: { inline: true, group: "inline" },
  },
  marks: { bold: {}, em: {} },
});

function entry(
  id: string,
  category: string,
  name: string,
  aliases: string[] = []
): CodexEntry {
  return { id, category, name, aliases, tags: [], fields: {}, body: "" };
}

function makeState(
  json: unknown,
  entries: CodexEntry[],
  enabled = true
): EditorState {
  const obj = json as { type?: string };
  const wrapped = Array.isArray(json)
    ? { type: "doc", content: json }
    : obj.type === "doc"
      ? json
      : { type: "doc", content: [json] };
  const doc = schema.nodeFromJSON(wrapped as never);
  return EditorState.create({
    doc,
    plugins: [
      createEntityHighlightPlugin({
        getEntries: () => entries,
        getEnabled: () => enabled,
      }),
    ],
  });
}

function paragraph(...content: unknown[]) {
  return { type: "paragraph", content };
}

function text(t: string, bold = false) {
  return bold
    ? { type: "text", text: t, marks: [{ type: "bold" }] }
    : { type: "text", text: t };
}

function decorationAttrs(deco: Decoration): Record<string, string> {
  const carrier = deco as unknown as { type?: { attrs?: Record<string, string> } };
  return carrier.type?.attrs ?? {};
}

function currentDecorations(state: EditorState): readonly Decoration[] {
  const pluginState = ENTITY_HIGHLIGHT_KEY.getState(state);
  return pluginState ? pluginState.decorations.find() : [];
}

describe("normalizeEntityName", () => {
  it("normalisiert NFC, Kleinschreibung und Leerzeichen ohne Locale-Regeln", () => {
    expect(normalizeEntityName("  Anna   Berg ")).toBe("anna berg");
    expect(normalizeEntityName("B\u00C4CHER")).toBe(normalizeEntityName("BA\u0308CHER"));
    // Locale-unabhaengig: ein 'I' bleibt ein 'i' (kein türkisches ı).
    expect(normalizeEntityName("ISTANBUL")).toBe("istanbul");
  });
});

describe("Entity-Highlight-Matcher", () => {
  const anna = entry("01A", "character", "Anna", ["die Anna"]);
  const annaBerg = entry("01B", "character", "Anna Berg");
  const burg = entry("02L", "location", "Alte Burg", ["Burg Alten"]);

  it("findet Hauptnamen mit Wortgrenzen", () => {
    const state = makeState(paragraph(text("Anna ging nach Haus.")), [anna]);
    const decos = currentDecorations(state);
    expect(decos).toHaveLength(1);
    expect(decos[0].from).toBe(1);
    expect(decos[0].to).toBe(5);
  });

  it("schlagt innerhalb anderer Woerter nicht an, auch nicht beim Genitiv-s", () => {
    const state = makeState(paragraph(text("Annaberger und Annas Haus")), [anna]);
    expect(currentDecorations(state)).toHaveLength(0);
  });

  it("erkennt Aliase und Groß-/Kleinschreibung", () => {
    const state = makeState(
      paragraph(text("die ANNA rief; sie sah Burg ALTEN")),
      [anna, burg]
    );
    const decos = currentDecorations(state);
    expect(decos).toHaveLength(2);
  });

  it("beruecksichtigt Umlaute in vor- und dekomponierter Form", () => {
    const bacher = entry("03C", "character", "B\u00E4cher");
    const nfc = makeState(paragraph(text("Frau B\u00C4CHER kam.")), [bacher]);
    const nfd = makeState(paragraph(text("Frau BA\u0308CHER kam.")), [bacher]);
    expect(currentDecorations(nfc)).toHaveLength(1);
    expect(currentDecorations(nfd)).toHaveLength(1);
  });

  it("findet mehrteilige Namen auch ueber Formatierungsgrenzen hinweg", () => {
    const state = makeState(
      paragraph(text("Anna "), text("Berg", true), text(" ging")),
      [annaBerg]
    );
    const decos = currentDecorations(state);
    expect(decos).toHaveLength(1);
    expect(decos[0].from).toBe(1);
    expect(decos[0].to).toBe(10);
  });

  it("bevorzugt bei Ueberlappung den laengsten vollstaendigen Namen", () => {
    const state = makeState(
      paragraph(text("Anna Berg ging nach Haus.")),
      [anna, annaBerg]
    );
    const decos = currentDecorations(state);
    expect(decos).toHaveLength(1);
    expect(decos[0].to - decos[0].from).toBe(9);
  });

  it("fuehrt Treffer nicht ueber Absatzgrenzen oder harte Umbruche zusammen", () => {
    const splitParas = makeState(
      [paragraph(text("Anna")), paragraph(text("Berg"))],
      [annaBerg]
    );
    expect(currentDecorations(splitParas)).toHaveLength(0);

    const hardBreak = makeState(
      paragraph(text("Anna"), { type: "hard_break" }, text("Berg")),
      [annaBerg]
    );
    expect(currentDecorations(hardBreak)).toHaveLength(0);
  });

  it("moredeutige Namen liefern alle Kandidaten-IDs statt einer Zufallsauswahl", () => {
    const max1 = entry("01M1", "character", "Max");
    const max2 = entry("01M2", "character", "Max");
    const state = makeState(paragraph(text("Max wartet.")), [max1, max2]);
    const decos = currentDecorations(state);
    expect(decos).toHaveLength(1);
    expect(decorationAttrs(decos[0])["data-entity-ids"]).toBe("01M1|01M2");
  });

  it("beruecksichtigt in der ersten Ausbaustufe nur Figuren und Orte", () => {
    const dolch = entry("09I", "item", "Dolch");
    const state = makeState(paragraph(text("Der Dolch lag.")), [dolch]);
    expect(currentDecorations(state)).toHaveLength(0);
  });

  it("Deaktivierung entfernt alle Markierungen", () => {
    const state = makeState(paragraph(text("Anna ging.")), [anna], false);
    expect(currentDecorations(state)).toHaveLength(0);
  });
});

describe("Plugin-Aktualisierung bei Textaenderungen", () => {
  const anna = entry("01A", "character", "Anna");

  it("erkennt neu geschriebene Namen nach dem entprellten Re-Scan", () => {
    const start = makeState(paragraph(text(" ging nach Haus.")), [anna]);
    expect(currentDecorations(start)).toHaveLength(0);

    // Tippen: Positionen werden nur mitgefuehrt, kein Scan pro Tastendruck.
    const typed = start.apply(start.tr.insertText("Anna", 1));
    const mapped = ENTITY_HIGHLIGHT_KEY.getState(typed)!.decorations.find();
    expect(mapped).toHaveLength(0);

    // Debounced Re-Scan: neuer Name erscheint.
    const rescanned = typed.apply(typed.tr.setMeta(ENTITY_HIGHLIGHT_KEY, ENTITY_RESCAN_META));
    const decos = currentDecorations(rescanned);
    expect(decos).toHaveLength(1);
    expect(decos[0].from).toBe(1);
    expect(decos[0].to).toBe(5);
  });

  it("verschwinden ungiltig gewordene Treffer nach Loeschung (Undo/Redo-Pfad)", () => {
    const withName = makeState(paragraph(text("Anna ging.")), [anna]);
    expect(currentDecorations(withName)).toHaveLength(1);

    const deleted = withName.apply(withName.tr.delete(1, 5));
    const rescanned = deleted.apply(deleted.tr.setMeta(ENTITY_HIGHLIGHT_KEY, ENTITY_RESCAN_META));
    expect(currentDecorations(rescanned)).toHaveLength(0);

    // Rueckgaengig machen (undo) = wieder einuegen.
    const undone = rescanned.apply(
      rescanned.tr.insertText("Anna", 1)
    );
    const rescannedAgain = undone.apply(
      undone.tr.setMeta(ENTITY_HIGHLIGHT_KEY, ENTITY_RESCAN_META)
    );
    expect(currentDecorations(rescannedAgain)).toHaveLength(1);
  });

  it("Aenderung des Entitaetsbestands entfernt Treffer sofort per entityRefresh", () => {
    let entries: CodexEntry[] = [anna];
    const doc = schema.nodeFromJSON({
      type: "doc",
      content: [paragraph(text("Anna ging."))],
    } as never);
    const state = EditorState.create({
      doc,
      plugins: [
        createEntityHighlightPlugin({
          getEntries: () => entries,
          getEnabled: () => true,
        }),
      ],
    });
    expect(currentDecorations(state)).toHaveLength(1);

    entries = [];
    const refreshed = state.apply(state.tr.setMeta("entityRefresh", Date.now()));
    expect(currentDecorations(refreshed)).toHaveLength(0);
  });

  it("computeEntityDecorations ist eine reine Funktion ohne Seiteneffekte", () => {
    const state = makeState(paragraph(text("Anna ging.")), [anna]);
    const first = computeEntityDecorations(state, {
      getEntries: () => [anna],
      getEnabled: () => true,
    });
    const second = computeEntityDecorations(state, {
      getEntries: () => [anna],
      getEnabled: () => true,
    });
    expect(first.find().map((d) => [d.from, d.to])).toEqual(
      second.find().map((d) => [d.from, d.to])
    );
  });
});
