# Hover-Infokarten für Figuren, Schauplätze und Weltenbau in MiraNovel

Nov 6, 2026 · Angepasst an die reale MiraNovel-Architektur (Tauri v2 + React 19 + TipTap 3 + Codex Container)

---

## 1. Überblick & Systemabgleich

### Ziel
Fährt die Maus im Manuskript-Editor über den Namen einer Figur, eines Ortes oder eines Codex-Eintrags, erscheint nach 250 ms eine kompakte, elegante Info-Karte mit den wichtigsten Profildaten. Verlässt die Maus den Namen, verschwindet die Karte automatisch nach einer kurzen Gnadenfrist (150 ms) oder sofort beim Weiterschreiben, Scrollen oder Drücken der Escape-Taste.

### Reale Architektur in MiraNovel (keine fiktive SQLite-Tabelle nötig!)
In der ursprünglichen Konzeptidee wurde von einer relationalen SQLite-Tabelle (`characters`, `places`, `book_id`) ausgegangen. **MiraNovel verfügt jedoch bereits über eine viel mächtigere und einheitlichere Architektur:**

1. **Codex-Dateisystem (`src-tauri/src/core/io/codex_io.rs`):**
   * Alle Entitäten (Figuren, Orte, Gegenstände, Fraktionen, Lore) liegen als Markdown-Dateien mit YAML-Frontmatter unter `{project_dir}/codex/{id}.md`.
   * Das Rust-Modell `CodexEntry` (`src-tauri/src/core/models/codex.rs`) besitzt **bereits standardmäßig**:
     - `id: String` (ULID)
     - `category: CodexCategory` (`character`, `location`, `item`, `faction`, `lore`, ...)
     - `name: String`
     - `aliases: Vec<String>` (**bereits vorhanden**, keine Migration erforderlich!)
     - `fields: HashMap<String, String>`
     - `dynamic_fields: Option<HashMap<String, serde_json::Value>>`
     - `tags: Vec<String>`
     - `body: String`
   * Der Tauri-Befehl `list_codex_entries(project_dir: String)` ist **bereits in `src-tauri/src/lib.rs` registriert**.
   * **Ergebnis:** Im Rust-Backend muss keine einzige neue Datenbanktabelle oder Migration erstellt werden.

2. **Single Source of Truth im Frontend (`src/utils/entityCentralStore.ts`):**
   * MiraNovel synchronisiert Binder-Knoten und Codex-Dateien reaktiv via `buildUnifiedEntities(binder.nodes, codexEntries)`.
   * In `App.tsx` steht diese Liste bereits zentral als `unifiedEntities: CodexEntry[]` zur Verfügung.
   * Jede Bearbeitung einer Figur oder eines Schauplatzes aktualisiert diese Liste automatisch und atomar.

3. **TipTap-Editor (`src/components/TipTapEditor.tsx` & `src/editor/extensions/`):**
   * TipTap v3 (`@tiptap/react`, `@tiptap/pm`) mit ProseMirror-Plugins.
   * Das Projekt besitzt bereits saubere Erweiterungen wie `SmartQuotesExtension`, `StyleAnalysisExtension` und `SpellCheckExtension`.
   * Wir binden `EntityHighlightExtension` nach exakt demselben Muster ein (`Extension.create`, `PluginKey`, DecorationSet Mapping).

4. **Karten-Positionierung & Design:**
   * `@floating-ui/react` (voll kompatibel mit React 19).
   * Tailwind CSS v4 & Lucide Icons passend zum bestehenden MiraNovel Dark/Light Mode.

---

## 2. Dateienübersicht

| Datei | Status | Zweck |
| :--- | :--- | :--- |
| `package.json` | Anpassen | `@floating-ui/react` als Abhängigkeit ergänzen |
| `src/types/settings.ts` | Anpassen | Option `entityHoverEnabled?: boolean` in `AppSettings` aufnehmen |
| `src/editor/extensions/entityHighlight.ts` | **Neu** | TipTap/ProseMirror-Extension: Erkennt Namen & Aliase, setzt Inline-Decorations |
| `src/components/editor/EntityHoverCard.tsx` | **Neu** | Schwebende Info-Karte via `@floating-ui/react` mit Portal |
| `src/components/editor/EntityCardContent.tsx` | **Neu** | Render-Komponente für Figuren-, Orts- und Lore-Eigenschaften |
| `src/hooks/useEntityHover.ts` | **Neu** | Maus-Interaktionslogik (250 ms Delay, 150 ms Grace-Period, Escape/Scroll/Type-Handling) |
| `src/components/TipTapEditor.tsx` | Anpassen | `EntityHighlightExtension` & `<EntityHoverCard />` integrieren |
| `src/components/EditorPane.tsx` | Anpassen | Weiterreichen der `codexEntries` an den Editor |
| `src/components/SplitEditorContainer.tsx` | Anpassen | Weiterreichen der `codexEntries` an die beiden Editor-Panes |
| `src/components/MainContentView.tsx` | Anpassen | `codexEntries` (bereits vorhanden) an `SplitEditorContainer` übergeben |
| `src/components/CompositionModeOverlay.tsx` | Anpassen | `codexEntries` auch im ablenkungsfreien Modus verfügbar machen |

---

## 3. Schritt-für-Schritt Implementierung

### Schritt 1: Floating UI installieren
Da React 19 und Vite 8 genutzt werden, installieren wir `@floating-ui/react`:

```bash
npm install @floating-ui/react
```

---

### Schritt 2: TipTap-Erweiterung `src/editor/extensions/entityHighlight.ts`

Die Erweiterung scannt den Text nach Entitätsnamen und deren Aliasen.
**Performance-Vorteil:** Durch ProseMirror `tr.mapping` wird das Dokument bei normalen Tastatureingaben **nicht** komplett neu geparst, sondern nur die Positionen verschoben. Ein voller Re-Scan erfolgt nur, wenn sich Entitäten ändern oder bei einer kurzen Entprellung.

```typescript
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import { CodexEntry } from "../../types/codex";

export interface EntityHighlightOptions {
  getEntities: () => CodexEntry[];
  getEnabled?: () => boolean;
}

interface EntityHighlightState {
  decorations: DecorationSet;
  matcher: { re: RegExp; lookup: Map<string, CodexEntry> } | null;
  version: number;
}

export const ENTITY_HIGHLIGHT_KEY = new PluginKey<EntityHighlightState>("entityHighlight");

function buildMatcher(entities: CodexEntry[]): { re: RegExp; lookup: Map<string, CodexEntry> } | null {
  const lookup = new Map<string, CodexEntry>();

  for (const e of entities) {
    if (!e.name || !e.name.trim()) continue;
    lookup.set(e.name.trim().toLowerCase(), e);

    if (Array.isArray(e.aliases)) {
      for (const alias of e.aliases) {
        if (alias && alias.trim() && alias.trim().length > 1) {
          lookup.set(alias.trim().toLowerCase(), e);
        }
      }
    }
  }

  if (lookup.size === 0) return null;

  // Längere Namen zuerst matchen ("Anna Berg" vor "Anna")
  const keys = Array.from(lookup.keys())
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  // Ganze Wörter via Unicode \p{L} inkl. deutscher Umlaute und optionalem Genitiv-s ("Annas")
  const pattern = `(?<![\\p{L}\\p{N}])(${keys.join("|")})s?(?![\\p{L}\\p{N}])`;
  const re = new RegExp(pattern, "gui");

  return { re, lookup };
}

function computeDecorations(doc: PMNode, matcher: { re: RegExp; lookup: Map<string, CodexEntry> } | null): DecorationSet {
  if (!matcher) return DecorationSet.empty;

  const decos: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;

    for (const match of node.text.matchAll(matcher.re)) {
      const matchedWord = match[1]?.toLowerCase();
      if (!matchedWord || match.index === undefined) continue;

      const entity = matcher.lookup.get(matchedWord);
      if (!entity) continue;

      const from = pos + match.index;
      const to = from + match[0].length;

      decos.push(
        Decoration.inline(from, to, {
          class: `entity-highlight entity-highlight--${entity.category}`,
          "data-entity-id": entity.id,
          "data-entity-category": entity.category,
        })
      );
    }
  });

  return DecorationSet.create(doc, decos);
}

export const EntityHighlightExtension = Extension.create<EntityHighlightOptions>({
  name: "entityHighlight",

  addOptions() {
    return {
      getEntities: () => [],
      getEnabled: () => true,
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;

    return [
      new Plugin<EntityHighlightState>({
        key: ENTITY_HIGHLIGHT_KEY,

        state: {
          init: (_, { doc }) => {
            if (!options.getEnabled?.()) {
              return { decorations: DecorationSet.empty, matcher: null, version: 0 };
            }
            const matcher = buildMatcher(options.getEntities());
            return {
              matcher,
              decorations: computeDecorations(doc, matcher),
              version: 0,
            };
          },

          apply(tr, prevState, _oldState, newState) {
            const meta = tr.getMeta(ENTITY_HIGHLIGHT_KEY);
            if (meta === "refresh" || tr.getMeta("settingsRefresh")) {
              if (!options.getEnabled?.()) {
                return { decorations: DecorationSet.empty, matcher: null, version: Date.now() };
              }
              const matcher = buildMatcher(options.getEntities());
              return {
                matcher,
                decorations: computeDecorations(newState.doc, matcher),
                version: Date.now(),
              };
            }

            if (!tr.docChanged) return prevState;

            // Während des Tippens Positionen effizient mappen
            return {
              ...prevState,
              decorations: prevState.decorations.map(tr.mapping, newState.doc),
            };
          },
        },

        props: {
          decorations(state) {
            return ENTITY_HIGHLIGHT_KEY.getState(state)?.decorations ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});
```

---

### Schritt 3: Maus- und Schließ-Hook `src/hooks/useEntityHover.ts`

Dieser Hook steuert:
1. **250 ms Öffnungsverzögerung:** Verhindert Flackern bei schnellen Mausbewegungen.
2. **Direktes Umschalten:** Wechselt die Maus zwischen zwei Namen, erscheint die neue Karte sofort (0 ms).
3. **150 ms Schließ-Gnadenfrist:** Erlaubt der Maus, vom Text direkt auf die Karte zu fahren (z. B. zum Scrollen langer Beschreibungen).
4. **Sofortiges Schließen:** Bei Tastatureingabe im Editor, beim Scrollen des Dokuments oder bei Taste `Escape`.

```typescript
import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";

const OPEN_DELAY = 250;
const CLOSE_DELAY = 150;

export interface HoverTarget {
  id: string;
  category: string;
  anchor: HTMLElement;
}

export function useEntityHover(editor: Editor | null, enabled: boolean = true) {
  const [hover, setHover] = useState<HoverTarget | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const cardEl = useRef<HTMLElement | null>(null);
  const isOpen = useRef(false);

  const clearTimers = useCallback(() => {
    if (openTimer.current) window.clearTimeout(openTimer.current);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  const close = useCallback(() => {
    clearTimers();
    isOpen.current = false;
    setHover(null);
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimer.current = window.setTimeout(close, CLOSE_DELAY);
  }, [clearTimers, close]);

  useEffect(() => {
    if (!editor || !enabled) return;
    const dom = editor.view.dom as HTMLElement;

    const onOver = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".entity-highlight");
      if (!el || !el.dataset.entityId) return;

      clearTimers();
      const delay = isOpen.current ? 0 : OPEN_DELAY;

      openTimer.current = window.setTimeout(() => {
        if (!el.isConnected) return;
        isOpen.current = true;
        setHover({
          id: el.dataset.entityId!,
          category: el.dataset.entityCategory || "character",
          anchor: el,
        });
      }, delay);
    };

    const onOut = (e: MouseEvent) => {
      const from = (e.target as HTMLElement).closest(".entity-highlight");
      if (!from) return;

      const to = e.relatedTarget as Node | null;
      if (to && (from.contains(to) || cardEl.current?.contains(to))) return;
      if (to instanceof Element && to.closest(".entity-highlight")) return;

      scheduleClose();
    };

    const onType = () => close();
    const onScroll = () => close();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    dom.addEventListener("mouseover", onOver);
    dom.addEventListener("mouseout", onOut);
    dom.addEventListener("keydown", onType);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("keydown", onEsc);

    return () => {
      dom.removeEventListener("mouseover", onOver);
      dom.removeEventListener("mouseout", onOut);
      dom.removeEventListener("keydown", onType);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("keydown", onEsc);
      clearTimers();
    };
  }, [editor, enabled, clearTimers, close, scheduleClose]);

  const cardHandlers = {
    onMouseEnter: () => clearTimers(),
    onMouseLeave: (e: React.MouseEvent) => {
      const to = e.relatedTarget;
      if (to instanceof Element && to.closest(".entity-highlight") === hover?.anchor) return;
      scheduleClose();
    },
  };

  const setCardEl = (node: HTMLElement | null) => {
    cardEl.current = node;
  };

  return { hover, cardHandlers, setCardEl, close };
}
```

---

### Schritt 4: UI-Karte `src/components/editor/EntityHoverCard.tsx`

```tsx
import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { useFloating, offset, flip, shift, autoUpdate } from "@floating-ui/react";
import type { Editor } from "@tiptap/react";
import { CodexEntry } from "../../types/codex";
import { useEntityHover } from "../../hooks/useEntityHover";
import { EntityCardContent } from "./EntityCardContent";

interface Props {
  editor: Editor | null;
  entities: CodexEntry[];
  enabled?: boolean;
}

export const EntityHoverCard: React.FC<Props> = ({ editor, entities, enabled = true }) => {
  const byId = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);
  const { hover, cardHandlers, setCardEl } = useEntityHover(editor, enabled);
  const entity = hover ? byId.get(hover.id) : undefined;

  const { refs, floatingStyles } = useFloating({
    open: Boolean(entity),
    strategy: "fixed",
    placement: "bottom-start",
    elements: { reference: hover?.anchor ?? null },
    middleware: [offset(6), flip(), shift({ padding: 10 })],
    whileElementsMounted: autoUpdate,
  });

  if (!entity || !hover) return null;

  return createPortal(
    <div
      ref={(node) => {
        refs.setFloating(node);
        setCardEl(node);
      }}
      style={floatingStyles}
      className="z-50 w-76 max-h-96 overflow-y-auto rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 text-slate-800 dark:text-slate-100 shadow-2xl transition-opacity animate-in fade-in duration-150 select-none text-sm"
      role="tooltip"
      {...cardHandlers}
    >
      <EntityCardContent entity={entity} />
    </div>,
    document.body
  );
};
```

---

### Schritt 5: Karten-Inhalt `src/components/editor/EntityCardContent.tsx`

Unterstützt MiraNovels echte Felder (Rolle, Alter, Ziel, Gefahr, Atmosphäre etc.) und Tailwind v4 mit passenden Farbakzenten:

```tsx
import React from "react";
import { CodexEntry } from "../../types/codex";
import { User, MapPin, Sparkles, Shield, Bookmark, Tag } from "lucide-react";

const CATEGORY_CONFIG: Record<
  string,
  { label: string; icon: React.ReactNode; badgeClass: string }
> = {
  character: {
    label: "Figur",
    icon: <User className="w-3.5 h-3.5" />,
    badgeClass: "bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 border-violet-200 dark:border-violet-800",
  },
  location: {
    label: "Schauplatz",
    icon: <MapPin className="w-3.5 h-3.5" />,
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  item: {
    label: "Gegenstand",
    icon: <Sparkles className="w-3.5 h-3.5" />,
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  faction: {
    label: "Fraktion",
    icon: <Shield className="w-3.5 h-3.5" />,
    badgeClass: "bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300 border-sky-200 dark:border-sky-800",
  },
  lore: {
    label: "Lore",
    icon: <Bookmark className="w-3.5 h-3.5" />,
    badgeClass: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
  },
};

export const EntityCardContent: React.FC<{ entity: CodexEntry }> = ({ entity }) => {
  const config = CATEGORY_CONFIG[entity.category] || {
    label: entity.category,
    icon: <Tag className="w-3.5 h-3.5" />,
    badgeClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
  };

  const fields = Object.entries(entity.fields || {}).filter(([_, val]) => val && String(val).trim().length > 0);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${config.badgeClass}`}>
          {config.icon}
          {config.label}
        </span>
        {entity.tags && entity.tags.length > 0 && (
          <span className="text-[11px] text-slate-400 truncate max-w-[120px]">
            {entity.tags.join(", ")}
          </span>
        )}
      </div>

      <div>
        <h4 className="text-base font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-snug">
          {entity.name}
        </h4>
        {entity.aliases && entity.aliases.length > 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-0.5">
            auch: {entity.aliases.join(", ")}
          </p>
        )}
      </div>

      {fields.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs mt-1">
          {fields.slice(0, 6).map(([key, value]) => (
            <React.Fragment key={key}>
              <dt className="font-semibold text-slate-400 dark:text-slate-500 capitalize">{key}:</dt>
              <dd className="text-slate-700 dark:text-slate-200 truncate">{String(value)}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}

      {entity.body && (
        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg mt-1 border border-slate-100 dark:border-slate-800/60 italic">
          {entity.body}
        </p>
      )}
    </div>
  );
};
```

---

### Schritt 6: CSS-Styling (`src/index.css` oder Tailwind-Klassen)

Dezente Unterstreichung im Manuskript-Editor, die das Schreiben nicht stört:

```css
/* Entitäts-Markierung im Manuskript */
.entity-highlight {
  cursor: help;
  border-bottom-width: 1.5px;
  border-bottom-style: dotted;
  border-radius: 2px;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.entity-highlight--character {
  border-bottom-color: rgba(139, 92, 246, 0.6); /* Violett */
}

.entity-highlight--location {
  border-bottom-color: rgba(16, 185, 129, 0.6); /* Smaragdgrün */
}

.entity-highlight--item {
  border-bottom-color: rgba(245, 158, 11, 0.6); /* Bernstein */
}

.entity-highlight--faction,
.entity-highlight--lore {
  border-bottom-color: rgba(14, 165, 233, 0.6); /* Cyan/Himmelblau */
}

.entity-highlight:hover {
  background-color: rgba(148, 163, 184, 0.18);
}
```

---

### Schritt 7: Einhängen in `TipTapEditor.tsx`

In `TipTapEditor.tsx` ergänzen wir:
1. Den Prop `codexEntries?: CodexEntry[]`
2. Die `EntityHighlightExtension` im `extensions`-Array von `useEditor`:
```tsx
EntityHighlightExtension.configure({
  getEntities: () => codexEntriesRef.current,
  getEnabled: () => settingsRef.current?.entityHoverEnabled ?? true,
}),
```
3. Den Dispatch bei Änderungen an `codexEntries`:
```tsx
useEffect(() => {
  if (editor && !editor.isDestroyed) {
    editor.view.dispatch(editor.state.tr.setMeta(ENTITY_HIGHLIGHT_KEY, "refresh"));
  }
}, [editor, codexEntries]);
```
4. Das Rendern von `<EntityHoverCard editor={editor} entities={codexEntries || []} enabled={settings?.entityHoverEnabled ?? true} />` direkt neben `EditorContent`.

---

## 4. Fazit & Vorteile dieser Anpassung

* **Zero Backend Overhead:** Verwendet 100% des bestehenden Codex-Dateisystems und die schon vorhandenen Tauri-Befehle.
* **Unterstützt alle Kategorien:** Nicht nur Figuren und Schauplätze, sondern sofort auch Gegenstände, Fraktionen und Lore.
* **ProseMirror Cleanliness:** Durch reine Inline-Decorations bleibt das gespeicherte HTML/Markdown des Manuskripts absolut sauber und frei von Fremd-Tags.
* **Performance-sicher:** Textänderungen während des Schreibens erfordern keinen Neuscan des gesamten Kapitels, sondern nutzen ProseMirror-Positions-Mapping.
