/**
 * compilePresets.ts
 *
 * Definitionen, Validierungen und Hilfsfunktionen für die Kompilierungs-Presets
 * und Pfadoperationen in MiraNovel.
 */

import { FileText, BookOpen, Smartphone, FileCode, LucideIcon } from "lucide-react";
import { CompilePreset, TargetFormat } from "../../types/compile";

export const PREVIEW_CHAPTER_COUNT = 3;
export const DEFAULT_SCENE_SEPARATOR = "* * *";

export interface PresetDefinition {
  id: CompilePreset;
  format: TargetFormat;
  titleKey: string;
  defaultTitle: string;
  descKey: string;
  defaultDesc: string;
  defaultExtension: string;
  allowedExtensions: string[];
  icon: LucideIcon;
  requiresLanguage?: boolean;
}

export interface CompileUiSettings {
  preset: CompilePreset;
  extension: string;
  exportDir: string;
  sceneSeparator: string;
  filterIncludedOnly: boolean;
  appendDate: boolean;
}

export const COMPILE_PRESETS: PresetDefinition[] = [
  {
    id: "normseite",
    format: "docx_normseite",
    titleKey: "compile.presets.normseiteTitle",
    defaultTitle: "Normseite Manuskript",
    descKey: "compile.presets.normseiteDesc",
    defaultDesc: "Verlagsnormseite: 30 Zeilen à 60 Anschläge, Courier 12 pt",
    defaultExtension: "docx",
    allowedExtensions: ["docx"],
    icon: FileText,
    requiresLanguage: false,
  },
  {
    id: "paperback_kdp",
    format: "typst_pdf",
    titleKey: "compile.presets.paperbackTitle",
    defaultTitle: "Taschenbuch (KDP / Print)",
    descKey: "compile.presets.paperbackDesc",
    defaultDesc: "Typst-Satz in Buchqualität, Spiegelränder, Kolumnentitel & Silbentrennung",
    defaultExtension: "pdf",
    allowedExtensions: ["pdf", "typ"],
    icon: BookOpen,
    requiresLanguage: false,
  },
  {
    id: "ebook_epub",
    format: "epub3",
    titleKey: "compile.presets.epubTitle",
    defaultTitle: "E-Book (EPUB 3)",
    descKey: "compile.presets.epubDesc",
    defaultDesc: "Reflowable E-Book für Tolino, Apple Books und Kindle KDP",
    defaultExtension: "epub",
    allowedExtensions: ["epub"],
    icon: Smartphone,
    requiresLanguage: true,
  },
  {
    id: "clean_markdown",
    format: "markdown",
    titleKey: "compile.presets.markdownTitle",
    defaultTitle: "Reines Markdown",
    descKey: "compile.presets.markdownDesc",
    defaultDesc: "Strukturierter Text mit Kapitelüberschriften und Szenentrennern",
    defaultExtension: "md",
    allowedExtensions: ["md", "txt"],
    icon: FileCode,
    requiresLanguage: false,
  },
  {
    id: "rtf_manuscript",
    format: "rtf",
    titleKey: "compile.presets.rtfTitle",
    defaultTitle: "RTF Manuskript",
    descKey: "compile.presets.rtfDesc",
    defaultDesc: "Rich Text Format für Normseiten und Redaktionsaustausch (Word, LibreOffice, Papyrus)",
    defaultExtension: "rtf",
    allowedExtensions: ["rtf"],
    icon: FileText,
    requiresLanguage: false,
  },
];

/**
 * Gibt den Anzeigen-Tag (Dateiendungen) für ein Preset zurück.
 */
export function getPresetTag(preset: PresetDefinition): string {
  return preset.allowedExtensions.map((ext) => `.${ext}`).join(" / ");
}

/**
 * Holt die Preset-Definition anhand ihrer ID.
 */
export function getPresetById(id: CompilePreset): PresetDefinition {
  return COMPILE_PRESETS.find((p) => p.id === id) || COMPILE_PRESETS[0];
}

/**
 * Prüft, ob ein gegebener Pfad absolut ist:
 * - Unix/Linux/macOS: beginnt mit `/`
 * - Windows: beginnt mit `C:\` oder `C:/` (Laufwerksbuchstabe)
 * - Windows-UNC: beginnt mit `\\`
 * Hinweis: `~` gilt als relativ.
 */
export function isAbsolutePath(dir: string): boolean {
  if (!dir || typeof dir !== "string") return false;
  const trimmed = dir.trim();
  if (trimmed.startsWith("/")) return true;
  if (/^[a-zA-Z]:[/\\]/.test(trimmed)) return true;
  if (/^\\\\[^\\]+/.test(trimmed) || trimmed.startsWith("\\\\")) return true;
  return false;
}

/**
 * Normalisiert ein Verzeichnis: entfernt abschließende Slashes/Backslashes,
 * lässt aber Root-Pfade wie `/` oder `C:\` / `C:/` intakt.
 */
export function normalizeDir(dir: string): string {
  if (!dir || typeof dir !== "string") return "";
  const trimmed = dir.trim();
  if (trimmed === "/" || trimmed === "\\") return trimmed;
  if (/^[a-zA-Z]:[/\\]$/.test(trimmed)) return trimmed;
  if (/^[a-zA-Z]:$/.test(trimmed)) return `${trimmed}\\`;
  return trimmed.replace(/[/\\]+$/, "");
}

/**
 * Verbindet ein Basisverzeichnis und einen Dateinamen mit dem passenden Trennzeichen.
 * Verwendet `\`, wenn das Verzeichnis Backslashes und keine Slashes enthält, sonst `/`.
 */
export function joinPath(dir: string, name: string): string {
  const norm = normalizeDir(dir);
  if (!norm) return name;
  const useBackslash = norm.includes("\\") && !norm.includes("/");
  const separator = useBackslash ? "\\" : "/";
  if (norm.endsWith("/") || norm.endsWith("\\")) {
    return `${norm}${name}`;
  }
  return `${norm}${separator}${name}`;
}

/**
 * Liefert das übergeordnete Verzeichnis eines Dateipfads (ohne Dateinamen).
 */
export function getParentDir(filePath: string): string {
  const trimmed = filePath.trim().replace(/[\\/]+$/, "");
  const separatorIndex = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (separatorIndex <= 0) return "";
  return trimmed.slice(0, separatorIndex);
}

export type ExportDirValidationError = "empty" | "relative" | "invalidChars" | null;

/**
 * Validiert das Export-Zielverzeichnis:
 * "empty" = leer
 * "relative" = relativer Pfad
 * "invalidChars" = ungültige Zeichen
 * null = gültig
 */
export function validateExportDir(dir: string): ExportDirValidationError {
  if (!dir || typeof dir !== "string" || !dir.trim()) {
    return "empty";
  }
  const trimmed = dir.trim();
  if (!isAbsolutePath(trimmed)) {
    return "relative";
  }

  let pathWithoutDrive = trimmed;
  if (/^[a-zA-Z]:/.test(trimmed)) {
    pathWithoutDrive = trimmed.substring(2);
  }

  // Doppelpunkte im weiteren Pfad, Zeichen wie < > " | ? * oder Steuerzeichen
  if (/[<>:"|?*\x00-\x1F]/.test(pathWithoutDrive)) {
    return "invalidChars";
  }

  return null;
}

/**
 * Kürzt einen String auf eine maximale Anzahl an UTF-8 Bytes, ohne
 * Multibyte-Grapheme mitten im Zeichen zu trennen.
 */
export function truncateUtf8Bytes(str: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  if (encoder.encode(str).length <= maxBytes) return str;

  let truncated = str;
  while (truncated.length > 0 && encoder.encode(truncated).length > maxBytes) {
    truncated = Array.from(truncated).slice(0, -1).join("");
  }
  return truncated;
}

const WINDOWS_RESERVED_NAMES = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

function protectWindowsReservedName(name: string): string {
  const dotIndex = name.indexOf(".");
  const base = dotIndex >= 0 ? name.substring(0, dotIndex) : name;
  const ext = dotIndex >= 0 ? name.substring(dotIndex) : "";
  if (WINDOWS_RESERVED_NAMES.test(base.trim())) {
    return `${base}_${ext}`;
  }
  return name;
}

export interface SanitizeFileNameOptions {
  replaceSpaces?: boolean;
}

/**
 * Bereinigt Dateinamen plattformübergreifend für Windows, macOS und Linux.
 * - Erhält Umlaute und internationale Schriftzeichen (NFC-Normalisierung)
 * - Schützt Windows-reservierte Gerätenamen (CON, PRN, etc.)
 * - Kürzt auf maximal 200 Bytes UTF-8 (Platz für Suffixe & Erweiterungen)
 */
export function sanitizeFileName(
  name: string,
  fallback = "Manuskript",
  options?: SanitizeFileNameOptions
): string {
  if (!name || typeof name !== "string") return fallback;
  const replaceSpaces = options?.replaceSpaces ?? true;

  let cleaned = name.normalize("NFC");
  cleaned = cleaned.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");

  if (replaceSpaces) {
    cleaned = cleaned.replace(/\s+/g, "_");
  } else {
    cleaned = cleaned.replace(/\s+/g, " ");
  }

  cleaned = cleaned.replace(/_+/g, "_");
  cleaned = cleaned.replace(/^[.\s_-]+|[.\s_-]+$/g, "");

  if (!cleaned) return fallback;

  cleaned = protectWindowsReservedName(cleaned);
  cleaned = truncateUtf8Bytes(cleaned, 200);

  return cleaned || fallback;
}

export interface BuildFileBaseNameOptions {
  appendDate?: boolean;
  replaceSpaces?: boolean;
  date?: Date;
}

/**
 * Baut den Basis-Dateinamen (ohne Erweiterung) mit optionalem Datumssuffix.
 */
export function buildFileBaseName(
  title: string,
  options?: BuildFileBaseNameOptions
): string {
  const sanitized = sanitizeFileName(title, "Manuskript", {
    replaceSpaces: options?.replaceSpaces,
  });

  if (!options?.appendDate) {
    return sanitized;
  }

  const d = options.date || new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  return `${sanitized}_${dateStr}`;
}

/**
 * Übersetzt rohe Backend- und Betriebssystemfehler (Rust/Tauri/OS) in verständliche
 * lokalisierte Meldungen.
 */
export function toErrorMessage(
  err: unknown,
  t: (key: any, defaultText?: any) => any,
  fallbackKey: string,
  fallback: string
): string {
  const rawMsg =
    err instanceof Error
      ? err.message
      : typeof err === "string"
      ? err
      : "";

  const lower = rawMsg.toLowerCase();

  // Keine Schreibrechte
  if (
    lower.includes("permission denied") ||
    /\bos error 13\b/i.test(lower) ||
    /\bos error 5\b/i.test(lower) ||
    lower.includes("access is denied") ||
    lower.includes("eacces")
  ) {
    return t("compile.errors.noPermission", "Keine Schreibrechte für den Zielordner.");
  }

  // Datei durch anderen Prozess gesperrt
  if (
    /\bos error 32\b/i.test(lower) ||
    lower.includes("being used by another process") ||
    lower.includes("ebusy")
  ) {
    return t(
      "compile.errors.fileLocked",
      "Die Zieldatei ist in einem anderen Programm geöffnet. Bitte dort schließen und erneut versuchen."
    );
  }

  // Auf dem Datenträger ist nicht genug Platz (vor os error 2 prüfen!)
  if (
    lower.includes("no space left") ||
    /\bos error 28\b/i.test(lower) ||
    /\bos error 112\b/i.test(lower) ||
    lower.includes("enospc")
  ) {
    return t("compile.errors.diskFull", "Auf dem Datenträger ist nicht genug Platz.");
  }

  // Zielordner nicht gefunden
  if (
    lower.includes("no such file or directory") ||
    /\bos error 2\b/i.test(lower) ||
    /\bos error 3\b/i.test(lower) ||
    lower.includes("enoent") ||
    lower.includes("cannot find the path")
  ) {
    return t("compile.errors.notFound", "Der Zielordner existiert nicht.");
  }

  if (rawMsg.trim()) {
    return rawMsg;
  }

  return t(fallbackKey, fallback);
}
