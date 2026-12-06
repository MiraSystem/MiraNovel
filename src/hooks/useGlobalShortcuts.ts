import { useEffect } from "react";

export type ShortcutAction =
  | "save"
  | "commandCenter"
  | "print"
  | "compile"
  | "search"
  | "snapshot";

export interface ShortcutHandlers {
  onToggleCompile?: () => void;
  onToggleSearch?: () => void;
  onToggleSnapshot?: () => void;
  onToggleCommandCenter?: () => void;
  onSave?: () => void;
  onTogglePrint?: () => void;
  /** Optionale benutzerdefinierte Tastenkombinationen, z.B. { save: "Mod-s", commandCenter: "Mod-k" } */
  customShortcuts?: Partial<Record<ShortcutAction, string>>;
}

const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  save: "Mod-s",
  commandCenter: "Mod-k",
  print: "Mod-p",
  compile: "Mod-Shift-e",
  search: "Mod-Shift-f",
  snapshot: "Mod-5",
};

/**
 * Überprüft, ob ein KeyboardEvent mit einer Tasten-Spezifikation (z.B. "Mod-Shift-e") übereinstimmt.
 */
function matchesShortcut(e: KeyboardEvent, pattern: string): boolean {
  const parts = pattern.split(/[-+]/).map((p) => p.trim().toLowerCase());
  const isCmdOrCtrl = e.ctrlKey || e.metaKey;

  const needsMod = parts.includes("mod") || parts.includes("cmd") || parts.includes("ctrl");
  const needsShift = parts.includes("shift");
  const needsAlt = parts.includes("alt");

  if (needsMod !== isCmdOrCtrl) return false;
  if (needsShift !== e.shiftKey) return false;
  if (needsAlt !== e.altKey) return false;

  const keyPart = parts.find((p) => !["mod", "cmd", "ctrl", "shift", "alt"].includes(p));
  if (!keyPart) return false;

  return e.key.toLowerCase() === keyPart;
}

export function useGlobalShortcuts({
  onToggleCompile,
  onToggleSearch,
  onToggleSnapshot,
  onToggleCommandCenter,
  onSave,
  onTogglePrint,
  customShortcuts,
}: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          (target.isContentEditable && !target.classList.contains("ProseMirror")));

      const getPattern = (action: ShortcutAction) =>
        customShortcuts?.[action] || DEFAULT_SHORTCUTS[action];

      // 1. Speichern (Mod-S): Auch in Eingabefeldern abfangen
      if (matchesShortcut(e, getPattern("save"))) {
        if (onSave) {
          e.preventDefault();
          onSave();
        }
        return;
      }

      // 2. Befehlszentrale (Mod-K): Global verfügbar
      if (matchesShortcut(e, getPattern("commandCenter"))) {
        if (onToggleCommandCenter) {
          e.preventDefault();
          onToggleCommandCenter();
        }
        return;
      }

      // 3. Drucken (Mod-P)
      if (matchesShortcut(e, getPattern("print"))) {
        if (onTogglePrint) {
          e.preventDefault();
          onTogglePrint();
        }
        return;
      }

      // 4. Kompilieren (Mod-Shift-E)
      if (matchesShortcut(e, getPattern("compile"))) {
        if (onToggleCompile) {
          e.preventDefault();
          onToggleCompile();
        }
        return;
      }

      // 5. Volltextsuche (Mod-Shift-F)
      if (matchesShortcut(e, getPattern("search"))) {
        if (onToggleSearch) {
          e.preventDefault();
          onToggleSearch();
        }
        return;
      }

      // 6. Snapshot erstellen (Mod-5): In einfachen Eingabefeldern ignorieren, um Tippen nicht zu stören
      if (!isInput && matchesShortcut(e, getPattern("snapshot"))) {
        if (onToggleSnapshot) {
          e.preventDefault();
          onToggleSnapshot();
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    onToggleCompile,
    onToggleSearch,
    onToggleSnapshot,
    onToggleCommandCenter,
    onSave,
    onTogglePrint,
    customShortcuts,
  ]);
}
