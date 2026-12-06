# Projektzustand (zustand.md)

**Stand:** 06. November 2026  
**Status:** Alle Kernkomponenten stabil, Wörterbuch (`dilek_tr.db`) und dynamischer Inspector einsatzbereit.

---

## 1. Übersicht & Meilensteine

### A. Wörterbuch-Engine (Dilek Türkçe Sözlük)
- **Datenbasis:** 91.304 Einträge aus `tools/dilek.json`.
- **Datenbank:** `src-tauri/resources/dictionaries/dilek_tr.db` (~39 MB SQLite-Datenbank).
- **Indizierung:** B-Tree-Indizes auf `word_normalized` und `word` für Lookups unter 1 Millisekunde.
- **Backend-Anbindung (`src-tauri/src/core/dictionary/`):**
  - Read-Only Mutex-Verbindung (`SQLITE_OPEN_READ_ONLY | SQLITE_OPEN_NO_MUTEX`).
  - Türkische Orthografie-Normalisierung (`I` → `ı`, `İ` → `i`).
  - Morphologische Suffix-Reduktion und Konsonantenrückhärtung (`kitapları` / `kitaplar` → `kitap`).
  - Parsing von Wortarten, Definitionen, Beispielen inkl. Autoren und Redewendungen (`idioms`).
- **Tauri IPC Command:** `dictionary_lookup` und `dictionary_get_info` in `src-tauri/src/lib.rs` registriert.
- **Frontend-Integration:** `InspectorDictionary.tsx` im Inspector-Sidebar zeigt Wörterbuchdaten an, aktualisiert sich automatisch bei Wortmarkierung im TipTap-Editor oder manueller Suche.

---

## 2. Technische Details & Konfigurationen

### Rust / Desktop Shell (Tauri 2)
- **`src-tauri/Cargo.toml`:**
  - `default-run = "miranovel-app"` gesetzt (ermöglicht reibungslose Ausführung von `npm run tauri dev`).
  - Binär-Build-Tooling: `src-tauri/src/bin/build_dilek_db.rs` zur Neuerstellung der SQLite-DB.
- **Capabilities & Permissions:**
  - Window-, Dialog-, Opener- und Core-Permissions in `src-tauri/capabilities/default.json`.
  - Commands über `tauri::generate_handler!` gebunden.
- **Bundling (`tauri.conf.json`):**
  - Ressource `"resources/dictionaries/**/*"` eingebunden, damit `dilek_tr.db` auch im installierten Bundle mitgeliefert wird.

### Frontend
- **Editor:** TipTap v2 mit Entity-Highlighting (`entityHighlight.ts`), Hover-Vorschau und Kontextmenüs (`useEntityContextMenu.ts`).
- **Inspector:** `InspectorDictionary.tsx` mit flexibler Suchmaske, Ladeanimation und Fehlerbehandlung.
- **Typen & API:** Zentrale Kapselung über `src/api/dictionaryApi.ts` und `src/types/dictionary.ts`.
- **Typecheck:** `npx tsc --noEmit` läuft fehlerfrei durch.

---

## 3. Test & Validierung

| Komponente | Testbefehl | Ergebnis |
|---|---|---|
| Rust Dictionary Unit Tests | `cargo test dictionary` | **5/5 bestanden** (türkische Orthografie, Suffixe, Dilek DB, Deutsch, Englisch) |
| Rust Clippy | `cargo clippy -- -D warnings` | **Fehlerfrei** (keine Warnungen) |
| Rust Formatting | `cargo fmt --check` | **Sauber formatiert** |
| TypeScript Check | `npx tsc --noEmit` | **0 Fehler** |
| Live-Laufzeit (Tauri Dev) | `npm run tauri dev` | **Erfolgreich** (Lookup von Begriffen wie *„dilek“*, *„kitaplar“*, *„hayat“* verifiziert) |

---

## 4. Offene Punkte / Nächste Schritte
1. **Wörterbücher für weitere Sprachen:** Deutsches und englisches Wörterbuch perspektivisch ebenfalls von internen Rust-Strukturen auf dedizierte SQLite-Dateien erweitern.
2. **Offline-Pakete / Installer:** Release-Builds für Windows (`.exe` / `.msi`) und Linux (`.AppImage` / `.deb`) erstellen und die Bundle-Größen prüfen.
