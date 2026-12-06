# Dynamisches Kontextmenü in Tauri

Nov 6, 2026 · @Kemal

## Ziel und Überblick

Du ersetzt das Rechtsklick-Menü des Betriebssystems durch ein eigenes HTML-Menü, das bei jedem Klick neu gebaut wird. Klickst du auf ein Wort wie „Anna“, bietet es „Als Charakter hinzufügen“ und „Als Ort hinzufügen“ an; ist das Wort schon bekannt, stattdessen „Charakter öffnen“ bzw. „Ort öffnen“.

So läuft ein Rechtsklick ab:

1. Das Frontend fängt das `contextmenu`-Event ab und unterdrückt das Standardmenü.
2. Es ermittelt das Wort unter der Maus oder die aktuelle Markierung.
3. Es prüft, ob das Wort schon als Charakter oder Ort bekannt ist.
4. Es baut die passenden Einträge und zeigt das Menü an der Mausposition.
5. Ein Klick auf einen Eintrag ruft per `invoke` einen Rust-Command auf, der speichert.
6. Das Frontend markiert das Wort im Text, damit es ab jetzt erkannt wird.

## Voraussetzungen

Die Anleitung geht von Tauri v2 aus. Mit wry direkt oder Dioxus funktioniert der JS-Teil genauso, nur der Aufruf nach Rust sieht anders aus.

- Ein Tauri-v2-Projekt mit HTML/JS-Frontend (Vanilla, React, Svelte – egal).
- In `src-tauri/tauri.conf.json` unter `app` den Eintrag `"withGlobalTauri": true`, damit `window.__TAURI__` verfügbar ist. Alternativ `import { invoke } from '@tauri-apps/api/core'`.
- Der Text, in dem geklickt wird, liegt als normaler DOM-Text vor (z. B. `contenteditable` oder gerendertes HTML). Bei Editor-Libraries wie TipTap oder CodeMirror siehe Stolperfallen.

Dateien, die du anfasst:

| Datei | Inhalt |
| --- | --- |
| `index.html` | Menü-Container |
| `src/style.css` | Menü-Styles |
| `src/contextmenu.js` | Wort-Erkennung, Menü-Logik |
| `src-tauri/src/lib.rs` | Rust-Commands |

## Schritt 1: HTML und CSS fürs Menü

Das Menü ist ein leerer Container; die Einträge kommen später per JS rein. Setz ihn ans Ende von `<body>`.

```html
<div id="ctx" class="ctx hidden" role="menu"></div>
<script type="module" src="/src/contextmenu.js"></script>
```

In `style.css`:

```css
.ctx {
  position: fixed;
  z-index: 9999;
  min-width: 200px;
  padding: 4px;
  background: #222;
  color: #eee;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, .4);
  font: 14px system-ui, sans-serif;
}
.ctx button {
  display: block;
  width: 100%;
  text-align: left;
  padding: 6px 10px;
  background: none;
  border: 0;
  color: inherit;
  border-radius: 4px;
  cursor: pointer;
}
.ctx button:hover,
.ctx button:focus { background: #444; outline: none; }
.ctx hr { border: 0; border-top: 1px solid #444; margin: 4px 0; }
.hidden { display: none; }

/* Markierte Entitäten im Text */
[data-type="character"] { border-bottom: 2px solid #6aa0ff; }
[data-type="place"]     { border-bottom: 2px solid #5fc98a; }
```

## Schritt 2: Wort unter der Maus ermitteln

Zuerst gewinnt eine Markierung (für Namen aus mehreren Wörtern wie „Anna Berg“). Gibt es keine, nimmt die Funktion das Wort unter dem Mauszeiger. Ein schon markiertes Element (`data-type`) wird direkt erkannt.

In `contextmenu.js`:

```js
// Wort-Zeichen inkl. Umlaute, Ziffern, Bindestrich, Apostroph
const WORD_CHAR = /[\p{L}\p{N}'’-]/u;

function caretRangeAt(x, y) {
  if (document.caretRangeFromPoint) {            // WebView2, WebKit
    return document.caretRangeFromPoint(x, y);
  }
  const pos = document.caretPositionFromPoint?.(x, y); // Fallback
  if (!pos) return null;
  const r = document.createRange();
  r.setStart(pos.offsetNode, pos.offset);
  return r;
}

export function getTarget(e) {
  // 1. Bereits markierte Entität?
  const el = e.target.closest('[data-type]');
  if (el) {
    return { word: el.textContent.trim(), type: el.dataset.type, el };
  }

  // 2. Markierung des Users
  const sel = window.getSelection().toString().trim();
  if (sel) return { word: sel, type: null };

  // 3. Wort unter der Maus
  const range = caretRangeAt(e.clientX, e.clientY);
  if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return null;

  const text = range.startContainer.textContent;
  let start = range.startOffset;
  let end = range.startOffset;
  while (start > 0 && WORD_CHAR.test(text[start - 1])) start--;
  while (end < text.length && WORD_CHAR.test(text[end])) end++;

  const word = text.slice(start, end).replace(/^[-'’]+|[-'’]+$/g, '');
  if (!word) return null;

  // Range merken, damit wir das Wort später markieren können
  const wordRange = document.createRange();
  wordRange.setStart(range.startContainer, start);
  wordRange.setEnd(range.startContainer, end);
  return { word, type: null, range: wordRange };
}
```

## Schritt 3: Menü dynamisch aufbauen und anzeigen

Bei jedem Rechtsklick wird die Eintragsliste neu zusammengestellt. `known` hält die bekannten Namen, die in Schritt 4 aus Rust geladen werden.

Weiter in `contextmenu.js`:

```js
const { invoke } = window.__TAURI__.core;
const menu = document.getElementById('ctx');
export const known = { character: new Set(), place: new Set() };

function buildItems(t) {
  const items = [];
  if (t) {
    const type = t.type
      ?? (known.character.has(t.word) ? 'character'
        : known.place.has(t.word) ? 'place' : null);

    if (type === 'character') {
      items.push({ label: `Charakter öffnen: ${t.word}`, run: () => invoke('open_entity', { kind: 'character', name: t.word }) });
    } else if (type === 'place') {
      items.push({ label: `Ort öffnen: ${t.word}`, run: () => invoke('open_entity', { kind: 'place', name: t.word }) });
    } else {
      items.push({ label: `„${t.word}“ als Charakter hinzufügen`, run: () => addEntity('character', t) });
      items.push({ label: `„${t.word}“ als Ort hinzufügen`,       run: () => addEntity('place', t) });
    }
    items.push('---');
  }
  items.push({ label: 'Kopieren', run: () => navigator.clipboard.writeText(window.getSelection().toString()) });
  return items;
}

function showMenu(x, y, items) {
  menu.innerHTML = '';
  for (const it of items) {
    if (it === '---') { menu.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.textContent = it.label;
    b.setAttribute('role', 'menuitem');
    b.onclick = async () => { hideMenu(); await it.run(); };
    menu.appendChild(b);
  }
  menu.classList.remove('hidden');
  // Am Fensterrand nicht abschneiden
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(0, Math.min(x, innerWidth - r.width)) + 'px';
  menu.style.top  = Math.max(0, Math.min(y, innerHeight - r.height)) + 'px';
  menu.querySelector('button')?.focus();
}

function hideMenu() { menu.classList.add('hidden'); }

document.addEventListener('contextmenu', (e) => {
  // In normalen Eingabefeldern das Standardmenü lassen
  if (e.target.closest('input, textarea')) return;
  e.preventDefault();
  showMenu(e.clientX, e.clientY, buildItems(getTarget(e)));
});

document.addEventListener('mousedown', (e) => { if (!menu.contains(e.target)) hideMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideMenu(); });
window.addEventListener('blur', hideMenu);
window.addEventListener('resize', hideMenu);
```

`getTarget` kommt aus Schritt 2 (gleiche Datei), `addEntity` aus Schritt 5.

## Schritt 4: Rust-Commands

Drei Commands reichen: alle Entitäten laden, eine hinzufügen, eine öffnen. Die Daten liegen hier als JSON im App-Datenordner; tausch das gegen deine DB oder Projektdatei.

In `src-tauri/Cargo.toml` (falls noch nicht drin):

```toml
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

In `src-tauri/src/lib.rs`:

```rust
use serde::{Deserialize, Serialize};
use std::{collections::BTreeSet, fs, path::PathBuf, sync::Mutex};
use tauri::{AppHandle, Emitter, Manager, State};

#[derive(Default, Serialize, Deserialize, Clone)]
struct Entities {
    character: BTreeSet<String>,
    place: BTreeSet<String>,
}

struct Store(Mutex<Entities>);

fn data_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("entities.json"))
}

fn save(app: &AppHandle, e: &Entities) -> Result<(), String> {
    let json = serde_json::to_string_pretty(e).map_err(|e| e.to_string())?;
    fs::write(data_file(app)?, json).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_entities(store: State<Store>) -> Entities {
    store.0.lock().unwrap().clone()
}

#[tauri::command]
fn add_entity(app: AppHandle, store: State<Store>, kind: String, name: String) -> Result<(), String> {
    let name = name.trim().to_string();
    if name.is_empty() { return Err("Leerer Name".into()); }
    let mut e = store.0.lock().unwrap();
    match kind.as_str() {
        "character" => { e.character.insert(name); }
        "place"     => { e.place.insert(name); }
        _ => return Err(format!("Unbekannter Typ: {kind}")),
    }
    save(&app, &e)
}

#[tauri::command]
fn open_entity(app: AppHandle, kind: String, name: String) {
    // z. B. Detailansicht öffnen – hier nur ein Event ans Frontend
    let _ = app.emit("open-entity", (kind, name));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let loaded = data_file(app.handle())
                .ok()
                .and_then(|p| fs::read_to_string(p).ok())
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or_default();
            app.manage(Store(Mutex::new(loaded)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_entities, add_entity, open_entity])
        .run(tauri::generate_context!())
        .expect("Fehler beim Starten");
}
```

Im JS rufst du das mit `invoke('add_entity', { kind, name })` auf. Achtung: Rust-Parameter in `snake_case` (z. B. `book_id`) erwartet Tauri im JS als `camelCase` (`bookId`).

## Schritt 5: Bekannte Namen laden und im Text markieren

Beim Start holst du die Liste aus Rust. Nach dem Hinzufügen wird das Wort sofort als `<span data-type>` markiert, damit der nächste Rechtsklick „öffnen“ statt „hinzufügen“ zeigt.

Am Ende von `contextmenu.js`:

```js
async function loadKnown() {
  const e = await invoke('get_entities');
  known.character = new Set(e.character);
  known.place = new Set(e.place);
}

function markEntity(t, type) {
  if (!t.range) return;               // Markierung über mehrere Knoten: nur speichern
  const span = document.createElement('span');
  span.dataset.type = type;
  try {
    t.range.surroundContents(span);
  } catch {
    // Range schneidet ein anderes Element an – dann nicht markieren
  }
}

async function addEntity(type, t) {
  try {
    await invoke('add_entity', { kind: type, name: t.word });
    known[type].add(t.word);
    markEntity(t, type);
  } catch (err) {
    alert(`Konnte nicht speichern: ${err}`);
  }
}

loadKnown();
```

Wenn du alle Vorkommen eines Namens im Text markieren willst (nicht nur das angeklickte), läufst du nach `loadKnown()` und nach jedem `addEntity` mit einem `TreeWalker` über die Textknoten und packst Treffer in Spans. Das lohnt sich erst bei längeren Texten; bei Editor-Libraries macht man das über deren Decorations statt direkt im DOM.

## Stolperfallen und Checkliste

Die häufigsten Probleme:

- **Tauris Menu-API ist nicht dasselbe.** `Menu::popup()` in Tauri v2 zeigt ein natives OS-Menü. Für ein eigenes Aussehen bleibt es beim HTML-Menü.
- **Menü kann nicht aus dem Fenster ragen.** Bei kleinen Fenstern wird es an den Rand geschoben. Ein Menü außerhalb bräuchte ein eigenes rahmenloses Fenster.
- **Kopieren/Einfügen fehlt.** Wer das Standardmenü global abschaltet, nimmt es auch in Textfeldern weg. Deshalb lässt Schritt 3 `input`/`textarea` durch; in `contenteditable` musst du die Aktionen selbst anbieten.
- **Mehrwortnamen.** „Anna Berg“ geht nur über Markieren. Die Markierung wird gespeichert, aber im Text nicht automatisch umspannt (siehe `markEntity`).
- **Satzzeichen.** Ein Name mit Apostroph am Rand („Annas’“) wird beim Speichern bereinigt, die Range für die Markierung aber nicht. Wenn dich das stört, Start/Ende der Range beim Trimmen mitziehen.
- **Editor-Libraries.** Bei TipTap/ProseMirror oder CodeMirror das Wort über deren API holen (`view.posAtCoords`) und Markierungen als Marks oder Decorations setzen, nie direkt ins DOM schreiben – der Editor überschreibt das sonst.
- **Groß-/Kleinschreibung.** „anna“ und „Anna“ sind verschiedene Einträge. Willst du das nicht, beim Vergleich normalisieren (`toLowerCase()` oder `localeCompare` mit `sensitivity: 'base'`).

Checkliste zum Testen:

- [ ] Rechtsklick auf freies Wort zeigt beide „hinzufügen“-Einträge
- [ ] Nach dem Hinzufügen ist das Wort unterstrichen
- [ ] Erneuter Rechtsklick zeigt „öffnen“
- [ ] App neu starten: Einträge sind noch da
- [ ] Menü schließt bei Klick daneben, Escape und Fensterwechsel
- [ ] Rechtsklick nahe am rechten/unteren Rand: Menü bleibt sichtbar
- [ ] Rechtsklick in einem `input`: normales Menü mit Einfügen
