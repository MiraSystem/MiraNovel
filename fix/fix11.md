# MiraNovel – Rust-Codeanalyse und Verbesserungsvorschläge (Fix 11)

**Umfang:** 18 bereitgestellte Dateien, statische Durchsicht ohne vollständigen Projekt-Build.  
**Prioritäten:** **P0** = Datenverlust/Sicherheit, **P1** = funktionale Korrektheit, **P2** = Robustheit/Wartbarkeit.

## 1. `mod(2).rs` – History-Modul
- **P2:** Modul-Exports sind übersichtlich. Ergänze Modul-Dokumentation für `record_words`, Datumslogik und JSONL-Speicherformat.

## 2. `models(1).rs` – Schreibstatistik-Modelle
- **P1:** Datum nicht nur als frei formulierbaren `String` speichern/akzeptieren; `NaiveDate` beziehungsweise strikte Validierung `YYYY-MM-DD` verwenden.
- **P2:** Einheiten und Bedeutung von `words_written` (nur positive Zuwächse) gegenüber `net_change` dokumentieren; kompatible Serialisierung beibehalten.

## 3. `tests(1).rs` – History-Tests
- **P1:** Tests für negative Wortdeltas, ungültige Daten, Jahreswechsel und Streak gestern/heute ergänzen.
- **P1:** Fehlerhafte JSONL-Zeilen und parallele Schreibzugriffe testen; Datum/Uhrzeit injizierbar machen, statt Systemzeit vorauszusetzen.

## 4. `tracker.rs` – HistoryTracker
- **P1:** `read_all_records()` überspringt beschädigte JSONL-Zeilen stillschweigend; mit Zeilennummer melden und vor einem erneuten Speichern keine Daten unbemerkt verwerfen.
- **P1:** Read-Modify-Write gegen konkurrierende Schreibzugriffe absichern (Lock); sonst gehen Updates verloren.
- **P1:** UTC-Tageswechsel explizit entscheiden (lokaler Schreibtag vs. UTC), Datumswerte validieren und Summen mit `checked_add` absichern.
- **P2:** Streak per Datumssatz/Map berechnen; Duplikate für denselben Tag erkennen bzw. zusammenführen.

## 5. `mod(3).rs` – Scrivener-Modul
- **P2:** Schlanke Moduldatei ist in Ordnung; Importer-Schnittstelle und unterstützte Scrivener-Versionen dokumentieren.

## 6. `parser.rs` – ScrivenerImporter
- **P0:** Das Zielprojekt wird direkt angelegt/beschrieben; Import erst in ein temporäres Verzeichnis durchführen und nur nach erfolgreichem Abschluss übernehmen. Bestehende Zielordner nicht ungeprüft überschreiben.
- **P1:** `project.scrivx` ist fest codiert; tatsächlichen Manifest-Namen im `.scriv`-Paket erkennen und gegen unterstützte Scrivener-Versionen testen.
- **P1:** XML-Binder-Reihenfolge prüfen: Elemente werden beim **Schließen** gesammelt; dadurch können Kinder vor Eltern erscheinen. Geschwisterreihenfolge und Parent-ID erhalten.
- **P1:** `read_scriv_content()` nutzt `read_to_string()` für RTF; mögliche andere Encodings, Bilder/Anhänge und Konvertierungsfehler behandeln; fehlende Inhalte deutlich melden.
- **P2:** XML-Attribute nicht stillschweigend verwerfen (`flatten()`); IDs auf Leerwerte/Duplikate prüfen; Importbericht mit Warnungen erzeugen.

## 7. `rtf.rs` – RtfConverter
- **P1:** `ignore_depth` als einzelne Zahl versagt bei verschachtelten ignorierten Gruppen; echte Gruppen-/Zustandsverwaltung verwenden.
- **P1:** RTF-Hex-Escapes (`\\'hh`) sind **nicht pauschal Latin-1**; Codepages (`\\ansicpgN`) korrekt dekodieren.
- **P1:** `\\uN` inklusive `\\ucN`-Fallback-Länge und Unicode-Surrogatpaaren umsetzen; derzeit können Zeichen fehlen oder falsch erscheinen.
- **P1:** Steuerwörter mit numerischen Parametern (`\\fs24` usw.) vollständig einlesen; derzeit können Ziffern als normaler Text ausgegeben werden.
- **P2:** Name `to_markdown()` ist irreführend, da hauptsächlich Klartext entsteht; echte Formatumsetzung oder Umbenennung vorsehen. Tests mit Scrivener-RTF-Dateien hinzufügen.

## 8. `mod(4).rs` – Importer-Modul
- **P2:** Re-Export ist klar; Dokumentation ergänzen, welche Importformate und Fehlerfälle unterstützt werden.

## 9. `atomic.rs` – Atomare Dateizugriffe
- **P0:** Nach `persist()` zusätzlich das Elternverzeichnis synchronisieren, wenn dauerhafte Speicherung nach Absturz garantiert werden soll (plattformabhängig).
- **P1:** Ersetzen vorhandener Dateien unter Windows und bei Sperren testen; `persist()`-Semantik/Fehlerbehandlung plattformübergreifend prüfen.
- **P2:** Tests für fehlenden Zielordner, Schreibfehler und Wiederherstellung nach unterbrochenem Schreiben hinzufügen.

## 10. `codex_io.rs` – Codex-Dateien
- **P0:** `id` vor Pfadbildung prüfen (z. B. auf gültige ULID beschränken), um Pfad-Traversal über `../` oder Separatoren zu verhindern.
- **P1:** `list_entries()` ignoriert Lesefehler und ungültiges Frontmatter vollständig; Fehler gesammelt zurückgeben oder sichtbar protokollieren.
- **P2:** Doppelte IDs bzw. überschreibende `save_entry()`-Aufrufe erkennen; Löschoperationen mit passenden Tests absichern.

## 11. `mod(5).rs` – I/O-Modul
- **P2:** Öffentliche Re-Exports sind plausibel; Zuständigkeiten und Garantie des atomaren Schreibens dokumentieren.

## 12. `project_io.rs` – Projektverwaltung
- **P0:** `node_id` vor Verwendung in Dateipfaden validieren, auch in Lade-/Speicheroperationen.
- **P1:** `create_project()` sollte leere/ungültige bereinigte Projektnamen und Teilfehler behandeln; Projekt in Staging-Verzeichnis erstellen.
- **P1:** Beim Öffnen nicht nur Version prüfen, sondern Binder-Konsistenz validieren: eindeutige IDs, existierende Eltern, keine Zyklen, gültige Referenzen.
- **P1:** Für ältere `format_version` explizite Migrationen vorsehen; derzeit wird nur eine neuere Version abgelehnt.
- **P2:** Gleiche ID von `node_id`, Dokument-Frontmatter und Metadaten beim Speichern/Laden abgleichen.

## 13. `snapshot_io.rs` – Versionen und Rollback
- **P0:** `node_id` und `timestamp` vor Pfadbildung strikt validieren (Pfad-Traversal verhindern).
- **P0:** `restore_snapshot()` ignoriert Fehler beim Sicherheits-Snapshot (`let _ = ...`); ohne erfolgreiche Sicherung keinen Rollback ausführen.
- **P1:** `list_snapshots()` zählt Wörter im gesamten Markdown inklusive Frontmatter, während `create_snapshot()` den gespeicherten Wordcount verwendet. Einheitlich aus geparstem Dokument berechnen.
- **P1:** Kollisionen bei Zeitstempeln verhindern (eindeutige ID/`create_new`); ungültige Snapshot-Dateien melden statt mit `unwrap_or_default()` als leer zu behandeln.
- **P2:** Beschreibung als Sidecar-Datei atomar konsistent verwalten; Snapshot-Aufbewahrungsregeln und Restore-Tests ergänzen.

## 14. `binder.rs` – Projektbaum
- **P1:** `move_to_trash()` setzt nur den gewählten Knoten auf `include_in_compile = false`; Kinder und spätere Wiederherstellung konsistent behandeln.
- **P1:** `add_node()` und Umhängen auf doppelte IDs, fehlende Eltern und zyklische Verknüpfungen prüfen.
- **P2:** Default-Baum-Definition über gemeinsame Konstruktoren/Builder vereinheitlichen; Änderungen an Struktur und Reihenfolge testen.

## 15. `codex.rs` – Codex-Datenmodell
- **P1:** Frontmatter trennt aktuell über das erste beliebige `---` im Inhalt; nur vollständige YAML-Delimiter-Zeilen akzeptieren.
- **P2:** `Option` bei Parsefehlern durch aussagekräftiges `Result` ersetzen; IDs, Kategorien und Metadaten validieren.

## 16. `document.rs` – MiraMark-Dokumente
- **P1:** Wie im Codex: YAML-Frontmatter an vollständigen Trennzeilen statt an beliebigem `---` erkennen; sonst kann YAML-Inhalt den Parser stören.
- **P1:** `updated_at`, `word_count` und `char_count` bei Dokumentänderungen zentral und zuverlässig aktualisieren.
- **P2:** `deadline` als validiertes Datum behandeln; Parsefehler als `Result` mit Ursache weiterreichen.

## 17. `mod(6).rs` – Models-Modul
- **P2:** Re-Exports funktionieren als zentrale API; bei Wachstum Modulgrenzen und Sichtbarkeit (`pub` versus `pub(crate)`) gezielt einschränken.

## 18. `project.rs` – Projektkonfiguration
- **P1:** Konfigurationswerte validieren: Autosave-Intervall, Backup-Intervall und maximale Anzahl Backups dürfen keine problematischen Extremwerte annehmen.
- **P1:** `CURRENT_FORMAT_VERSION` mit einem konkreten Migrationskonzept koppeln, bevor Dateiformate geändert werden.
- **P2:** `smart_quotes` als Enum statt freiem String definieren; Sprachcodes und Label-/Status-IDs validieren.

## Empfohlene Umsetzungsreihenfolge

1. **P0 – Datensicherheit:** Eingabe-/Pfadvalidierung (`codex_io`, `project_io`, `snapshot_io`), Restore-Sicherung und transaktionaler Projektimport.
2. **P1 – Datenkorrektheit:** RTF-Decoding und XML-Reihenfolge (`rtf`, `parser`), JSONL-Fehler/Schreibsperren (`tracker`), Snapshot-Wortzahlen.
3. **P1 – Struktur:** Binder-Validierung, Parser-Delimiter, Projektmigration und konsistente Dokumentmetadaten.
4. **P2 – Wartbarkeit:** Tests, Fehlerdiagnose, Dokumentation und API-Verkleinerung.

**Hinweis:** Dies sind Empfehlungen auf Basis der hochgeladenen Dateien. Ein erfolgreicher Build, das Verhalten anderer Module und Integrationsfälle wurden nicht verifiziert. Vor Änderungen ein Projekt-Backup erstellen und bestehende Dateiformate abwärtskompatibel behandeln.
