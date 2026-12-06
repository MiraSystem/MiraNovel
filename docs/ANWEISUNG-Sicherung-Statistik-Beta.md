# Anweisung & Anleitung: Sicherung, Statistik, Beta-Leser-Export

Stand: 30.10.2026
Grundlage: aktueller Arbeitsstand im Working Tree (nicht der letzte Commit). Vor Beginn bitte committen, damit die Änderungen getrennt nachvollziehbar bleiben.

Dieses Dokument enthält für drei Ausbaustufen jeweils:

1. **Ist-Stand** – was bereits implementiert ist (nicht doppelt bauen).
2. **Anweisung** – konkrete Umsetzung mit Dateien, Symbolen, Datenmodell und Tests.
3. **Anleitung** – wie Autorinnen/Autoren die Funktion bedienen.

Reihenfolge und Abhängigkeiten: **1 → 2 → 3**. Punkt 2 baut auf korrekten Metriken auf, Punkt 3 auf der Compile-Pipeline.

---

## 0. Ausgangslage (verifiziert)

| Baustein | Status | Ort |
|---|---|---|
| Metriken aus HTML/Text | vorhanden | `src/utils/textMetrics.ts`, genutzt in `App.tsx` (`handleSave`) |
| Snapshot-Retention (50 pro Dokument) | vorhanden | `src-tauri/src/core/io/snapshot_io.rs` (`prune_snapshots`) |
| Backup-Rotation (`maxBackups`) | vorhanden | `src-tauri/src/core/backup/manager.rs` (`prune_old_backups`) |
| Auto-Backup-Hook (Intervall, nur bei offener App) | teilweise | `src/hooks/useAutoBackup.ts` |
| Backup-Einstellungen in der UI | nur Anzeige, nicht editierbar | `src/components/settings/BackupTab.tsx` |
| Crash-Recovery im Backend (scan/recover/discard) | vorhanden | `src-tauri/src/core/project_container/recovery.rs`, `commands/project.rs` |
| Crash-Recovery in der Oberfläche | fehlt | kein Aufruf von `check_crashed_sessions` in `src/` |
| `open_session` verwirft alte Arbeitskopie | problematisch | `src-tauri/src/core/project_container/session.rs` |
| Schreibhistorie | nur bei Sprint-Ende | `src/components/stats/StatsModal.tsx` (`handleSprintFinish`) |
| Projekt-Gesamtwortzahl im Dashboard | falsche Quelle (kumulierte Historie) | `src/components/MainContentView.tsx` (`projectWordCount`) |
| Ziel/Prognose | fehlt | – |
| Beta-Leser-Export/-Feedback | fehlt | – |

Wichtig: `project.settings.backup` existiert bereits in Rust und TypeScript. Es fehlen nur Bearbeitung, robustes Timing und die Wiederherstellungs-Oberfläche.

---

## 1. Automatische Sicherung & Absturz-Wiederherstellung

### 1.1 Ziel

- Backups laufen zuverlässig, ohne den Autoren zu stören, und nie mitten in einem inkonsistenten Schreibvorgang.
- Nach einem Absturz bietet die App beim nächsten Start aktiv an, die Arbeitskopie wiederherzustellen oder zu verwerfen.
- Alte Arbeitskopien und Backups werden kontrolliert aufgeräumt.

Akzeptanzkriterien:

- Intervall, Anzahl und Ein/Aus sind in den Einstellungen änderbar und werden gespeichert.
- Ein Backup wird nicht erzeugt, solange ein Save läuft.
- Schließen der App sichert offene Änderungen und räumt die Workspace-Kopie auf.
- Beim Start erscheint bei vorhandener Crash-Sitzung ein Dialog mit „Wiederherstellen“ und „Verwerfen“.
- Beim erneuten Öffnen eines Containers wird eine vorhandene Crash-Kopie **nicht** stillschweigend gelöscht.

### 1.2 Anweisung

#### A) Backup-Einstellungen bearbeiten

1. `BackupTab.tsx` bekommt zwei neue Props: `onUpdateProject: (patch: Partial<Project>) => Promise<void> | void` und optional `onRequestRestore`.
2. In `SettingsModal.tsx` (`activeTab === "backup"`) die Props durchreichen; `App.tsx` liefert eine Funktion, die `project.settings.backup` aktualisiert, `setProject` setzt und `projectApi.saveProject(projectPath, nextProject, binder)` aufruft.
3. UI: Toggle `enabled`, Zahlenfeld `intervalMinutes` (min. 5, max. 240), Zahlenfeld `maxBackups` (min. 3, max. 50). Beim Verlassen des Feldes speichern, nicht bei jedem Tastendruck.
4. Validierung im Frontend **und** in Rust (Serde-Defaults bleiben abwärtskompatibel): Werte begrenzen, `interval_minutes >= 5`, `max_backups >= 1`.

Hinweis: `SettingsModal` verwaltet derzeit nur `AppSettings` (anwendungsweit). Projekteinstellungen sind getrennt; deshalb der neue Prop statt Wiederverwendung von `onUpdate`.

#### B) Backup-Timing robuster machen

In `useAutoBackup.ts`:

1. Signatur erweitern: `useAutoBackup(project, projectPath, saveStatus)`.
2. Backup nur starten, wenn `saveStatus === "saved"`. Sonst beim nächsten Tick erneut prüfen.
3. Nach dem ersten erfolgreichen Speichern eines Projekts einmalig ein Backup auslösen (nicht erst nach 30 Minuten).
4. `lastBackupTimeRef` mit Projektpfad als Key versehen, damit ein Projektwechsel den Timer zurücksetzt.
5. Fehler weiterhin nur loggen, aber den Zeitstempel erst nach erfolgreichem Backup setzen (aktuell wird er vor dem Await gesetzt; bei Fehler wird ein ganzes Intervall übersprungen).

Grenze der aktuellen Architektur: Das Backup läuft nur, solange die App offen ist. Das ist für ein Desktop-Schreibprogramm akzeptabel, solange zusätzlich beim Schließen gesichert wird (siehe C). Ein Rust-Scheduler bringt keinen Vorteil, wenn die App geschlossen ist, und erhöht die Komplexität.

#### C) Sicheres Schließen

In `App.tsx` einen Close-Handler registrieren (Tauri 2):

```ts
import { getCurrentWindow } from "@tauri-apps/api/window";

useEffect(() => {
  if (!isTauriRuntime()) return;
  let closing = false;
  const unlisten = getCurrentWindow().onCloseRequested(async (event) => {
    if (closing) return;
    closing = true;
    event.preventDefault();
    try {
      if (dirtyRef.current) await handleSave();
      // optional: fälliges Backup vor dem Schließen
      await runDueBackupIfNeeded();
    } finally {
      await getCurrentWindow().destroy();
    }
  });
  return () => { void unlisten.then((fn) => fn()); };
}, []);
```

Zusätzlich in Rust (`lib.rs`) keinen zweiten Close-Handler bauen, solange der Frontend-Handler das Schließen kontrolliert. Wenn später ein systemnahes Schließen nötig wird, `on_window_event` mit `CloseRequested` und `api.prevent_close()` verwenden – aber nur an einer Stelle, sonst blockieren sich die Handler.

Beim Schließen zusätzlich `close_session` aufrufen (siehe D), damit `/tmp/miranovel_workspaces/<id>` nicht liegen bleibt.

#### D) Crash-Kopie beim Öffnen bewahren

In `session.rs` (`SessionManager::open_session`) wird `work_dir` aktuell ohne Prüfung gelöscht. Ersetzen durch:

```rust
if work_dir.exists() {
    let has_crash_copy = Self::read_session_state(&work_dir)
        .map(|s| Self::has_unsaved_changes(&s))
        .unwrap_or(false);

    if has_crash_copy {
        let base = work_dir.parent().unwrap_or(&work_dir);
        let name = work_dir.file_name().and_then(|n| n.to_str()).unwrap_or("session");
        let crash_dir = base.join(format!(
            "{}.crash-{}",
            name,
            Utc::now().format("%Y%m%dT%H%M%S")
        ));
        fs::rename(&work_dir, &crash_dir)?;
    } else {
        let _ = fs::remove_dir_all(&work_dir);
    }
}
```

Der umbenannte Ordner liegt weiterhin unter `temp/miranovel_workspaces`, enthält `.miranovel_session.json` und wird von `RecoveryManager::scan_crashed_sessions()` gefunden. `validate_workspace_dir` akzeptiert ihn, weil er innerhalb des Basisordners liegt.

#### E) Wiederherstellungs-Dialog

1. Neues Backend-Symbol ist nicht nötig; `check_crashed_sessions`, `recover_session`, `discard_crashed_session` existieren bereits und sind validiert.
2. Neue Komponente `src/components/modals/RecoveryModal.tsx`:
   - Props: `sessions: RecoverableSession[]`, `onRecover(session)`, `onDiscard(session)`, `onClose`.
   - Anzeige: Projekttitel (aus Pfad ableiten), Zeitpunkt, „ungespeicherte Änderungen“.
3. In `App.tsx` beim Start (nur Tauri):

```ts
useEffect(() => {
  if (!isTauriRuntime()) return;
  projectApi.checkCrashedSessions().then(setCrashSessions).catch(() => {});
}, []);
```

`projectApi` um `checkCrashedSessions`, `recoverSession`, `discardCrashedSession` erweitern (Invoke-Wrapper).

4. Ablauf:
   - „Wiederherstellen“ → `recoverSession(work_dir, title)` → danach `loadProjectByPath(work_dir)`; der Container wird beim nächsten `save_project` synchronisiert.
   - „Verwerfen“ → Sicherheitsabfrage („Arbeitskopie endgültig löschen?“) → `discardCrashedSession(work_dir)`.
   - Der Dialog erscheint vor dem `StartupModal` und blockiert es, solange Sitzungen offen sind.
5. Aufräumen: neue Methode `RecoveryManager::cleanup_stale_sessions(max_age_days: u64)` (z. B. 7 Tage). Sitzungen mit ungespeicherten Änderungen nie automatisch löschen. Beim Start einmal aufrufen, Ergebnis loggen, nicht blockieren.

#### F) Tests

- Rust (`core/project_container/session_tests.rs` bzw. `recovery_tests.rs`):
  - `open_session` verschiebt eine Crash-Kopie statt sie zu löschen.
  - `scan_crashed_sessions` findet den verschobenen Ordner.
  - `cleanup_stale_sessions` löscht alte, aber nicht Sitzungen mit Änderungen.
- Frontend (`src/hooks/useAutoBackup.test.ts`): Fake-Timer, prüfen dass bei `saveStatus !== "saved"` kein Backup läuft und nach Erfolg der Zeitstempel gesetzt wird.
- Manuell: App während des Tippens hart beenden (SIGKILL), neu starten, Wiederherstellung wählen, Text prüfen.

### 1.3 Anleitung (Nutzung)

- **Automatische Backups:** Einstellungen → Datensicherung. Dort „Automatische Sicherung“ aktivieren, Intervall (z. B. 30 Minuten) und maximale Anzahl (z. B. 10) festlegen. Backups liegen neben dem Projekt unter `.miranovel_backups/<Projektname>/`.
- **Manuell sichern:** gleicher Tab → „Jetzt sichern“.
- **Wiederherstellen:** „Archiv wählen…“ und ein `.zip`/`.miranovel`-Backup auswählen. Das Backup wird als neues Projekt entpackt, das Original bleibt unangetastet.
- **Nach einem Absturz:** Beim nächsten Start erscheint ein Hinweis. „Wiederherstellen“ übernimmt die letzte Arbeitskopie und schreibt sie in den Container; „Verwerfen“ löscht sie endgültig. Im Zweifel wiederherstellen – ein Backup bleibt zusätzlich erhalten.

---

## 2. Korrekte Schreibstatistik + Ziel-Prognose

### 2.1 Ist-Stand

- `computeTextMetrics` entfernt HTML-Tags vor dem Zählen und wird in `App.tsx` für Speichern und Statusleiste genutzt. Das war der größte Fehler und ist behoben.
- Der Editor liefert bereits kanonische Werte: `TipTapEditor.tsx` ruft `onChange(html, words, chars)` mit `editor.storage.characterCount`. Diese Werte werden von `handleBodyChange(newBody)` verworfen und neu aus dem HTML berechnet.
- Historie wird **nur** beim Beenden eines Sprints geschrieben (`StatsModal.handleSprintFinish`). Normales Schreiben erzeugt keine Einträge.
- `DashboardView` erhält als „Wörter Gesamt“ `Math.max(words, projectWordCount)`, wobei `projectWordCount` aus `history.totalWordsWritten` kommt (`MainContentView.tsx`). Das ist die kumulierte Schreibleistung, nicht der Manuskriptumfang.
- `SnapshotIo::list_snapshots` zählt Wörter im serialisierten Dokument inklusive YAML-Frontmatter – die Snapshot-Liste zeigt dadurch zu hohe Werte.

### 2.2 Anweisung

#### A) Eine Quelle für Metriken

1. `handleBodyChange` erweitern: `(newBody: string, counts?: { words: number; chars: number })`. `TipTapEditor` reicht die Werte bereits durch; `EditorPane`/`MainContentView`/`SplitEditorContainer`/`CompositionModeOverlay` müssen die Signatur weiterreichen.
2. In `App.tsx` speichern: `editorMetricsRef.current = counts ?? computeTextMetrics(newBody)`. Für Anzeige und Frontmatter diese Werte verwenden; `computeTextMetrics` bleibt Fallback für Pfade ohne Editor (z. B. Codex, Importe).
3. Restliche Zählstellen vereinheitlichen:
   - `App.tsx` (Codex-Synchronisierung) nutzt noch `split(/\s+/)` – auf `computeTextMetrics` umstellen.
   - `snapshot_io.rs` (`list_snapshots`): nicht die serialisierte Datei zählen, sondern `ParsedMiraMark::parse` verwenden und `frontmatter.word_count` bzw. den Body zählen.
   - `DashboardView`, `StatsModal`, `InspectorSidebar` prüfen und auf dieselbe Funktion umstellen.
4. `textMetrics.test.ts` erweitern: leere Tags (`<p></p>`), `&nbsp;`, verschachtelte Tags, reiner Text, gemischte Inhalte.

#### B) Manuskriptumfang korrekt berechnen

1. Neuer Command `get_manuscript_stats(project_dir)` in `commands/` (z. B. `commands/stats.rs`), registriert in `commands/mod.rs` und `lib.rs`.
2. Rückgabe:

```rust
pub struct ManuscriptStats {
    pub total_words: usize,
    pub total_chars: usize,
    pub scenes: usize,
    pub chapters: usize,
    pub today_words: usize, // aus HistoryTracker
}
```

3. Implementierung: Binder laden, nur Manuskript-Knoten (`section_type == manuscript` oder `include_in_compile`), Frontmatter lesen. Dafür `ProjectIo::read_frontmatter` ergänzen, das nur bis zum schließenden `---` liest, statt den ganzen Body zu laden. Summe über `word_count`/`char_count`.
4. Cache: Ergebnis in `.cache/manuscript_stats.json` mit maximaler mtime der `docs/*.md` als Invalidierungsschlüssel. Kein SQLite-Zwang; die bestehende FTS-Tabelle darf nicht als Quelle dienen, solange sie stale sein kann.
5. `DashboardView` nutzt `getManuscriptStats` statt `history.totalWordsWritten` für „Wörter Gesamt“. „Heute geschrieben“ bleibt aus der Historie. Beide Zahlen klar beschriften („Manuskript gesamt“ vs. „heute geschrieben“).

#### C) Schreibhistorie automatisch erfassen

Empfohlen: im Backend, beim Speichern. Das ist crash-sicher und unabhängig davon, ob ein Sprint läuft.

1. In `save_document` (bzw. zentral in `ProjectIo::save_miramark`) alten Wortstand ermitteln. Günstig: `history/state.json` mit `{ "lastWords": { "<nodeId>": 1234 }, "lastRecordedAt": "..." }`.
2. Delta bilden: `new_words as i64 - old_words as i64`. Nur bei Änderung `HistoryTracker::record_words(project_dir, None, delta, minutes, target)` aufrufen.
3. `minutes`: Zeit seit `lastRecordedAt`, gedeckelt (z. B. max. 10 Minuten pro Speichervorgang), damit idle-Zeit die Statistik nicht verfälscht.
4. `state.json` atomar schreiben (`write_atomic_str`).
5. Doppelzählung vermeiden: `StatsModal.handleSprintFinish` darf nicht mehr selbst `recordWritingSession` aufrufen. Stattdessen vor/nach dem Sprint `getHistorySummary` lesen und die Differenz anzeigen. Der Command `record_writing_session` bleibt für manuelle Korrekturen, wird aber nicht mehr automatisch genutzt.
6. Fallback: Wenn `state.json` fehlt (Altprojekt), beim ersten Speichern nur den Stand setzen, kein Delta buchen.

#### D) Projektziel und Prognose

1. Datenmodell erweitern (abwärtskompatibel über Serde-Defaults):

```rust
#[derive(Default)]
pub struct WritingGoal {
    pub target_words: usize,      // 0 = kein Ziel
    pub daily_target: usize,      // 0 = kein Tagesziel
    pub deadline: Option<String>, // "YYYY-MM-DD"
}
// in ProjectSettings: pub writing_goal: WritingGoal
```

2. TypeScript: `WritingGoal` in `types/project.ts` ergänzen; `createEmptyProjectData` und `mockData` mit Defaults versorgen.
3. UI: Einstellungen → Allgemein oder ein neuer Bereich „Ziel“: Gesamtziel, Tagesziel, optional Deadline. Speichern über denselben `onUpdateProject`-Pfad wie in Punkt 1A.
4. Prognose als reine Funktion `src/utils/writingForecast.ts`:

```ts
export interface WritingForecast {
  daysRemaining: number | null;
  etaDate: string | null;
  requiredPerDay: number | null;
  onTrack: boolean | null;
}
export function computeForecast(input: {
  remainingWords: number;
  averageWordsPerDay: number;
  deadline?: string | null;
  today?: Date;
}): WritingForecast;
```

Regeln: Durchschnitt aus den letzten 7 aktiven Tagen, sonst `averageWordsPerDay` aus der Historie, sonst `null`. `daysRemaining = ceil(remaining / avg)`. Bei Deadline: `requiredPerDay = ceil(remaining / max(1, Tage bis Deadline))`, `onTrack = avg >= requiredPerDay`.
5. Anzeige: Dashboard-Karte „Prognose“ („Bei diesem Tempo fertig am …“ bzw. „Noch X Wörter/Tag bis Deadline“) und ein kompakter Wert in der Statusleiste (Tooltip erklärt die Basis).
6. `writingForecast.test.ts`: kein Durchschnitt, Deadline in der Vergangenheit, Ziel erreicht, onTrack-Fälle.

#### E) Tests

- Rust: `save_document` bucht Delta korrekt, kein Delta beim ersten Speichern, Minuten-Deckel greift, `get_manuscript_stats` summiert nur Manuskript-Knoten und ignoriert Papierkorb.
- Frontend: `textMetrics`, `writingForecast`, Dashboard-Rendering mit Mock-Historie.
- Regression: Snapshot-Wortzahl entspricht der Dokument-Wortzahl.

### 2.3 Anleitung (Nutzung)

- **Statusleiste:** zeigt Wörter, Zeichen und Normseiten des aktuellen Dokuments (aus dem Editor, ohne HTML-Tags).
- **Dashboard:** „Manuskript gesamt“ ist der Umfang aller Manuskript-Szenen; „heute geschrieben“ kommt aus der Historie und zählt nur echte Fortschritte (Löschungen senken den Netto-Wert).
- **Ziel setzen:** Einstellungen → Allgemein/Ziel: Gesamtziel, Tagesziel und optional ein Enddatum eintragen. Danach zeigt das Dashboard den Fortschritt und die Prognose.
- **Sprints:** Starten und Beenden im Statistik-Dialog. Seit der automatischen Erfassung zählt der Sprint keine Wörter doppelt; er zeigt nur die Differenz während des Sprints.

---

## 3. Beta-Leser-Export

### 3.1 Ziel (MVP)

Ein Autor exportiert ein Paket, das ein Beta-Leser ohne MiraNovel öffnen kann, und bekommt strukturiertes Feedback zurück in die App. Kein Cloud-Dienst, kein Konto, keine neuen Laufzeitabhängigkeiten.

Paketinhalt (ZIP):

```
beta-paket-<projekt>-<datum>.zip
├── manuskript.epub            (oder .docx, je nach Compile-Option)
├── LIESMICH.txt               (Anleitung für Leser)
├── feedback.md                (Vorlage, pro Kapitel ein Abschnitt)
└── beta-manifest.json         (Maschinenlesbar: Kapitel, IDs, Version)
```

### 3.2 Anweisung

#### A) Datenmodell (Rust)

Neue Datei `src-tauri/src/core/beta/mod.rs` (oder `core/compile/beta.rs`) mit:

```rust
#[derive(Serialize, Deserialize)]
pub struct BetaManifest {
    pub schema: String,        // "miranovel-beta-package/1"
    pub project_id: String,
    pub title: String,
    pub author: Option<String>,
    pub exported_at: String,
    pub format: String,        // "epub3" | "docx_normseite"
    pub manuscript_file: String,
    pub chapters: Vec<BetaChapter>,
}

#[derive(Serialize, Deserialize)]
pub struct BetaChapter {
    pub node_id: String,
    pub title: String,
    pub order: usize,
}

#[derive(Serialize, Deserialize)]
pub struct BetaFeedbackBatch {
    pub schema: String,        // "miranovel-beta-feedback/1"
    pub imported_at: String,
    pub source_file: String,
    pub reader: Option<String>,
    pub entries: Vec<BetaFeedbackEntry>,
}

#[derive(Serialize, Deserialize)]
pub struct BetaFeedbackEntry {
    pub node_id: String,
    pub chapter_title: String,
    pub text: String,
}
```

#### B) Export-Command

Neue Datei `src-tauri/src/commands/beta.rs`:

```rust
#[tauri::command(async)]
pub fn export_beta_package(
    project_dir: String,
    options: core::compile::CompileOptions,
    output_file: String,
    reader_name: Option<String>,
) -> Result<BetaExportResult, String>;

#[tauri::command(async)]
pub fn import_beta_feedback(
    project_dir: String,
    feedback_path: String,
) -> Result<BetaImportReport, String>;

#[tauri::command]
pub fn list_beta_feedback(project_dir: String) -> Result<Vec<BetaFeedbackBatch>, String>;
```

Ablauf Export:

1. `validate_project_path` (existiert bereits, kanonisiert).
2. Manuskript über `CompileEngine::compile` in eine temporäre Datei im Zielordner rendern. Format aus `options.format`, für das Paket nur `Epub3` oder `DocxNormseite` zulassen (sonst Fehler „Für Beta-Pakete EPUB oder DOCX wählen“).
3. Kapitel aus den kompilierten Sections ableiten (Titel + Node-ID, Reihenfolge). Nur Knoten mit `include_in_compile`.
4. `feedback.md` erzeugen:

```md
# Beta-Feedback – <Titel>

Leser: ____________________
Datum: ____________________

Bitte schreibe deine Anmerkungen direkt unter die jeweilige Kapitelüberschrift.
Die Kennung in eckigen Klammern nicht ändern.

## [n_abc123] Kapitel 1

## [n_def456] Kapitel 2
```

5. `LIESMICH.txt` mit kurzen Hinweisen (nicht verändern, Feedback zurückschicken, keine Spoiler an andere).
6. ZIP atomar schreiben: temporäre Datei im Zielordner, `zip`-Crate (bereits Abhängigkeit), danach Rename. Keine Pfade außerhalb des Zielordners.
7. Ergebnis: `{ output_path, chapters: usize, words: usize }`.

Ablauf Import:

1. `validate_project_path`; Dateigröße begrenzen (z. B. 5 MB); UTF-8 lesen.
2. Parser: Zeilen mit `## [<id>] <titel>` beginnen einen Abschnitt; alles bis zum nächsten solchen Header ist Feedback-Text. HTML-Kommentare ignorieren, Text trimmen, pro Kapitel auf 50.000 Zeichen begrenzen.
3. IDs über `validate_node_id` prüfen. Unbekannte IDs nicht schreiben, sondern im Report zählen (`skipped_unknown`).
4. Batch als `feedback/beta-<YYYYmmddTHHMMSS>.json` atomar schreiben. Nichts überschreiben.
5. Report: `{ imported_entries, skipped_unknown, batch_file }`.

Ablauf Liste: `feedback/*.json` lesen, nach `imported_at` absteigend sortieren, defekte Dateien überspringen und loggen.

Registrierung: `commands/mod.rs` (`mod beta; pub(crate) use beta::*;`) und `lib.rs` in `generate_handler!`.

Hinweis zu `async`: Compile und ZIP-Schreiben sind blockierend. Mit `#[tauri::command(async)]` laufen sie nicht auf dem Main-Thread; innerhalb des Commands keine weiteren `async`-Konstrukte nötig.

#### C) Frontend

1. `projectApi` ergänzen: `exportBetaPackage`, `importBetaFeedback`, `listBetaFeedback` mit denselben Typen in `src/types/beta.ts`.
2. `CompileModal`: Checkbox „Beta-Leser-Paket erstellen“ und Feld „Name des Beta-Lesers (optional)“. Wenn aktiv:
   - Dateiendung `.zip`, Pfad wie beim normalen Export.
   - Statt `compileProject` den neuen Command aufrufen; Format auf `epub3` oder `docx_normseite` beschränken (Auswahl im UI entsprechend filtern).
   - Erfolgsmeldung mit Kapitelanzahl und Pfad.
3. Neues `BetaFeedbackModal.tsx`:
   - Liste der Batches (Datum, Leser, Anzahl Einträge).
   - Detail: pro Kapitel Titel + Text (als Plaintext rendern, kein `dangerouslySetInnerHTML`).
   - Button „Feedback importieren“: nativer Dateidialog (`plugin:dialog|open`, Filter `.md`), Fallback `<input type="file">` im Browser.
4. Einstieg: neuer Befehl im `CommandCenter`/Header-Menü (`menuDefinition.ts`) „Beta-Feedback“. In `App.tsx`/`AppModals` als Modal verdrahten.
5. i18n: Keys in `de.json` und `en.json` ergänzen; andere Sprachen fallen auf Englisch/Deutsch zurück.
6. Fehlerfälle: kein Manuskript ausgewählt, Episode ohne Kapitel, ZIP-Schreibfehler, beschädigte Feedback-Datei. Immer mit übersetzter, verständlicher Meldung.

#### D) Sicherheit

- Alle IDs über `validate_node_id`; keine Pfade aus Nutzereingaben.
- Feedback-Text niemals als HTML rendern; nur Text mit `white-space: pre-wrap`.
- Dateigröße und Zeichenanzahl begrenzen.
- Export nur in den vom Nutzer gewählten Zielordner; keine Symlink-Verfolgung beim Zippen (WalkDir nicht nötig, nur bekannte Dateien einpacken).
- Keine Telemetrie, kein Upload.

#### E) Tests

- Rust (`core/beta/tests.rs`): Export in `tempdir` → ZIP enthält alle vier Dateien; Manifest-IDs stimmen mit den Sections; Import einer gültigen Vorlage → JSON korrekt; unbekannte ID → `skipped_unknown = 1`; `../`-ID → abgelehnt; defektes Markdown → verständlicher Fehler.
- Frontend: `betaFeedback.test.ts` für Gruppierung/Anzeige, `CompileModal`-Test für Formatfilter.
- Manuell: Export → EPUB in einem Reader öffnen → Feedback ausfüllen → importieren → Einträge im Dialog prüfen.

### 3.3 Anleitung (Nutzung)

**Für Autorinnen und Autoren**

1. Projekt öffnen → Kompilieren/Exportieren.
2. „Beta-Leser-Paket erstellen“ aktivieren, Format EPUB (empfohlen) oder DOCX wählen, optional den Namen der Person eintragen.
3. Die erzeugte ZIP-Datei weitergeben (E-Mail, Cloud-Link).
4. Rückmeldung: Die Person schickt die ausgefüllte `feedback.md` zurück.
5. In MiraNovel: Befehl „Beta-Feedback“ → „Feedback importieren“ → Datei wählen. Die Anmerkungen erscheinen kapitelweise und bleiben im Projekt unter `feedback/` erhalten.

**Für Beta-Leser**

1. ZIP entpacken. `LIESMICH.txt` lesen.
2. `manuskript.epub` im gewohnten E-Book-Reader öffnen.
3. `feedback.md` in einem Texteditor öffnen und unter jedem Kapitel die Anmerkungen eintragen. Die Kennungen in eckigen Klammern nicht verändern.
4. Die Datei `feedback.md` zurückschicken. Es müssen keine anderen Dateien verändert werden.

---

## 4. Reihenfolge, Aufwand, Definition of Done

| Schritt | Aufwand | Abhängigkeit |
|---|---|---|
| 1A–1C Backup-Einstellungen, Timing, Close-Handler | 0,5–1 Tag | – |
| 1D–1F Crash-Kopie bewahren, Recovery-Dialog, Tests | 1–1,5 Tage | 1A |
| 2A–2B Metrik-Vereinheitlichung, Manuskript-Statistik | 1 Tag | – |
| 2C–2E Auto-Historie, Ziel/Prognose, Tests | 1–1,5 Tage | 2A |
| 3A–3E Beta-Paket, Import, UI, Tests | 2–3 Tage | Compile-Pipeline |

Definition of Done für jeden Schritt (laut `AGENTS.md`):

- `cargo fmt` und `cargo clippy -- -D warnings` in `src-tauri/`.
- `npx tsc --noEmit` und `npm run build`.
- `npm test` und `cargo test`.
- Keine neuen npm-Abhängigkeiten ohne Begründung; keine Node-/HTTP-Server-Muster.
- Neue Commands in `lib.rs` registriert, Pfadeingaben validiert, Ergebnisse als `Result<T, String>`.
- Manueller Test des Golden Paths und mindestens eines Fehlerfalls.

## 5. Bekannte Fallstricke

- **Backup während des Speicherns:** kann halb geschriebene Dateien sichern. Deshalb `saveStatus === "saved"` abwarten.
- **Doppelzählung der Historie:** Sprint-Ende und Auto-Erfassung dürfen nicht beide buchen.
- **Container-Repack:** Jedes `save_project` packt die `.miranovel` neu. Ein zusätzliches Backup direkt danach verdoppelt die IO-Last; Backups zeitlich entzerren.
- **`open_session` und Recovery:** Reihenfolge beachten – erst Crash-Kopie sichern/verschieben, dann neu entpacken.
- **Snapshot-Wortzahl:** Frontmatter nicht mitzählen.
- **Beta-Paket:** Nur EPUB/DOCX zulassen; Typst/PDF ist für Lesegeräte ungeeignet und benötigt externes `typst`.
