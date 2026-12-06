# MiraNovel – Vollständige zspell-Integration in Rust

## 1. Projektbeschreibung

**Projekt:** MiraNovel  
**Backend:** Rust  
**Desktop-Framework:** Tauri 2  
**Frontend:** React / TypeScript / TipTap  
**Betriebssysteme:** Linux, Windows, macOS  
**Rechtschreib-Engine:** zspell 0.5.5

### Hauptziel

Implementiere `zspell` als zentrale Rechtschreib-Engine von MiraNovel.

Die Rechtschreibprüfung soll:

- Vollständig offline funktionieren.
- Ausschließlich lokal auf dem Computer ausgeführt werden.
- Keine KI, Cloud-Dienste oder Java benötigen.
- Deutsch, Englisch und Türkisch unterstützen.
- Fehler während des Schreibens erkennen.
- Fehlerhafte Wörter im Editor unterstreichen.
- Persönliche Wörterbücher unterstützen.
- Figuren- und Ortsnamen aus dem MiraNovel-Atlas berücksichtigen.
- Große Manuskripte performant prüfen.
- Bestehende Lektorat-Funktionen erhalten.

**Keine vollständige Neuentwicklung des vorhandenen Lektorats durchführen. Die bestehende Architektur erweitern.**

---

## 2. Bestehende Implementierung analysieren

Untersuche zunächst das vorhandene Verzeichnis:

`src-tauri/src/core/lektorat/`

Prüfe insbesondere die vorhandenen Tauri-Commands:

- `lektorat_get_status`
- `lektorat_analyze`
- `lektorat_cancel`
- `lektorat_dict_add`
- `lektorat_dict_remove`
- `lektorat_dict_list`
- `lektorat_ignore_add`
- `lektorat_ignore_remove`
- `lektorat_ignore_list`
- `lektorat_engine_install`
- `lektorat_engine_remove`
- `lektorat_engine_status`
- `lektorat_packs_list`
- `lektorat_settings_get`
- `lektorat_settings_set`
- `lektorat_check_feature`

Prüfe außerdem Lizenzverwaltung, Sprachpaketverwaltung, Frontend-Aufrufe und bisherige Analysemodelle.

Bestehende Command-Namen, Argumente und Rückgabeformate möglichst beibehalten.

Falls Schnittstellen erweitert werden müssen, setze dies rückwärtskompatibel um.

## 3. zspell installieren

Prüfe zunächst die vorhandenen Cargo-Abhängigkeiten.

Füge anschließend die Bibliothek hinzu:

```bash
cd src-tauri
cargo add zspell@0.5.5
```

Verwende zunächst die dokumentierten stabilen APIs:

- `DictBuilder`
- `Dictionary::check_word`
- `Dictionary::check`
- `Dictionary::check_indices`

Experimentelle Features für automatische Korrekturvorschläge zunächst nicht aktivieren.

Prüfe die installierte API-Version vor der Implementierung.

## 4. Modulare Rust-Architektur

Verwende nach Möglichkeit folgende Struktur:

```text
src-tauri/src/core/lektorat/
├── mod.rs
├── commands/
│   ├── mod.rs
│   ├── analyze.rs
│   ├── dictionary.rs
│   └── settings.rs
│
├── engine/
│   ├── mod.rs
│   ├── analyzer.rs
│   ├── spelling.rs
│   ├── tokenization.rs
│   ├── offsets.rs
│   └── cancellation.rs
│
├── dictionary/
│   ├── mod.rs
│   ├── zspell_provider.rs
│   ├── loader.rs
│   ├── manager.rs
│   └── personal.rs
│
├── languages/
│   ├── mod.rs
│   ├── german.rs
│   ├── english.rs
│   └── turkish.rs
│
├── models.rs
└── tests/
    ├── spelling_tests.rs
    ├── dictionary_tests.rs
    └── offset_tests.rs
```

Die Struktur darf an vorhandene Module angepasst werden.

Vermeide doppelte Implementierungen.

Halte einzelne Module übersichtlich und möglichst unter 250 Zeilen, ohne fachlich zusammengehörige Logik künstlich aufzuteilen.

## 5. zspell-Provider implementieren

Entwickle eine klar definierte Provider-Schnittstelle.

Beispielsweise:

```rust
pub trait SpellCheckerProvider {
    fn check_word(&self, word: &str) -> bool;

    fn check_text(
        &self,
        text: &str,
    ) -> Vec<SpellingError>;
}
```

Erstelle `ZspellProvider` als erste Implementierung.

### Anforderungen

- Wörterbücher nur einmal laden.
- Geladene Wörterbücher wiederverwenden.
- Pro Sprache einen kontrollierten Wörterbuchcache führen.
- Fehler sauber an die aufrufende Anwendung zurückmelden.
- Keine Panics bei beschädigten Wörterbuchdateien.
- Keine blockierenden Analysen auf dem UI-Thread.
- Keine externen Prozesse für die Rechtschreibprüfung starten.

## 6. Wörterbücher integrieren

Unterstütze Hunspell-kompatible Wörterbücher mit `.aff`- und `.dic`-Dateien.

Zunächst drei Sprachen:

```text
languages/
├── de-DE/
│   ├── de_DE.aff
│   └── de_DE.dic
│
├── en-US/
│   ├── en_US.aff
│   └── en_US.dic
│
└── tr-TR/
    ├── tr_TR.aff
    └── tr_TR.dic
```

### Wichtige Anforderungen

1. Erkenne die gewählte Dokumentsprache.
2. Lade das passende Wörterbuch.
3. Prüfe die tatsächliche Kompatibilität mit zspell.
4. Behandle fehlende Dateien mit klaren Fehlermeldungen.
5. Verhindere mehrfaches Laden identischer Wörterbücher.
6. Ermögliche später weitere Sprachpakete.
7. Prüfe Zeichencodierung und Unicode-Unterstützung.

Verwende keine ungeprüften Wörterbuchdateien.

Beachte die separaten Lizenzbedingungen der einzelnen Wörterbücher.

Bei komplexer deutscher Wortzusammensetzung und türkischer Morphologie die tatsächlichen Fähigkeiten von zspell testen und bekannte Einschränkungen dokumentieren.

## 7. Persönliches Wörterbuch

Implementiere ein persistentes Benutzerwörterbuch.

Funktionen:

- Neues Wort hinzufügen
- Wort entfernen
- Alle eigenen Wörter anzeigen
- Sprache pro Eintrag speichern
- Dauerhaft ignorierte Wörter verwalten
- Groß-/Kleinschreibung sinnvoll berücksichtigen

Persönliche Einträge müssen auch dann berücksichtigt werden, wenn die verwendete zspell-Version keine direkte Laufzeitänderung eines bereits geladenen Dictionary-Objekts unterstützt.

Verwende hierfür gegebenenfalls eine separate kontrollierte Akzeptanzliste oder baue das Wörterbuch bei Änderungen neu auf.

Keine Änderungen an den Originalwörterbüchern vornehmen.

## 8. Figuren- und Ortsnamen integrieren

MiraNovel besitzt bereits zentrale Informationen über Figuren, Orte und andere Codex-Einträge.

Diese Namen müssen in der Rechtschreibprüfung berücksichtigt werden.

Beispiele:

- Figur: Mehmet
- Figur: Ayşe
- Ort: Karaköy
- Ort: Çanakkale
- Fantasiename: Eldarion

### Umsetzung

Lies Eigennamen über die bestehenden zentralen Datenmodelle.

Keine zweite unabhängige Figuren- oder Ortsdatenbank erstellen.

Wenn eine Figur umbenannt wird, muss die Rechtschreibprüfung bei der nächsten Analyse automatisch den aktuellen Namen berücksichtigen.

Persönliche Wörter und projektbezogene Eigennamen müssen getrennte Datenquellen bleiben.

## 9. TipTap-Editor integrieren

Erweitere den bestehenden Editor um Rechtschreibmarkierungen.

### Darstellung

- Rechtschreibfehler: dezente rote Wellenlinie
- Ignorierte Wörter: keine Markierung
- Eigennamen: keine Markierung
- Aktuelles Wort während des Tippens: erst nach einer kurzen Pause prüfen

### Interaktion

Beim Anklicken eines fehlerhaften Wortes öffnet sich ein kleines Kontextmenü.

Funktionen:

- Fehler anzeigen
- Wort ignorieren
- Immer ignorieren
- Zum Wörterbuch hinzufügen
- Sprache prüfen oder ändern
- Später Korrekturvorschläge anzeigen

Verwende TipTap-/ProseMirror-Decorations für die Markierungen.

Ändere nicht automatisch den Dokumentinhalt.

### Positionen korrekt behandeln

zspell liefert Byteoffsets zum geprüften UTF-8-Text.

React und TipTap verwenden andere Positionskonzepte.

Implementiere deshalb eine zuverlässige Offset-Zuordnung zwischen:

- Rust-UTF-8-Bytes
- JavaScript-UTF-16-Codeeinheiten
- TipTap-/ProseMirror-Dokumentpositionen

Die Zuordnung muss auch bei deutschen Umlauten, türkischen Sonderzeichen, Emojis, Absätzen und verschachtelten Textformatierungen korrekt funktionieren.

Prüfe ausschließlich den sichtbaren Dokumenttext.

HTML-Tags, Attribute und interne Dokumentmetadaten dürfen nicht als normaler Manuskripttext analysiert werden.

## 10. Performance und Hintergrundanalyse

Die Rechtschreibprüfung muss auch bei langen Romanen flüssig funktionieren.

Implementiere:

- Debouncing nach Texteingaben
- Initialwert beispielsweise 400 ms
- Prüfung nur veränderter Textbereiche, soweit möglich
- Asynchrone Verarbeitung über geeignete Rust-Worker
- Abbruch beziehungsweise Entwertung veralteter Analysen
- Versionskennung pro Analyse
- Caching bereits geprüfter Textabschnitte

Veraltete Ergebnisse dürfen nicht mehr in den Editor übernommen werden.

Keine vollständige Projektanalyse bei jedem Tastendruck.

Ein manueller Projekt-Gesamtcheck muss unabhängig von der Liveprüfung verfügbar sein.

## 11. Analysemodell

Verwende ein einheitliches serialisierbares Ergebnisformat.

Beispiel:

```rust
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpellingError {
    pub word: String,
    pub start_byte: usize,
    pub end_byte: usize,
    pub language: String,
    pub rule_id: String,
    pub message: String,
}
```

Ergänze bei Bedarf:

- Dokument-ID
- Analyseversion
- Schweregrad
- Fehlerkategorie
- Vorschläge
- Quellsegment-ID

Das Ergebnis muss eindeutig dem geprüften Textstand zugeordnet werden können.

## 12. Tauri-Commands

Integriere zspell in die bestehenden Commands.

Insbesondere:

`lektorat_analyze` muss den neuen Provider verwenden können.

`lektorat_cancel` muss veraltete Analysen abbrechen beziehungsweise deren Ergebnisse entwerten.

`lektorat_dict_add`, `lektorat_dict_remove` und `lektorat_dict_list` müssen mit dem persönlichen Wörterbuch verbunden werden.

`lektorat_engine_status` muss anzeigen können, ob zspell verfügbar und ein passendes Wörterbuch geladen ist.

`lektorat_packs_list` soll verfügbare und installierte Sprachpakete anzeigen.

Keine neuen parallelen Command-APIs erstellen, wenn vorhandene Commands erweitert werden können.

## 13. Einstellungen

Ergänze die bestehenden Lektorat-Einstellungen um:

**Rechtschreibprüfung**

- Aktiviert / Deaktiviert
- Liveprüfung
- Standardsprache
- Automatische Prüfung beim Speichern
- Eigennamen berücksichtigen
- Persönliches Wörterbuch verwenden

**Sprachpakete**

- Deutsch
- Englisch
- Türkisch
- Weitere installierte Sprachen

**Analyse**

- Aktuelle Szene prüfen
- Aktuelles Kapitel prüfen
- Gesamtes Manuskript prüfen

Die Einstellungen müssen dauerhaft gespeichert werden.

Projektbezogene Spracheinstellungen und globale Benutzerpräferenzen sauber voneinander trennen.

## 14. Keine KI und keine Cloud

Die gesamte Rechtschreibprüfung muss vollständig lokal ausgeführt werden.

Verboten:

- Externe KI-APIs
- Cloud-Rechtschreibdienste
- Uploads von Manuskriptinhalten
- Java-basierte Hintergrundserver
- Undokumentierte Telemetrie

Wörterbücher können optional heruntergeladen werden, wenn der Benutzer dies ausdrücklich auslöst.

Die eigentliche Textprüfung muss danach vollständig offline funktionieren.

## 15. Tests

Implementiere automatisierte Tests für folgende Fälle:

1. Korrekte deutsche Wörter.
2. Fehlerhafte deutsche Wörter.
3. Deutsche Umlaute und ß.
4. Englische Wörter.
5. Türkische Sonderzeichen: ğ, ş, ı, İ, ö, ü, ç.
6. Deutsche zusammengesetzte Wörter.
7. Persönliche Wörterbucheinträge.
8. Projektbezogene Figuren- und Ortsnamen.
9. Sprachwechsel während der Bearbeitung.
10. Fehlende Wörterbuchdateien.
11. Beschädigte Wörterbuchdateien.
12. Sehr lange Manuskripttexte.
13. Analyse nach Textänderung.
14. Abbruch veralteter Analysen.
15. UTF-8-/UTF-16-Offsetkonvertierung.
16. Emojis und Unicode außerhalb der BMP.
17. Text mit HTML-Formatierungen.
18. Neustart mit gespeicherten Einstellungen.
19. Vollständiger Offlinebetrieb.
20. Keine Veränderung der gespeicherten Manuskripttexte.

Verwende kontrollierte Testwörterbücher und ergänze Integrationstests mit tatsächlichen Sprachpaketen.

## 16. Qualitätssicherung

Führe aus:

```bash
cd src-tauri

cargo fmt --check
cargo check
cargo test
cargo clippy --all-targets
```

Prüfe außerdem:

- TypeScript
- React-Build
- Vorhandene Frontend-Tests
- Tauri-Integration
- Windows-/Linux-Kompatibilität

Behebe alle durch die Integration entstandenen Fehler.

## 17. Ergebnisbericht

Dokumentiere nach Fertigstellung:

- Installierte zspell-Version
- Geänderte Rust-Dateien
- Geänderte React-Dateien
- Integrierte Sprachen
- Wörterbuchverwaltung
- Persönliches Wörterbuch
- Atlas-Anbindung
- Performance-Messungen
- Testergebnisse
- Einschränkungen
- Lizenzhinweise

## 18. Verbindliche Vorgaben

**Keine bestehenden Lektorat-Funktionen entfernen.**

Weitere Anforderungen:

- Die vorhandene Lektorat-Lizenzverwaltung erhalten.
- Keine Änderungen an bestehenden `.miranovel`-Projektdaten vornehmen.
- Keine automatische Textkorrektur ohne Benutzeraktion.
- Keine neue unabhängige Datenhaltung für Figuren oder Orte.
- Keine KI verwenden.
- Keine Cloud verwenden.
- Keine vorhandenen Tauri-Commands unnötig umbenennen.
- Keine Testdaten in echten Benutzerprojekten erzeugen.

## Endziel

MiraNovel besitzt eine native, vollständig offlinefähige Rust-Rechtschreibprüfung auf Basis von zspell.

Rechtschreibfehler werden beim Schreiben erkannt und direkt im TipTap-Editor markiert.

Der Benutzer kann Wörter ignorieren, eigene Wörter hinzufügen und verschiedene Sprachen verwenden.

Die Architektur bleibt modular und kann später um Grammatikprüfung, Stilprüfung und regelbasierte Romananalyse erweitert werden.

**Wichtig: Implementiere die Rechtschreibprüfung tatsächlich. Beschränke dich nicht auf Architektur, Platzhalter, Mock-Daten oder eine bloße Dokumentation.**