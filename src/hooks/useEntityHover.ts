import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import type { CodexEntry } from "../types/codex";
import { createHoverScheduler } from "./hoverScheduler";

export interface EntityHoverTargetInfo {
  /** Alle Kandidaten-IDs dieses Treffers (mehr als eine bei mehrdeutigen Namen). */
  ids: string[];
  element: HTMLElement;
}

export interface UseEntityHoverOptions {
  /** Container des Editors, an dem die Ereignisse delegiert werden. */
  containerRef: RefObject<HTMLElement | null>;
  /** Deaktiviert Markierungen und Karten vollständig (Einstellungs-Toggle). */
  enabled?: boolean;
  /** Optional: loest die getroffenen IDs gegen die Codex-Eintrage auf. */
  getEntries?: () => CodexEntry[];
  /** Verzoegerung bis zum Oeffnen (Standard: 250 ms). */
  openDelayMs?: number;
  /** Gnadenfrist zum Schliessen (Standard: 150 ms). */
  closeDelayMs?: number;
}

export interface EntityHoverResult {
  /** Aktuell angezeigter Eintrag: eindeutiger Treffer oder ausgewaehlter Kandidat. */
  hoveredEntry: CodexEntry | null;
  /** Alle Kandidaten, falls der Name zu mehreren Profilen gehoert. */
  candidates: CodexEntry[];
  /** true, solange die Auswahl zwischen mehreren Kandidaten offen ist. */
  needsChoice: boolean;
  /** Kandidat auswaehlen; das Profil erscheint in derselben Karte. */
  selectCandidate: (id: string) => void;
  /** Bildschirmposition des ueberfahrenen Namens fuer Floating UI. */
  anchorRect: DOMRect | null;
  isOpen: boolean;
  /** Schliesst die Karte sofort. */
  close: () => void;
  /** Muss an onMouseEnter der Karte gebunden werden. */
  handleCardMouseEnter: () => void;
  /** Muss an onMouseLeave der Karte gebunden werden. */
  handleCardMouseLeave: () => void;
}

const HIGHLIGHT_SELECTOR = ".entity-highlight";
export const ENTITY_HOVER_CARD_SELECTOR = ".entity-hover-card";

function splitIds(element: HTMLElement): string[] {
  const multi = element.getAttribute("data-entity-ids");
  if (multi) {
    const ids = multi.split("|").map((id) => id.trim()).filter(Boolean);
    if (ids.length > 0) return ids;
  }
  const single = element.getAttribute("data-entity-id");
  return single ? [single] : [];
}

function selectionOverlaps(container: HTMLElement, element: HTMLElement): boolean {
  const selection = window.getSelection?.();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
  if (!container.contains(selection.anchorNode)) return false;
  try {
    const range = selection.getRangeAt(0);
    return range.intersectsNode(element);
  } catch {
    return false;
  }
}

/**
 * Steuert das Oeffnen/Schliessen der Hover-Infokarten ueber Event-Delegation.
 * Die Zeitlogik lebt im testbaren hoverScheduler; dieser Hook verdrahtet ihn
 * mit den DOM-Ereignissen und dem React-Zustand. Jede Editorinstanz erhaelt
 * ihren eigenen Zustand.
 */
export function useEntityHover({
  containerRef,
  enabled = true,
  getEntries,
  openDelayMs = 250,
  closeDelayMs = 150,
}: UseEntityHoverOptions): EntityHoverResult {
  const [target, setTarget] = useState<{ ids: string[]; anchorRect: DOMRect } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const schedulerRef = useRef<ReturnType<typeof createHoverScheduler<EntityHoverTargetInfo>> | null>(null);

  const scheduler = useMemo(
    () =>
      createHoverScheduler<EntityHoverTargetInfo>({
        openDelayMs,
        closeDelayMs,
        isSameTarget: (a, b) =>
          a.element === b.element && a.ids.join("|") === b.ids.join("|"),
        onOpen: ({ ids, element }) => {
          setSelectedId(null);
          setTarget({ ids, anchorRect: element.getBoundingClientRect() });
        },
        onClose: () => {
          setSelectedId(null);
          setTarget(null);
        },
      }),
    [openDelayMs, closeDelayMs]
  );
  schedulerRef.current = scheduler;

  const close = useCallback(() => {
    schedulerRef.current?.forceClose();
  }, []);

  const handleCardMouseEnter = useCallback(() => {
    schedulerRef.current?.onCardEnter();
  }, []);

  const handleCardMouseLeave = useCallback(() => {
    schedulerRef.current?.onCardLeave();
  }, []);

  useEffect(() => {
    const activeScheduler = schedulerRef.current;
    if (!enabled) {
      activeScheduler?.forceClose();
      return;
    }
    if (!activeScheduler) return;

    const container = containerRef.current;
    if (!container) return;

    const handleMouseOver = (event: MouseEvent) => {
      // Wahrend Ziehen mit gedueckter Maustaste keine Vorschau ausloesen.
      if (event.buttons !== 0) return;
      const element = (event.target as Element | null)?.closest?.(HIGHLIGHT_SELECTOR);
      if (!(element instanceof HTMLElement)) return;
      if (!container.contains(element)) return;

      const ids = splitIds(element);
      if (ids.length === 0) return;

      if (selectionOverlaps(container, element)) return;
      activeScheduler.onHitEnter({ ids, element });
    };

    const handleMouseOut = (event: MouseEvent) => {
      const element = (event.target as Element | null)?.closest?.(HIGHLIGHT_SELECTOR);
      if (!(element instanceof HTMLElement)) return;

      const related = event.relatedTarget as Node | null;
      if (related && element.contains(related)) return;

      activeScheduler.onHitLeave();
    };

    // Maustaste im Editor druecken (Auswahl/Drag) unterbricht jede Vorschau.
    const handleMouseDown = () => activeScheduler.forceClose();
    const handleActivity = () => activeScheduler.forceClose();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") activeScheduler.forceClose();
    };

    const handleWindowScroll = (event: Event) => {
      const source = event.target as Node | null;
      if (!source || source === document) return;
      // Scrollen innerhalb der Karte darf sie nicht schliessen.
      if (source instanceof Element && source.closest?.(ENTITY_HOVER_CARD_SELECTOR)) return;
      if (container.contains(source)) return; // wird ueber den Container-Listener geschlossen
      // Ein Container ausserhalb des Editors verschiebt den Anker.
      activeScheduler.forceClose();
    };

    container.addEventListener("mouseover", handleMouseOver);
    container.addEventListener("mouseout", handleMouseOut);
    container.addEventListener("mousedown", handleMouseDown);
    container.addEventListener("keydown", handleActivity);
    container.addEventListener("compositionstart", handleActivity);
    container.addEventListener("paste", handleActivity);
    container.addEventListener("scroll", handleActivity, { capture: true, passive: true });
    window.addEventListener("scroll", handleWindowScroll, { capture: true, passive: true });
    window.addEventListener("keydown", handleEscape);

    return () => {
      container.removeEventListener("mouseover", handleMouseOver);
      container.removeEventListener("mouseout", handleMouseOut);
      container.removeEventListener("mousedown", handleMouseDown);
      container.removeEventListener("keydown", handleActivity);
      container.removeEventListener("compositionstart", handleActivity);
      container.removeEventListener("paste", handleActivity);
      container.removeEventListener("scroll", handleActivity, true);
      window.removeEventListener("scroll", handleWindowScroll, true);
      window.removeEventListener("keydown", handleEscape);
      activeScheduler.destroy();
    };
  }, [containerRef, enabled, scheduler]);

  const entries = getEntries ? getEntries() : [];

  const candidates = useMemo(() => {
    if (!target) return [];
    return target.ids
      .map((id) => entries.find((entry) => entry.id === id))
      .filter((entry): entry is CodexEntry => Boolean(entry));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, entries]);

  // Angezeigte Entitaet geloescht oder Index ohne Treffer: Karte schliessen.
  useEffect(() => {
    if (target !== null && candidates.length === 0) close();
  }, [target, candidates.length, close]);

  const hoveredEntry =
    candidates.length === 0
      ? null
      : candidates.length === 1
        ? candidates[0]
        : candidates.find((entry) => entry.id === selectedId) ?? null;

  return {
    hoveredEntry,
    candidates,
    needsChoice: candidates.length > 1 && selectedId === null,
    selectCandidate: (id: string) => {
      if (candidates.some((entry) => entry.id === id)) setSelectedId(id);
    },
    anchorRect: target?.anchorRect ?? null,
    isOpen: target !== null,
    close,
    handleCardMouseEnter,
    handleCardMouseLeave,
  };
}
