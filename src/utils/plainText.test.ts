import { describe, it, expect } from "vitest";
import {
  plainTextToHtml,
  htmlToPlainText,
  normalizePlainText,
  decodeEntities,
  normalizeContentToHtml,
} from "./plainText";

describe("plainTextToHtml", () => {
  it("returns empty html for empty text", () => {
    expect(plainTextToHtml("")).toBe("");
  });

  it("keeps paragraphs separated", () => {
    expect(plainTextToHtml("Absatz 1\n\nAbsatz 2")).toBe("<p>Absatz 1</p><p>Absatz 2</p>");
  });

  it("turns single line breaks into hard breaks", () => {
    expect(plainTextToHtml("Zeile 1\nZeile 2")).toBe("<p>Zeile 1<br>Zeile 2</p>");
  });

  it("escapes html special characters", () => {
    expect(plainTextToHtml("5 < 10 & mehr")).toBe("<p>5 &lt; 10 &amp; mehr</p>");
  });

  it("normalizes windows line endings", () => {
    expect(plainTextToHtml("A\r\n\r\nB")).toBe("<p>A</p><p>B</p>");
  });

  it("keeps critic markup and markdown syntax as plain text", () => {
    expect(plainTextToHtml("{>>Kommentar<<}\n\n[[Die geheime Mission]]")).toBe(
      "<p>{&gt;&gt;Kommentar&lt;&lt;}</p><p>[[Die geheime Mission]]</p>"
    );
  });
});

describe("normalizeContentToHtml", () => {
  it("preserves existing HTML structure without escaping", () => {
    const html = "<h1>Kapitel 1</h1><p>Ein normaler Absatz mit <strong>fettem</strong> Text.</p><blockquote>Zitat</blockquote>";
    expect(normalizeContentToHtml(html)).toBe(html);
  });

  it("converts plain text to HTML paragraphs", () => {
    expect(normalizeContentToHtml("Absatz 1\n\nAbsatz 2")).toBe("<p>Absatz 1</p><p>Absatz 2</p>");
  });

  it("returns empty string for empty input", () => {
    expect(normalizeContentToHtml("")).toBe("");
  });
});

describe("htmlToPlainText", () => {
  it("returns empty text for empty html", () => {
    expect(htmlToPlainText("")).toBe("");
  });

  it("trennt Absaetze mit einer Leerzeile", () => {
    expect(htmlToPlainText("<p>Absatz 1</p><p>Absatz 2</p>")).toBe("Absatz 1\n\nAbsatz 2");
  });

  it("wandelt harte Zeilenumbrueche in Zeilenumbrueche", () => {
    expect(htmlToPlainText("<p>Zeile 1<br>Zeile 2</p>")).toBe("Zeile 1\nZeile 2");
  });

  it("entfernt Dekorationen der Editor-Erweiterungen, der Text bleibt", () => {
    expect(htmlToPlainText('<p>Ein <span class="repeated">Wort</span> hier</p>')).toBe("Ein Wort hier");
  });

  it("dekodiert HTML-Entities", () => {
    expect(htmlToPlainText("<p>5 &lt; 10 &amp; mehr</p>")).toBe("5 < 10 & mehr");
  });

  it("normalisiert windows line endings", () => {
    expect(htmlToPlainText("<p>A</p>\r\n<p>B</p>")).toBe("A\n\nB");
  });

  it("ist die Gegenrichtung zu plainTextToHtml", () => {
    const text = "Absatz 1\n\nZeile 1\nZeile 2";
    expect(htmlToPlainText(plainTextToHtml(text))).toBe(text);
  });

  it("liefert bei gleichem Inhalt denselben Wert - Tippen loest keinen Reset aus", () => {
    const editorHtml = "<p>Hallo Welt</p>";
    const target = plainTextToHtml("Hallo Welt");
    expect(htmlToPlainText(editorHtml)).toBe(htmlToPlainText(target));
  });

  it("erkennt unterschiedliche Inhalte", () => {
    const editorHtml = "<p>Kapitel 2</p>";
    const target = plainTextToHtml("Kapitel 1");
    expect(htmlToPlainText(editorHtml)).not.toBe(htmlToPlainText(target));
  });

  describe("Erweiterte Entity-Dekodierung & Typografie", () => {
    it("dekodiert typografische benannte Entities korrekt", () => {
      const html = "<p>&laquo;Guten Tag&raquo; &ndash; sagte er &hellip; &mdash; wirklich?</p>";
      expect(htmlToPlainText(html)).toBe("«Guten Tag» – sagte er … — wirklich?");
    });

    it("dekodiert numerische dezimale Entities", () => {
      // 8212 = Gedankenstrich —, 169 = ©
      expect(htmlToPlainText("<p>Gedankenstrich&#8212;Test &#169; 2026</p>")).toBe(
        "Gedankenstrich—Test © 2026"
      );
    });

    it("dekodiert hexadezimale Entities", () => {
      // 0x2014 = em-dash —, 0xA9 = ©
      expect(htmlToPlainText("<p>Hex&#x2014;Test &#xA9; 2026</p>")).toBe(
        "Hex—Test © 2026"
      );
    });

    it("dekodiert geschützte Leerzeichen &nbsp; als normales Leerzeichen", () => {
      expect(htmlToPlainText("<p>Wort1&nbsp;Wort2</p>")).toBe("Wort1 Wort2");
    });
  });

  describe("Unicode & Internationalisierung", () => {
    it("erhält Umlaute, Akzente und Sonderzeichen verlustfrei", () => {
      const text = "Überläufer, Größe, naïve façade, élève, señor";
      expect(htmlToPlainText(plainTextToHtml(text))).toBe(text);
    });

    it("erhält kyrillische, asiatische Schriftzeichen und Emojis", () => {
      const text = "Привет мир! こんにちは世界 📖 ✒️ ✨";
      expect(htmlToPlainText(plainTextToHtml(text))).toBe(text);
    });
  });

  describe("Verschachteltes HTML und leere Absätze", () => {
    it("extrahiert Text aus verschachtelten Inline-Elementen (strong, em, mark, a)", () => {
      const html =
        '<p>Ein <a href="#">Link</a> mit <strong>fettem <em>und kursivem</em></strong> Text.</p>';
      expect(htmlToPlainText(html)).toBe("Ein Link mit fettem und kursivem Text.");
    });

    it("behandelt Überschriften und Blockquotes strukturiert mit Absätzen", () => {
      const html =
        "<h1>Kapitel 1</h1><blockquote>Ein Zitat</blockquote><p>Normaler Absatz</p>";
      expect(htmlToPlainText(html)).toBe("Kapitel 1\n\nEin Zitat\n\nNormaler Absatz");
    });

    it("ignoriert leere Absätze und fasst mehrfache Leerzeilen sauber zusammen", () => {
      const html = "<p></p><p>Erster Absatz</p><p>&nbsp;</p><p></p><p>Zweiter Absatz</p>";
      expect(htmlToPlainText(html)).toBe("Erster Absatz\n\nZweiter Absatz");
    });

    it("formatiert Aufzählungslisten mit Aufzählungspunkten", () => {
      const html = "<ul><li>Erster Punkt</li><li>Zweiter Punkt</li></ul>";
      const result = htmlToPlainText(html);
      expect(result).toContain("Erster Punkt");
      expect(result).toContain("Zweiter Punkt");
    });
  });
});

describe("normalizePlainText", () => {
  it("fasst mehr als zwei Leerzeilen zusammen", () => {
    expect(normalizePlainText("A\n\n\n\nB")).toBe("A\n\nB");
  });

  it("entfernt Leerzeichen am Rand", () => {
    expect(normalizePlainText("  A  \n")).toBe("A");
  });
});

describe("decodeEntities", () => {
  it("dekodiert alle gängigen Entities einzeln", () => {
    expect(decodeEntities("&amp;")).toBe("&");
    expect(decodeEntities("&lt;")).toBe("<");
    expect(decodeEntities("&gt;")).toBe(">");
    expect(decodeEntities("&quot;")).toBe('"');
    expect(decodeEntities("&#39;")).toBe("'");
    expect(decodeEntities("&apos;")).toBe("'");
    expect(decodeEntities("&bull;")).toBe("•");
  });
});
