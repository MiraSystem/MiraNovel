import { Extension } from "@tiptap/core";
import { EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import type { CodexEntry } from "../../types/codex";

export interface EntityHighlightOptions {
  getEntries: () => CodexEntry[];
  getEnabled: () => boolean;
}

/** Für die Hover-Vorschau relevante Kategorien (erste Ausbaustufe: nur Figuren und Orte). */
export const ENTITY_HOVER_CATEGORIES = new Set(["character", "location"]);

/** Entprellung für den Re-Scan nach Textänderungen (ms). */
export const RESCAN_DEBOUNCE_MS = 200;

interface EntityHit {
  /** Stabile Entitäts-IDs; mehr als eine, wenn der Name mehreren Profilen zugeordnet ist. */
  ids: string[];
  displayName: string;
  category: string;
  categoryClass: string;
}

export interface Matcher {
  regex: RegExp;
  lookup: Map<string, EntityHit>;
}

interface HighlightState {
  decorations: DecorationSet;
}

export const ENTITY_HIGHLIGHT_KEY = new PluginKey<HighlightState>("entityHighlight");
export const ENTITY_RESCAN_META = "entityHighlightRescan";

/**
 * Einheitliche, locale-unabhängige Normalisierung: NFC, einfache Leerzeichen,
 * Kleinschreibung. Bewusst KEIN toLocaleLowerCase, um Sondernormalisierungen
 * (türkisches I, ...) zu vermeiden.
 */
export function normalizeEntityName(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toCategoryClass(category: string): string {
  const safe = category.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  return safe || "custom";
}

/**
 * Zerlegt einen normalisierten Namen in ein Regex-Muster, das pro Zeichen
 * sowohl die vorkomponierte (NFC) als die dekomponierte (NFD) Form akzeptiert
 * und zusätzlich kombinierende Zeichen toleriert. Die Originalpositionen im
 * Dokument bleiben erhalten, weil weiterhin gegen den unveränderten Text
 * gematcht wird.
 */
function nameToPattern(name: string): string {
  return Array.from(name.normalize("NFC"))
    .map((ch) => {
      const nfc = escapeRegExp(ch);
      const nfd = ch.normalize("NFD");
      const piece = nfd === ch ? nfc : `(?:${nfc}|${escapeRegExp(nfd)})`;
      return /\p{L}/u.test(ch) ? `${piece}[\\p{M}]*?` : piece;
    })
    .join("");
}

/**
 * Baut aus Figuren und Orten einen Namensindex (Hauptnamen + Aliase).
 * Doppelte Namen innerhalb derselben Entität werden ignoriert; Namen, die auf
 * mehrere Entitäten zeigen, führen zu einem Kandidaten-Treffer statt zu einer
 * stillschweigenden Überschreibung.
 */
export function compileEntityMatcher(entries: CodexEntry[]): Matcher | null {
  const lookup = new Map<string, EntityHit>();

  for (const entry of entries) {
    if (!entry?.id || !entry?.name) continue;
    if (!ENTITY_HOVER_CATEGORIES.has(String(entry.category).toLowerCase())) continue;

    const seenInEntry = new Set<string>();
    const names = [entry.name, ...(entry.aliases ?? [])];

    for (const rawName of names) {
      const name = rawName?.trim();
      if (!name) continue;
      const key = normalizeEntityName(name);
      if (key.length < 2 || seenInEntry.has(key)) continue;
      seenInEntry.add(key);

      const existing = lookup.get(key);
      if (existing) {
        if (!existing.ids.includes(entry.id)) existing.ids.push(entry.id);
        continue;
      }
      lookup.set(key, {
        ids: [entry.id],
        displayName: name,
        category: entry.category || "custom",
        categoryClass: toCategoryClass(entry.category || "custom"),
      });
    }
  }

  if (lookup.size === 0) return null;

  // Längere Namen zuerst, damit "Anna Berg" vor "Anna" gewinnt.
  const keys = Array.from(lookup.keys()).sort((a, b) => b.length - a.length);
  const alternation = keys.map(nameToPattern).join("|");
  const regex = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}])(${alternation})(?![\\p{L}\\p{M}\\p{N}])`,
    "giu"
  );

  return { regex, lookup };
}

interface Segment {
  /** Startindex im zusammengesetzten Blocktext. */
  strStart: number;
  /** Dokumentposition des ersten Zeichens dieses Knotens. */
  docStart: number;
  len: number;
}

/**
 * Fügt den zusammenhängenden Text eines Textblocks über Formatierungsgrenzen
 * (fett/kursiv) hinweg zusammen. Nicht-textuelle Inline-Objekte (Hartbrüche,
 * Bilder) werden als Sentinel-Zeichen eingesetzt, damit keine Treffer über sie
 * hinweglaufen.
 */
function collectBlockText(
  block: PMNode,
  contentStart: number
): { text: string; segments: Segment[] } {
  let text = "";
  const segments: Segment[] = [];
  let cursor = contentStart;

  block.forEach((child) => {
    if (child.isText && child.text) {
      segments.push({ strStart: text.length, docStart: cursor, len: child.text.length });
      text += child.text;
    } else {
      segments.push({ strStart: text.length, docStart: cursor, len: 1 });
      text += "\u0000";
    }
    cursor += child.nodeSize;
  });

  return { text, segments };
}

function posAtDoc(segments: Segment[], strPos: number): number {
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i];
    if (strPos >= s.strStart) return s.docStart + (strPos - s.strStart);
  }
  return 0;
}

function scanBlock(
  block: PMNode,
  blockPos: number,
  matcher: Matcher,
  decorations: Decoration[]
): void {
  const { text, segments } = collectBlockText(block, blockPos + 1);
  if (!text) return;

  matcher.regex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = matcher.regex.exec(text)) !== null) {
    const raw = match[0];
    if (!raw) {
      matcher.regex.lastIndex += 1;
      continue;
    }
    const hit = matcher.lookup.get(normalizeEntityName(raw));
    if (!hit) continue;

    const from = posAtDoc(segments, match.index);
    const to = posAtDoc(segments, match.index + raw.length);
    if (to <= from) continue;

    decorations.push(
      Decoration.inline(from, to, {
        class: `entity-highlight entity-highlight--${hit.categoryClass}`,
        "data-entity-id": hit.ids[0],
        "data-entity-ids": hit.ids.join("|"),
        "data-entity-category": hit.category,
      })
    );
  }
}

/** Scannt den gesamten Dokumenttext, blockweise über Formatierungsgrenzen hinweg. */
export function computeEntityDecorations(
  state: EditorState,
  options: EntityHighlightOptions
): DecorationSet {
  if (!options.getEnabled()) return DecorationSet.empty;

  const matcher = compileEntityMatcher(options.getEntries());
  if (!matcher) return DecorationSet.empty;

  const decorations: Decoration[] = [];
  state.doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    scanBlock(node, pos, matcher, decorations);
    return false;
  });

  if (decorations.length === 0) return DecorationSet.empty;
  decorations.sort((a, b) => a.from - b.from);
  return DecorationSet.create(state.doc, decorations);
}

export function createEntityHighlightPlugin(options: EntityHighlightOptions): Plugin<HighlightState> {
  return new Plugin<HighlightState>({
    key: ENTITY_HIGHLIGHT_KEY,
    state: {
      init: (_, state) => ({
        decorations: computeEntityDecorations(state, options),
      }),
      apply: (tr, prev, _oldState, newState) => {
        const meta = tr.getMeta(ENTITY_HIGHLIGHT_KEY);
        const refreshRequested =
          meta === "refresh" ||
          meta === ENTITY_RESCAN_META ||
          Boolean(tr.getMeta("settingsRefresh")) ||
          Boolean(tr.getMeta("entityRefresh"));

        if (refreshRequested) {
          return { decorations: computeEntityDecorations(newState, options) };
        }

        if (!tr.docChanged) {
          return prev;
        }

        // Während des Tippens nur Positionen mitführen; der aktualisierte
        // Text wird entprellt über die View neu gescannt (kein Scan pro Tastenanschlag).
        return { decorations: prev.decorations.map(tr.mapping, tr.doc) };
      },
    },
    props: {
      decorations: (state) =>
        ENTITY_HIGHLIGHT_KEY.getState(state)?.decorations ?? DecorationSet.empty,
    },
    view: () => {
      let timer: ReturnType<typeof setTimeout> | null = null;

      const cancel = () => {
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
      };

      return {
        update(view, prevState) {
          if (view.state.doc.eq(prevState.doc)) return;
          cancel();
          // Veraltete geplante Scans werden verworfen; der nächste Scan
          // sieht immer den aktuellsten Dokumentstand.
          timer = setTimeout(() => {
            timer = null;
            if (view.isDestroyed) return;
            view.dispatch(view.state.tr.setMeta(ENTITY_HIGHLIGHT_KEY, ENTITY_RESCAN_META));
          }, RESCAN_DEBOUNCE_MS);
        },
        destroy() {
          cancel();
        },
      };
    },
  });
}

export const EntityHighlightExtension = Extension.create<EntityHighlightOptions>({
  name: "entityHighlight",

  addOptions() {
    return {
      getEntries: () => [],
      getEnabled: () => true,
    };
  },

  addProseMirrorPlugins() {
    return [createEntityHighlightPlugin(this.options)];
  },
});
