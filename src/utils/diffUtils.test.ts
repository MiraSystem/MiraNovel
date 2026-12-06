import { describe, it, expect } from "vitest";
import { computeWordDiff } from "./diffUtils";

describe("diffUtils - computeWordDiff", () => {
  it("returns unchanged word for identical strings", () => {
    const text = "Dies ist ein unveränderter Text.";
    const diff = computeWordDiff(text, text);
    expect(diff).toEqual([{ value: text, type: "unchanged" }]);
  });

  it("handles empty texts correctly", () => {
    expect(computeWordDiff("", "")).toEqual([]);
    expect(computeWordDiff("", "Neuer Text")).toEqual([{ value: "Neuer Text", type: "added" }]);
    expect(computeWordDiff("Alter Text", "")).toEqual([{ value: "Alter Text", type: "removed" }]);
  });

  it("detects single word replacement in a sentence", () => {
    const oldText = "Der schnelle braune Fuchs springt über den Hund.";
    const newText = "Der schnelle rote Fuchs springt über den Hund.";
    const diff = computeWordDiff(oldText, newText);

    expect(diff.some((d) => d.type === "removed" && d.value.includes("braune"))).toBe(true);
    expect(diff.some((d) => d.type === "added" && d.value.includes("rote"))).toBe(true);
    expect(diff.some((d) => d.type === "unchanged" && d.value.includes("Der schnelle"))).toBe(true);
  });

  it("efficiently handles long texts (> 2000 words) with common prefix and suffix without truncation", () => {
    const longPrefix = "Wort ".repeat(1500);
    const longSuffix = " Ende".repeat(500);
    const oldText = `${longPrefix}ALT${longSuffix}`;
    const newText = `${longPrefix}NEU${longSuffix}`;

    const diff = computeWordDiff(oldText, newText);

    // Prefix and suffix are correctly identified as unchanged
    const prefixDiff = diff.find((d) => d.type === "unchanged" && d.value.startsWith("Wort "));
    expect(prefixDiff).toBeDefined();

    // The changed word is detected despite being past 1500 words
    const removedDiff = diff.find((d) => d.type === "removed" && d.value.includes("ALT"));
    const addedDiff = diff.find((d) => d.type === "added" && d.value.includes("NEU"));
    expect(removedDiff).toBeDefined();
    expect(addedDiff).toBeDefined();

    const suffixDiff = diff.find((d) => d.type === "unchanged" && d.value.includes("Ende"));
    expect(suffixDiff).toBeDefined();
  });
});
