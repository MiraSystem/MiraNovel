import { useCallback, useState } from "react";
import { PrintSettings } from "../../types/print";
import { normalizePrintSettings } from "./normalizePrintSettings";

export interface CustomPrintProfile {
  id: string;
  name: string;
  settings: PrintSettings;
}

const STORAGE_KEY = "miranovel_custom_print_profiles";

function loadProfiles(): CustomPrintProfile[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is { id: string; name: string; settings: unknown } => !!p && typeof p.id === "string" && typeof p.name === "string")
      .map((p) => ({ id: p.id, name: p.name, settings: normalizePrintSettings(p.settings) }));
  } catch {
    return [];
  }
}

/** Eigene Druckprofile im localStorage. Gibt false zurück, wenn das Speichern fehlschlägt. */
export function usePrintProfiles() {
  const [profiles, setProfiles] = useState<CustomPrintProfile[]>(loadProfiles);

  const persist = useCallback((next: CustomPrintProfile[]): boolean => {
    setProfiles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Gleicher Name überschreibt das bestehende Profil statt ein Duplikat anzulegen. */
  const save = (name: string, settings: PrintSettings): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const existing = profiles.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
    const profile: CustomPrintProfile = { id: existing?.id ?? `prof_${Date.now()}`, name: trimmed, settings: { ...settings } };
    return persist(existing ? profiles.map((p) => (p.id === existing.id ? profile : p)) : [...profiles, profile]);
  };

  const remove = (id: string) => persist(profiles.filter((p) => p.id !== id));

  return { profiles, save, remove };
}
