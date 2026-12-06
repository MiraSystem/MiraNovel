import { describe, it, expect } from "vitest";
import {
  COMPILE_PRESETS,
  getPresetById,
  sanitizeFileName,
  validateExportDir,
  normalizeDir,
  joinPath,
  buildFileBaseName,
  toErrorMessage,
  getPresetTag,
} from "./compilePresets";

describe("compilePresets", () => {
  it("provides all standard presets with correct extensions", () => {
    expect(COMPILE_PRESETS.length).toBe(5);
    const normseite = getPresetById("normseite");
    expect(normseite.format).toBe("docx_normseite");
    expect(normseite.defaultExtension).toBe("docx");
    expect(normseite.defaultDesc).toContain("Verlagsnormseite");

    const paperback = getPresetById("paperback_kdp");
    expect(paperback.format).toBe("typst_pdf");
    expect(paperback.defaultExtension).toBe("pdf");
    expect(paperback.allowedExtensions).toContain("pdf");
    expect(paperback.allowedExtensions).toContain("typ");
    expect(getPresetTag(paperback)).toBe(".pdf / .typ");

    const rtf = getPresetById("rtf_manuscript");
    expect(rtf.format).toBe("rtf");
    expect(rtf.defaultExtension).toBe("rtf");
    expect(rtf.allowedExtensions).toContain("rtf");
  });

  it("sanitizes filenames safely without destroying German umlauts and protects Windows reserved names", () => {
    expect(sanitizeFileName("Mein schönes Buch: Band 1")).toBe("Mein_schönes_Buch_Band_1");
    expect(sanitizeFileName("  Ärger über Öl   ")).toBe("Ärger_über_Öl");
    expect(sanitizeFileName("file/with\\bad?chars*and<more>|stuff")).toBe("file_with_bad_chars_and_more_stuff");
    expect(sanitizeFileName("")).toBe("Manuskript");
    expect(sanitizeFileName("   ___   ")).toBe("Manuskript");

    // Windows reservierte Namen
    expect(sanitizeFileName("CON")).toBe("CON_");
    expect(sanitizeFileName("aux")).toBe("aux_");
    expect(sanitizeFileName("prn")).toBe("prn_");
    expect(sanitizeFileName("nul")).toBe("nul_");
    expect(sanitizeFileName("com1")).toBe("com1_");
    expect(sanitizeFileName("lpt9")).toBe("lpt9_");

    // Optional ohne Ersetzung von Leerzeichen
    expect(sanitizeFileName("Mein Buch Band 1", "Manuskript", { replaceSpaces: false })).toBe("Mein Buch Band 1");
  });

  it("builds file base name with optional date", () => {
    const fixedDate = new Date("2026-10-24T12:00:00Z");
    expect(buildFileBaseName("Mein Roman")).toBe("Mein_Roman");
    expect(
      buildFileBaseName("Mein Roman", { appendDate: true, date: fixedDate })
    ).toBe("Mein_Roman_2026-10-24");
  });

  it("validates export directory correctly", () => {
    expect(validateExportDir("")).toBe("empty");
    expect(validateExportDir("   ")).toBe("empty");
    expect(validateExportDir("export")).toBe("relative");
    expect(validateExportDir("./export")).toBe("relative");
    expect(validateExportDir("~/export")).toBe("relative");

    expect(validateExportDir("/home/user/export")).toBeNull();
    expect(validateExportDir("C:\\Users\\Export")).toBeNull();
    expect(validateExportDir("D:/Projects/Novel")).toBeNull();
    expect(validateExportDir("\\\\server\\share\\export")).toBeNull();

    expect(validateExportDir("/home/user/exp*ort")).toBe("invalidChars");
    expect(validateExportDir("C:\\Users\\exp?ort")).toBe("invalidChars");
  });

  it("normalizes directories and joins paths correctly", () => {
    expect(normalizeDir("/home/user/export/")).toBe("/home/user/export");
    expect(normalizeDir("/")).toBe("/");
    expect(normalizeDir("C:\\")).toBe("C:\\");
    expect(normalizeDir("C:\\export\\")).toBe("C:\\export");

    expect(joinPath("/home/user", "roman.docx")).toBe("/home/user/roman.docx");
    expect(joinPath("C:\\Users\\Export", "roman.docx")).toBe("C:\\Users\\Export\\roman.docx");
  });

  it("translates raw backend error messages correctly", () => {
    const fakeT = (key: string, def?: string) => def || key;

    expect(
      toErrorMessage("Permission denied (os error 13)", fakeT, "fallbackKey", "Standardfehler")
    ).toBe("Keine Schreibrechte für den Zielordner.");

    expect(
      toErrorMessage("The process cannot access the file because it is being used by another process. (os error 32)", fakeT, "fallbackKey", "Standardfehler")
    ).toBe("Die Zieldatei ist in einem anderen Programm geöffnet. Bitte dort schließen und erneut versuchen.");

    expect(
      toErrorMessage("No such file or directory (os error 2)", fakeT, "fallbackKey", "Standardfehler")
    ).toBe("Der Zielordner existiert nicht.");

    expect(
      toErrorMessage("No space left on device (os error 28)", fakeT, "fallbackKey", "Standardfehler")
    ).toBe("Auf dem Datenträger ist nicht genug Platz.");

    expect(
      toErrorMessage("Ein unbekannter interner Fehler", fakeT, "fallbackKey", "Standardfehler")
    ).toBe("Ein unbekannter interner Fehler");
  });
});

