import { describe, it, expect } from "vitest";
import { computeTextMetrics } from "./textMetrics";

describe("computeTextMetrics", () => {
  it("counts words and characters accurately for plain text", () => {
    const text = "Hallo Welt, dies ist ein Test.";
    const metrics = computeTextMetrics(text);
    expect(metrics.words).toBe(6);
    expect(metrics.chars).toBe(text.length);
  });

  it("ignores HTML tags and attributes in counting", () => {
    const html = "<p>Hallo <strong>Welt</strong>, dies <em>ist</em> ein Test.</p>";
    const metrics = computeTextMetrics(html);
    expect(metrics.words).toBe(6);
    expect(metrics.chars).toBe("Hallo Welt, dies ist ein Test.".length);
  });

  it("handles empty or whitespace strings", () => {
    expect(computeTextMetrics("")).toEqual({ words: 0, chars: 0 });
    expect(computeTextMetrics("   \n\n\t  ")).toEqual({ words: 0, chars: 0 });
    expect(computeTextMetrics("<p></p><p>  <br> </p>")).toEqual({ words: 0, chars: 0 });
  });

  it("handles multiple paragraphs and line breaks without phantom words", () => {
    const html = "<p>Erster Absatz.</p><p>Zweiter Absatz mit mehr Worten.</p>";
    const metrics = computeTextMetrics(html);
    expect(metrics.words).toBe(7);
  });

  it("handles empty tags, &nbsp;, nested tags, plain text and mixed content", () => {
    expect(computeTextMetrics("<p></p>")).toEqual({ words: 0, chars: 0 });
    expect(computeTextMetrics("<p>Wort1&nbsp;Wort2</p>").words).toBe(2);
    expect(computeTextMetrics("<div><span><strong>Tief verschachtelt</strong></span></div>").words).toBe(2);
    expect(computeTextMetrics("Reiner Text ohne Tags").words).toBe(4);
    expect(computeTextMetrics("<p>Start</p>\nMitte\n<div>Ende</div>").words).toBe(3);
  });
});
