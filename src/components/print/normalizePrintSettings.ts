import { DEFAULT_PRINT_SETTINGS, PrintSettings } from "../../types/print";

/**
 * Ergänzt fehlende Felder (z. B. aus alten gespeicherten Profilen) mit Standardwerten.
 * Ohne das stürzt die Vorschau ab, wenn ein altes Profil kein marginsMm enthält.
 */
export function normalizePrintSettings(raw: unknown): PrintSettings {
  const input = (raw && typeof raw === "object" ? raw : {}) as Partial<PrintSettings>;
  return {
    ...DEFAULT_PRINT_SETTINGS,
    ...input,
    marginsMm: { ...DEFAULT_PRINT_SETTINGS.marginsMm, ...(input.marginsMm ?? {}) },
  };
}
