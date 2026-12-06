# MiraNovel – Eigenständiges .miranovel-Projektdateiformat entwickeln

## Projektumgebung

- Anwendung: MiraNovel
- Backend: Rust
- Desktop-Framework: Tauri 2
- Frontend: React / TypeScript
- Zielsysteme: Windows, Linux, später macOS

## 1. Ziel

Entwickle ein eigenständiges MiraNovel-Projektdateiformat mit der Endung `.miranovel`.

**Ein Projekt = eine Datei.**

Wenn der Benutzer eine `.miranovel`-Datei öffnet, muss MiraNovel das vollständige Projekt laden – einschließlich aller Kapitel, Szenen, Figuren, Orte, Beziehungen, Metadaten, Recherchen und Einstellungen.

Die Datei darf vom Betriebssystem nicht standardmäßig als ZIP-Datei behandelt werden.

Es darf nicht erforderlich sein, das Projekt manuell zu entpacken.

## 2. Eigenes Dateiformat

Implementiere einen versionierten Container mit einem proprietären Dateikopf.

Vorgeschlagene Dateistruktur:

```text
MIRANOVEL FILE
├── Magic Header
│   ├── Signature: MIRANOVEL
│   ├── Format-Version
│   ├── Container-Version
│   ├── Flags
│   └── Payload-Information
│
└── ZIP-Payload
    ├── manifest.json
    ├── project.json
    ├── binder.json
    │
    ├── documents/
    │   ├── scene-001.miramark
    │   ├── scene-002.miramark
    │   └── ...
    │
    ├── metadata/
    ├── codex/
    │   ├── characters/
    │   ├── locations/
    │   └── relationships/
    │
    ├── research/
    ├── assets/
    ├── settings/
    └── history/
```

Diese Struktur ist ein Zielkonzept. Prüfe zunächst das tatsächliche MiraNovel-Datenmodell und übernehme alle bestehenden relevanten Dateien und Verzeichnisse.

Keine vorhandenen Projektdaten dürfen durch die neue Containerstruktur verloren gehen.

### Dateikopf

Definiere ein eindeutig dokumentiertes binäres Headerformat.

Beispiel:

- Magic Bytes: `MIRANOVEL`
- Formatversion: 1
- Container-Typ
- Flags für optionale Funktionen
- Länge und Position des Payloads

Beachte:

- Header muss vor dem ZIP-Payload liegen.
- Die Datei darf nicht mit der üblichen ZIP-Signatur beginnen.
- ZIP-Payload muss von Rust zuverlässig gelesen werden können.
- Verwende keinen undokumentierten Offset-Hack.
- Berücksichtige, dass manche Archivprogramme eingebettete ZIP-Inhalte trotzdem erkennen können.

## 3. Vollständiges Laden

Beim Öffnen einer `.miranovel`-Datei soll MiraNovel:

1. Die Datei erkennen.
2. Den Magic Header validieren.
3. Die Formatversion überprüfen.
4. Die Containerstruktur lesen.
5. Die Integrität der Inhalte prüfen.
6. Projektkonfiguration laden.
7. Binder-Hierarchie rekonstruieren.
8. Alle Kapitel und Szenen zuordnen.
9. Figuren, Orte und Beziehungen laden.
10. Recherchematerialien und Metadaten wiederherstellen.
11. Projekteinstellungen übernehmen.
12. Die zentrale Datenverwaltung initialisieren.
13. Die gesamte Projektstruktur im Frontend anzeigen.

Wichtig: Die Verbindungen zwischen Binder, Inspector, Figuren-Atlas, Orts-Atlas und Szenen-Intelligenz müssen erhalten bleiben.

Verwende stabile IDs und Beziehungen. Erzeuge beim erneuten Öffnen keine neuen IDs für bereits vorhandene Elemente.

## 4. Speichern

Beim Speichern muss die komplette Projektdatei aktualisiert werden.

Anforderungen:

- Alle aktuellen Änderungen berücksichtigen.
- Niemals direkt eine vorhandene Datei ungesichert überschreiben.
- Neue Datei zunächst temporär erstellen.
- Container vollständig validieren.
- Daten auf Konsistenz prüfen.
- Anschließend sicher ersetzen.
- Bei Fehlern die vorherige funktionierende Version erhalten.

Berücksichtige Betriebssystemunterschiede bei atomarem Dateiaustausch und Dateisperren.

Ein Speichervorgang darf keine beschädigte `.miranovel`-Datei hinterlassen.

## 5. Arbeitsweise während der Bearbeitung

Untersuche, ob die bestehende Architektur einen Arbeitsordner oder direkten Containerzugriff verwendet.

Bevorzugte Lösung:

- `.miranovel` ist die einzige vom Benutzer verwaltete Projektdatei.
- MiraNovel arbeitet intern mit einer kontrollierten, privaten Arbeitskopie oder einer geeigneten Zwischenspeicherung.
- Der Benutzer muss keine Dateien entpacken.
- Änderungen werden zuverlässig zurück in den Projektcontainer gespeichert.
- Nicht gespeicherte Änderungen müssen erkannt werden.
- Bei einem Programmabsturz soll eine Wiederherstellung möglich sein.

Der Arbeitsordner muss projektspezifisch, vor ungewollten Zugriffen geschützt und von anderen Projekten getrennt sein.

Verwende keine permanent sichtbaren, unkontrollierten Entpackordner neben der Projektdatei.

## 6. Betriebssystemintegration

### Windows

Registriere die Dateiendung `.miranovel` als MiraNovel-Projektdatei.

Anforderungen:

- Eigenes MiraNovel-Dateisymbol
- Dateityp: „MiraNovel-Projekt“
- Doppelklick startet MiraNovel
- Übergabe des vollständigen Dateipfades
- Datei wird direkt als Projekt geöffnet

Prüfe die korrekte Registrierung im Windows-Installer und die Behandlung bereits laufender MiraNovel-Instanzen.

### Linux

Erstelle eine MIME-Type-Definition, beispielsweise:

`application/x-miranovel-project`

Berücksichtige:

- Magic-Byte-Erkennung
- Dateizuordnung
- Desktop-Integration
- Eigenes Dateisymbol
- Öffnen durch Doppelklick

### macOS

Bereite die Dateitypregistrierung über die entsprechenden Bundle-Einstellungen vor.

## 7. Bestehende Projekte unterstützen

MiraNovel besitzt bereits Projektordner und Importfunktionen.

Die neue Architektur muss bestehende Projekte weiterhin unterstützen.

Implementiere:

- Öffnen alter Projektordner
- Import bisheriger `.miranovel`-Dateien
- Erkennung verschiedener Dateiformatversionen
- Verlustfreie Konvertierung in das neue Containerformat
- Sinnvolle Fehlermeldungen bei nicht unterstützten Formaten

Achtung: Die bisherige Implementierung verwendet möglicherweise `.miranovel` sowohl für Verzeichnisse als auch für Dateien.

Untersuche diesen Konflikt und löse ihn ausdrücklich.

Bestehende Projekte dürfen nicht automatisch gelöscht oder überschrieben werden.

## 8. Sicherheit

Validiere alle Containerinhalte vor ihrer Verwendung.

Berücksichtige insbesondere:

- ZIP-Slip beziehungsweise Pfadtraversierung
- ZIP-Bombs
- Sehr große Einzeldateien
- Zu viele Archiv-Einträge
- Doppelte oder widersprüchliche Dateinamen
- Beschädigte Archive
- Ungültige JSON-Dateien
- Manipulierte IDs und Referenzen
- Symbolische Links
- Unbekannte Formatversionen

Setze sinnvolle Größen- und Ressourcenlimits.

Ein manipuliertes Projekt darf keine Dateien außerhalb des erlaubten Arbeitsbereichs überschreiben.

## 9. Rust-Architektur

Entwickle eine klar getrennte Implementierung, beispielsweise:

```text
src-tauri/src/core/project_container/
├── mod.rs
├── header.rs
├── reader.rs
├── writer.rs
├── manifest.rs
├── validation.rs
├── migration.rs
└── tests.rs
```

Nutze vorhandene Rust-Bibliotheken, sofern sie geeignet sind.

Trenne Containerformat, Dateisystemoperationen und Projektdatenmodell sauber voneinander.

Bewahre bestehende Tauri-Commands nach Möglichkeit.

## 10. Tests

Erstelle automatisierte Tests für:

1. Neues Projekt erstellen.
2. Projekt als `.miranovel` speichern.
3. Datei erneut öffnen.
4. Alle Kapitel und Szenen vergleichen.
5. Figuren und Orte vergleichen.
6. Beziehungen und stabile IDs überprüfen.
7. Metadaten vollständig vergleichen.
8. Bilder und Recherchematerialien vergleichen.
9. Große Projekte öffnen.
10. Beschädigte Container erkennen.
11. Speichervorgänge unterbrechen.
12. Bestehende Projekte migrieren.
13. Dateien mit alten Formatversionen lesen.
14. Fehlende oder ungültige Projektbestandteile erkennen.
15. Dateitypregistrierung unter Windows und Linux prüfen.

Führe einen vollständigen Roundtrip-Test durch:

**Projekt erstellen → Inhalte speichern → Anwendung schließen → Datei erneut öffnen → sämtliche Daten vergleichen.**

Nicht nur die Anzahl der Dokumente prüfen, sondern auch deren Inhalte, IDs, Verknüpfungen und Metadaten.

## 11. Umsetzung

Arbeite in dieser Reihenfolge:

**Phase 1:** Bestehende Projektarchitektur und Datenformate analysieren.

**Phase 2:** Containerformat und Versionsmodell spezifizieren.

**Phase 3:** Rust-Reader und -Writer implementieren.

**Phase 4:** Bestehende Projektverwaltung integrieren.

**Phase 5:** Automatisches Speichern und Wiederherstellung absichern.

**Phase 6:** Windows- und Linux-Dateizuordnung implementieren.

**Phase 7:** Migration und vollständige Tests durchführen.

Keine bestehende Funktion entfernen und keine bisherige Projektdatei ohne ausdrückliche Zustimmung konvertieren.

## 12. Abschlussbericht

Dokumentiere:

- Welche Dateien geändert wurden
- Die genaue Containerstruktur
- Header und Formatversion
- Behandlung bisheriger Projekte
- Speicher- und Wiederherstellungsstrategie
- Betriebssystemintegration
- Ergebnisse der Tests
- Noch vorhandene Einschränkungen

**Endziel: MiraNovel soll seine eigenen Projektdateien wie eine professionelle Schreibsoftware verwalten. Der Benutzer sieht und öffnet genau eine `.miranovel`-Datei und erhält jederzeit sein vollständiges Projekt zurück.**