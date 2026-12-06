import { describe, it, expect } from "vitest";
import { extractDocumentPreview } from "./documentPreview";

describe("extractDocumentPreview", () => {
  it("returns null for empty content", () => {
    expect(extractDocumentPreview("")).toEqual({ heading: null, firstParagraph: null });
    expect(extractDocumentPreview("   \n\t  ")).toEqual({ heading: null, firstParagraph: null });
    expect(extractDocumentPreview(null)).toEqual({ heading: null, firstParagraph: null });
  });

  it("extracts heading and first paragraph from HTML", () => {
    const html = `
      <h1>Kapitel 1: Der Anfang</h1>
      <p>Es war eine dunkle und stürmische Nacht. Der Regen prasselte gegen die Fensterscheiben.</p>
      <p>Ein zweiter Absatz, der nicht im Snippet sein soll.</p>
    `;
    const res = extractDocumentPreview(html);
    expect(res.heading).toBe("Kapitel 1: Der Anfang");
    expect(res.firstParagraph).toBe(
      "Es war eine dunkle und stürmische Nacht. Der Regen prasselte gegen die Fensterscheiben."
    );
  });

  it("extracts first paragraph when no heading is present in HTML", () => {
    const html = `
      <p>Dies ist der erste Satz des Kapitels ohne gesonderte Überschrift.</p>
      <p>Hier folgt weiterer Text.</p>
    `;
    const res = extractDocumentPreview(html);
    expect(res.heading).toBeNull();
    expect(res.firstParagraph).toBe(
      "Dies ist der erste Satz des Kapitels ohne gesonderte Überschrift."
    );
  });

  it("extracts heading and paragraph from Markdown", () => {
    const md = `# Der Aufbruch\n\nEr packte seine Sachen und trat vor die Tür.`;
    const res = extractDocumentPreview(md);
    expect(res.heading).toBe("Der Aufbruch");
    expect(res.firstParagraph).toBe("Er packte seine Sachen und trat vor die Tür.");
  });

  it("decodes HTML entities and handles empty paragraphs", () => {
    const html = `
      <p></p>
      <p>&nbsp;</p>
      <h2>&Uuml;ber den Wolken &amp; Sternen</h2>
      <p>&bdquo;Hallo Welt!&ldquo; &ndash; rief sie freudig.</p>
    `;
    const res = extractDocumentPreview(html);
    expect(res.heading).toBe("Über den Wolken & Sternen");
    expect(res.firstParagraph).toContain("Hallo Welt!");
  });
});
