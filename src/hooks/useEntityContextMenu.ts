import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { CodexEntry } from "../types/codex";
import type { EntityMenuItem } from "../components/editor/EntityContextMenu";

export interface UseEntityContextMenuOptions {
  /** Container des Editors, in dem Rechtsklicks abgefangen werden. */
  containerRef: RefObject<HTMLElement | null>;
  /** Liefert den aktuellen Codex für die Bekannt-Prüfung. */
  getEntries: () => CodexEntry[];
  /** Legt einen neuen Codex-Eintrag an. */
  onAddEntity?: (kind: "character" | "location", name: string) => void | Promise<void>;
  /** Öffnet einen bestehenden Codex-Eintrag. */
  onOpenEntity?: (entry: CodexEntry) => void;
  /** Schlägt das markierte oder geklickte Wort im Wörterbuch nach. */
  onLookupDictionary?: (word: string) => void;
}

export interface EntityContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  items: EntityMenuItem[];
  close: () => void;
}

const WORD_CHAR = /[\p{L}\p{M}\p{N}'’-]/u;
const EDGE_PUNCTUATION = /^[-'’]+|[-'’]+$/g;

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function findEntry(word: string, entries: CodexEntry[]): CodexEntry | null {
  const norm = normalize(word);
  if (!norm) return null;

  const matches = (candidate: string) => normalize(candidate) === norm;
  let found = entries.find(
    (entry) => matches(entry.name) || (entry.aliases ?? []).some((alias) => matches(alias))
  );
  if (found) return found;

  // Genitiv-/Plural-s: "Annas" -> "Anna"
  if (norm.endsWith("s") && norm.length > 2) {
    const base = norm.slice(0, -1);
    found = entries.find(
      (entry) =>
        normalize(entry.name) === base ||
        (entry.aliases ?? []).some((alias) => normalize(alias) === base)
    );
  }
  return found ?? null;
}

type PointDocument = Document & {
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

function caretRangeAt(x: number, y: number): Range | null {
  const doc = document as PointDocument;
  if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);

  const position = document.caretPositionFromPoint?.(x, y);
  if (!position) return null;
  const range = document.createRange();
  range.setStart(position.offsetNode, position.offset);
  range.setEnd(position.offsetNode, position.offset);
  return range;
}

interface WordHit {
  word: string;
  entry: CodexEntry | null;
  selectionText: string;
}

function getWordAtPoint(
  x: number,
  y: number,
  container: HTMLElement,
  entries: CodexEntry[]
): WordHit | null {
  const range = caretRangeAt(x, y);
  if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return null;
  if (!container.contains(range.startContainer)) return null;

  const text = range.startContainer.textContent ?? "";
  let start = range.startOffset;
  let end = range.startOffset;

  while (start > 0 && WORD_CHAR.test(text[start - 1])) start--;
  while (end < text.length && WORD_CHAR.test(text[end])) end++;

  const raw = text.slice(start, end);
  const word = raw.replace(EDGE_PUNCTUATION, "");
  if (!word) return null;

  return { word, entry: findEntry(word, entries), selectionText: "" };
}

async function copyText(text: string): Promise<void> {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Fallback für WebViews ohne Clipboard-API
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
  } finally {
    textarea.remove();
  }
}

/**
 * Fängt Rechtsklicks im Editor ab, ermittelt das Wort unter der Maus bzw. die
 * aktuelle Markierung und baut daraus ein dynamisches Kontextmenü.
 */
export function useEntityContextMenu({
  containerRef,
  getEntries,
  onAddEntity,
  onOpenEntity,
  onLookupDictionary,
}: UseEntityContextMenuOptions): EntityContextMenuState {
  const { t } = useTranslation();
  const optionsRef = useRef({ getEntries, onAddEntity, onOpenEntity, onLookupDictionary });
  optionsRef.current = { getEntries, onAddEntity, onOpenEntity, onLookupDictionary };

  const [state, setState] = useState<Omit<EntityContextMenuState, "close">>({
    isOpen: false,
    x: 0,
    y: 0,
    items: [],
  });

  const close = useCallback(() => {
    setState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleContextMenu = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest("input, textarea")) return;

      const entries = optionsRef.current.getEntries();
      let word = "";
      let entry: CodexEntry | null = null;
      let selectionText = "";

      const highlight = target?.closest?.(".entity-highlight") as HTMLElement | null;
      if (highlight && container.contains(highlight)) {
        word = (highlight.textContent ?? "").trim().replace(EDGE_PUNCTUATION, "");
        const id = highlight.getAttribute("data-entity-id");
        entry =
          (id ? entries.find((item) => item.id === id) : null) ?? findEntry(word, entries);
      }

      const selection = window.getSelection();
      if (!entry && selection && !selection.isCollapsed) {
        const selected = selection.toString().trim();
        const anchor = selection.anchorNode;
        if (selected && anchor && container.contains(anchor)) {
          selectionText = selected;
          word = selected.replace(/[\r\n]+/g, " ").replace(EDGE_PUNCTUATION, "");
          entry = findEntry(word, entries);
        }
      }

      if (!word && !selectionText) {
        const hit = getWordAtPoint(event.clientX, event.clientY, container, entries);
        if (hit) {
          word = hit.word;
          entry = hit.entry;
        }
      }

      if (!word && !selectionText) {
        close();
        return;
      }

      const items: EntityMenuItem[] = [];
      const addEntity = optionsRef.current.onAddEntity;

      if (entry) {
        if (entry.category === "location") {
          items.push({
            id: "open-entity",
            kind: "location",
            label: t("editor.contextMenu.openLocation", "Ort öffnen: {{name}}", {
              name: entry.name,
            }),
            onSelect: () => optionsRef.current.onOpenEntity?.(entry!),
          });
        } else if (entry.category === "character") {
          items.push({
            id: "open-entity",
            kind: "character",
            label: t("editor.contextMenu.openCharacter", "Charakter öffnen: {{name}}", {
              name: entry.name,
            }),
            onSelect: () => optionsRef.current.onOpenEntity?.(entry!),
          });
        } else {
          items.push({
            id: "open-entity",
            kind: "entry",
            label: t("editor.contextMenu.openEntry", "Eintrag öffnen: {{name}}", {
              name: entry.name,
            }),
            onSelect: () => optionsRef.current.onOpenEntity?.(entry!),
          });
        }
      } else if (word && addEntity) {
        items.push({
          id: "add-character",
          kind: "character",
          label: t(
            "editor.contextMenu.addCharacter",
            "„{{name}}“ als Charakter hinzufügen",
            { name: word }
          ),
          onSelect: () => optionsRef.current.onAddEntity?.("character", word),
        });
        items.push({
          id: "add-location",
          kind: "location",
          label: t("editor.contextMenu.addLocation", "„{{name}}“ als Ort hinzufügen", {
            name: word,
          }),
          onSelect: () => optionsRef.current.onAddEntity?.("location", word),
        });
      }

      const lookupWord = (selectionText || word).trim();
      if (lookupWord && optionsRef.current.onLookupDictionary) {
        items.push({
          id: "lookup-dictionary",
          kind: "dictionary",
          label: t("editor.contextMenu.lookupDictionary", "Im Wörterbuch nachschlagen"),
          separatorBefore: items.length > 0,
          onSelect: () => optionsRef.current.onLookupDictionary?.(lookupWord),
        });
      }

      const copyTarget = selectionText || word;
      if (copyTarget) {
        items.push({
          id: "copy",
          kind: "copy",
          label: t("editor.contextMenu.copy", "Kopieren"),
          separatorBefore: items.length > 0,
          onSelect: () => copyText(copyTarget),
        });
      }

      if (items.length === 0) {
        close();
        return;
      }

      event.preventDefault();
      setState({ isOpen: true, x: event.clientX, y: event.clientY, items });
    };

    const closeOnScroll = () => {
      setState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    };

    container.addEventListener("contextmenu", handleContextMenu);
    container.addEventListener("scroll", closeOnScroll, { capture: true, passive: true });

    return () => {
      container.removeEventListener("contextmenu", handleContextMenu);
      container.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [containerRef, close, t]);

  return { ...state, close };
}
