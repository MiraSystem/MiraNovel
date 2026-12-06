import { PrintPreset, PrintSettings } from "../types/print";

export function getPrintPresetSettings(preset: PrintPreset): Partial<PrintSettings> {
  switch (preset) {
    case "normseite":
      return {
        preset: "normseite",
        pageSize: "A4",
        fontFamily: "Courier Prime, Courier New, monospace",
        fontSizePt: 12,
        lineHeight: 1.5,
        marginsMm: { top: 30, bottom: 30, left: 30, right: 30, gutter: 0 },
        sceneBreak: "blank",
        chapterBreak: "always",
        headerRight: "{{author}} / {{title}} / S. {{page}}",
        duplexMode: false,
        lineNumbers: false,
      };
    case "proof":
      return {
        preset: "proof",
        pageSize: "A4",
        fontFamily: "Georgia, Garamond, serif",
        fontSizePt: 11,
        lineHeight: 2.0,
        marginsMm: { top: 25, bottom: 25, left: 25, right: 50, gutter: 0 },
        sceneBreak: "asterisks",
        chapterBreak: "always",
        headerRight: "Korrekturfahne — S. {{page}}",
        duplexMode: false,
        lineNumbers: true,
      };
    case "paperback":
      return {
        preset: "paperback",
        pageSize: "A5",
        fontFamily: "Garamond, Georgia, serif",
        fontSizePt: 10.5,
        lineHeight: 1.35,
        // Bei Duplex: links = Innenrand, rechts = Außenrand (wird auf linken Seiten gespiegelt).
        marginsMm: { top: 20, bottom: 22, left: 24, right: 18, gutter: 0 },
        sceneBreak: "asterisks",
        chapterBreak: "recto",
        headerCenter: "{{chapter}}",
        // Vorher blieb hier die Kopfzeile des zuletzt gewählten Presets stehen (z. B. "Korrekturfahne").
        headerRight: "{{page}}",
        duplexMode: true,
        lineNumbers: false,
      };
    case "compact":
      return {
        preset: "compact",
        pageSize: "A4",
        fontFamily: "system-ui, sans-serif",
        fontSizePt: 9.5,
        lineHeight: 1.2,
        marginsMm: { top: 14, bottom: 14, left: 14, right: 14, gutter: 0 },
        sceneBreak: "blank",
        chapterBreak: "continuous",
        headerRight: "{{title}} • S. {{page}}",
        duplexMode: false,
        lineNumbers: false,
      };
    default:
      return {};
  }
}
