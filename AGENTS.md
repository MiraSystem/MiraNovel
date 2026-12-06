# AGENTS.md

## Stack

- **Frontend:** React + TypeScript + Vite
  - Editor: Tiptap v2 (`@tiptap/react`)
  - Styling: Tailwind CSS
  - i18n: `react-i18next`
- **Backend / Desktop-Shell:** Tauri 2 (Rust)
  - Rust-Code liegt unter `src-tauri/`
  - **Kein Electron, kein Node-Backend.**
- **Datenbank:** <bitte ergänzen, z. B. SQLite via `sqlx` / `rusqlite` / `tauri-plugin-sql`>

## Frontend ↔ Backend

- Kommunikation ausschließlich über **Tauri 2 Commands** (`invoke`) und ggf. **Events** (`emit`/`listen`).
- **Neue Backend-Funktionen immer in Rust implementieren**, nicht in TypeScript nachbauen.
- Kein `fetch("/api/...")`, kein Express/Fastify/etc. – es gibt keinen HTTP-Server.
- Tauri-2-Commands müssen in `src-tauri/src/lib.rs` (oder einem dort registrierten Modul) via `tauri::generate_handler!` registriert werden.
- Neue Commands benötigen ggf. einen Eintrag in `src-tauri/capabilities/*.json` (Tauri 2 Capabilities-System – nicht mit dem alten `allowlist` aus Tauri 1 verwechseln).

## Konventionen

### Rust
- Vor Commit: `cargo fmt` und `cargo clippy -- -D warnings` (im `src-tauri/`-Ordner).
- Commands mit `#[tauri::command]` annotieren und `Result<T, String>` (oder einen eigenen Error-Typ) zurückgeben.
- Keine `unwrap()`/`expect()` in Command-Handlern ohne Kommentar, warum es sicher ist.

### Frontend
- Vor Commit: `npm run build` und `npx tsc --noEmit`.
- Tauri-Aufrufe zentral kapseln (z. B. in `src/api/` oder `src/lib/tauri.ts`), nicht über die ganze Codebase verteilen.
- Keine neuen npm-Dependencies ohne Begründung im Commit.

## Was Agenten nicht tun sollen

- ❌ Einen Node/Express-Server vorschlagen oder einbauen.
- ❌ Electron-Muster verwenden (z. B. `ipcRenderer`, `main.js`/`preload.js`).
- ❌ Tauri-1-Muster verwenden (z. B. `tauri.conf.json` → `allowlist`; in Tauri 2 gibt es das nicht mehr).
- ❌ Backend-Logik in TypeScript duplizieren, wenn sie in Rust existiert.