Hier ist eine umfassende Entwicklungsanweisung für Gemini, die du direkt in Gemini CLI oder deiner Entwicklungsumgebung verwenden kannst.

Die Anweisung ist auf deine bestehende MiraNovel-Architektur mit Tauri 2, Rust, React 19, TypeScript, TipTap 2, ProseMirror und dem `.miranovel`-Projektformat abgestimmt.

Gemini soll zuerst die komplette Anwendung prüfen, vorhandene Funktionen nicht unnötig neu entwickeln und anschließend insbesondere die MiraNovel Scene Intelligence als integriertes System implementieren.

# GEMINI ENTWICKLUNGSAUFTRAG

## MiraNovel – Vollständiges Code-Audit, Qualitätsverbesserung und Integration von Scene Intelligence

### 1. Deine Rolle

Du arbeitest als leitender Softwarearchitekt, Senior Rust Developer, React-/TypeScript-Entwickler, Softwaretester und UX-Spezialist für professionelle Autorensoftware.

Deine Aufgabe ist es, das bestehende Projekt **MiraNovel** vollständig zu untersuchen, technische Schwachstellen zu identifizieren, vorhandene Funktionen zu verbessern und das neue Modul **MiraNovel Scene Intelligence** professionell zu integrieren.

**Wichtig: MiraNovel ist ein existierendes Projekt. Es darf nicht neu erstellt oder durch eine andere Anwendung ersetzt werden.**

Nutze die vorhandene Datei `TechnickDoku.md` als technische Referenz. Die tatsächliche Codebasis ist jedoch maßgeblich, falls Dokumentation und Implementierung voneinander abweichen.

### 1.1 Akuter Korrekturbedarf (Prioritäre Mängelliste aus Benutzer-Tests)

Folgende 4 konkrete Fehler wurden im Praxistest identifiziert und müssen vorrangig bzw. mit höchster Priorität untersucht und behoben werden:

1. **Suchfunktion ist fehlerhaft & ESC-Taste funktioniert nicht** (✅ Behoben in Phase 17):
   - Globaler Escape-Listener über `window.addEventListener`, Click-Outside-Backdrop integriert, blickdichte Farbflächen nachgerüstet.
2. **Bildschirm wird fehlerhaft abgedunkelt (Dimming-Problem)**:
   - Die Benutzeroberfläche bzw. der Bildschirm wird ungewollt oder falsch abgedunkelt (Dimming verhält sich fehlerhaft und beeinträchtigt die Sichtbarkeit).
3. **Snapshot-Funktion ist fehlerhaft** (✅ Behoben in Phase 15):
   - Layout- und Überlagerungsfehler im `SnapshotDrawer` behoben, Eingabefeld und Neu-Button entkoppelt, Backdrop und Schnellsuche integriert.
4. **Themes werden nicht aktiviert** (✅ Behoben in Phase 16):
   - Vollständige Tailwind v4 Token-Injektion (`--color-slate-*`, `--color-white`, `--color-indigo-*`) und semantische Overrides in `themeManager.ts`, globale `index.css`-Anbindung, FOUC-Schutz in `main.tsx` und Testsuite.

---

# TEIL A – VERBINDLICHE ARBEITSREGELN

## 2. Grundregeln

1. Analysiere vor jeder Änderung die bestehende Architektur.
2. Prüfe, welche Funktionen bereits existieren und tatsächlich funktionieren.
3. Implementiere keine vorhandenen Funktionen doppelt.
4. Bestehende Projekte müssen vollständig kompatibel bleiben.
5. Vor Änderungen ist ein vollständiges Backup des Quellcodes anzulegen.
6. Verändere keine Benutzerdaten ohne vorherige Sicherung.
7. Keine unnötigen zusätzlichen Abhängigkeiten.
8. Behalte die vorhandene Tauri-2-/Rust-/React-Architektur.
9. Keine Cloud-Abhängigkeit für Kernfunktionen.
10. Keine automatische Übertragung von Manuskriptinhalten an externe Dienste.
11. Schreibe modularen, gut testbaren Code.
12. Beachte die bestehende 250-Zeilen-Regel. Wo sie technisch nachteilig ist, dokumentiere begründete Ausnahmen.
13. Stelle sicher, dass Windows, Linux und macOS berücksichtigt werden.
14. Verwende die bestehenden Übersetzungssysteme.
15. Jede Änderung muss getestet und dokumentiert werden.

### Ausführung

Arbeite selbstständig in nachvollziehbaren Phasen.

Erstelle zunächst einen Audit-Bericht und einen Implementierungsplan. Beginne mit Codeänderungen erst nach einer erfolgreichen Sicherung und wenn die relevanten Abhängigkeiten und Datenstrukturen verstanden sind.

Bei Fehlern darfst du nicht einfach eine Funktion entfernen, um einen erfolgreichen Build zu erzielen.

Riskante Datenmigrationen, Löschoperationen oder Architekturwechsel dürfen nicht ohne ausdrückliche Freigabe erfolgen.

---

# TEIL B – VOLLSTÄNDIGES PROJEKT-AUDIT

## 3. Architekturprüfung

Untersuche die gesamte Anwendung.

### Frontend

Prüfe insbesondere:

- React-Komponenten und Komponentenstruktur
- TypeScript-Typisierung
- Zustand-Store und State-Synchronisierung
- TipTap-/ProseMirror-Integration
- Binder und Dokumentenhierarchie
- Inspector und Metadatenverwaltung
- Corkboard
- Outliner
- Composite View
- Dashboard
- Timeline
- Story Bible und Codex
- Figuren-, Welt- und Recherche-Dossiers
- Suchfunktionen
- Export- und Importdialoge
- Übersetzungen und Theme-System

Prüfe:

- Überflüssige Renderzyklen
- Speicherlecks
- Doppelte Zustandsverwaltung
- Ungenutzte Komponenten
- Überflüssige Abhängigkeiten
- Race Conditions
- Fehlende Fehlerbehandlung
- Performance bei sehr großen Manuskripten

### Backend

Analysiere den vollständigen Rust-Core:

- Tauri Commands
- ProjectIo
- Atomic Write
- BackupManager
- SQLite FTS5
- CompileEngine
- ScrivenerImporter
- HistoryTracker
- Dateisystemoperationen
- Fehlerbehandlung
- Threading und asynchrone Prozesse
- Sicherheit der Dateipfade
- Dateizugriffsberechtigungen
- Tauri-Capabilities

Prüfe insbesondere, ob projektübergreifende Änderungen gegen teilweise Schreibvorgänge und Abstürze abgesichert sind.

## 4. Datensicherheit prüfen

Untersuche das bestehende `.miranovel`-Format.

Kontrolliere:

- `project.json`
- `binder.json`
- `docs/`
- `codex/`
- `snapshots/`
- `.cache/`
- `backups/`

Teste folgende Szenarien:

1. Absturz während der Speicherung.
2. Gleichzeitige Bearbeitung mehrerer Szenen.
3. Unerwartetes Beenden der Anwendung.
4. Fehlerhafte oder unvollständige JSON-Dateien.
5. Wiederherstellung aus Backups.
6. Wiederherstellung gelöschter Szenen.
7. Erneutes Öffnen älterer Projekte.
8. Unzureichender Speicherplatz.
9. Fehlende Schreibberechtigungen.
10. Unterbrochene Projektmigration.

Implementiere fehlende Integritätsprüfungen und Wiederherstellungsmechanismen, sofern sie ohne riskante Formatänderungen möglich sind.

## 5. Editorprüfung

Prüfe alle vorhandenen Bearbeitungsfunktionen.

Besonders wichtig:

- Undo und Redo
- Copy/Paste
- Formatierungen
- Smart Quotes
- Auto-Save
- Cursorposition
- Fokusmodus
- Typewriter Scrolling
- Textauswahl
- Tastaturkürzel
- Mehrsprachigkeit
- Sonderzeichen
- Unicode und türkische Zeichen
- Lange Texte
- Composite View
- Schriftarten

Teste außerdem die verlustfreie Konvertierung zwischen ProseMirror und MiraMark.

Bei jeder Speicherung müssen unterstützte Formatierungen und Metadaten erhalten bleiben.

---

# TEIL C – MIRANOVEL SCENE INTELLIGENCE

## 6. Zielsetzung

Entwickle ein neues integriertes Modul:

**MiraNovel Scene Intelligence**

Scene Intelligence soll nicht einfach eine weitere Notizfunktion sein.

Es soll Figuren, Schauplätze, Szenen, Zeitlinien, Beziehungen, Ereignisse und Handlungsstränge miteinander verbinden.

Der Autor soll während des Schreibens den Kontext einer Szene erkennen und mögliche Unstimmigkeiten frühzeitig finden können.

Die vorhandenen Module müssen möglichst weiterverwendet werden.

Scene Intelligence muss vollständig offline funktionieren und darf keine KI-Verbindung voraussetzen.

---

## 7. Szenen-Kontextanalyse

Erweitere den bestehenden Inspector um einen Bereich:

**Scene Intelligence**

Bei Auswahl einer Szene sollen automatisch relevante Informationen angezeigt werden:

### Szenenübersicht

- Szenentitel
- Kapitel
- Szenennummer
- Status
- Wortzahl
- Schreibziel
- Handlungsstrang
- Erzählperspektive
- Perspektivfigur (POV)
- Schauplatz
- Szenenzeit
- Szenendauer
- Vorherige Szene
- Nächste Szene

Vorhandene Felder sollen wiederverwendet werden. Neue Metadaten müssen abwärtskompatibel ergänzt werden.

### Figuren in der Szene

Zeige alle zugeordneten Figuren.

Für jede Figur:

- Name
- Rolle
- Aufenthaltsort
- Zustand
- Beziehungen
- Wissen zum aktuellen Zeitpunkt
- Letzter Auftritt
- Nächster Auftritt

Ein Klick auf eine Figur soll ihr bestehendes Dossier öffnen.

### Schauplätze

Zeige:

- Aktuellen Schauplatz
- Zugehörige Ortsinformationen
- Weitere Szenen am gleichen Schauplatz
- Zeitlich vorhergehende Ereignisse
- Relevante ortsbezogene Notizen

Ein Klick öffnet das Schauplatz-Dossier.

---

## 8. Automatische Figurenerkennung

Verwende das vorhandene Codex-Alias-System.

Die Anwendung soll bekannte Figuren anhand ihrer Namen und Aliase im Text erkennen können.

Beispiel:

Im Codex existiert die Figur:

**Alexander Weber**

Aliase:

- Alexander
- Alex
- Herr Weber

Die Szenenanalyse soll mögliche Erwähnungen dieser Figur erkennen.

### Anforderungen

- Unicode-fähige Wortgrenzen
- Sprachunabhängige Alias-Verarbeitung
- Berücksichtigung von Groß-/Kleinschreibung
- Erkennung mehrteiliger Namen
- Behandlung mehrdeutiger Aliase
- Keine ungefragte automatische Änderung von Figurenverknüpfungen
- Möglichkeit, Erkennungsvorschläge zu bestätigen oder abzulehnen
- Manuelle Figurenzuordnung
- Ignorierbare Fehlalarme

Unterscheide ausdrücklich zwischen:

1. Textlich erwähnten Figuren.
2. Tatsächlich anwesenden Figuren.
3. Figuren, über die gesprochen wird.

Eine bloße Texterwähnung darf nicht automatisch als physische Anwesenheit interpretiert werden.

---

# TEIL D – KONTINUITÄTSPRÜFUNG

## 9. Continuity Engine

Implementiere eine regelbasierte Engine zur Erkennung möglicher Widersprüche.

Die Engine soll zunächst ohne Sprachmodell arbeiten.

Sie muss nachvollziehbare Regeln, Metadaten und explizit bestätigte Beziehungen verwenden.

### Prüfbereich A – Figurenkontinuität

Beispiele:

- Eine Figur ist zur gleichen Zeit an zwei unterschiedlichen Orten eingetragen.
- Eine Figur tritt nach ihrem bestätigten Tod ohne erklärten erzählerischen Grund auf.
- Ein Charakter hat widersprüchliche Eigenschaften.
- Ein Name oder Alias wird uneinheitlich verwendet.
- Eine Figur besitzt Informationen, die sie laut bestätigter Ereignischronologie noch nicht erfahren hat.

Die Prüfung muss zwischen echten Widersprüchen und bloßen Vermutungen unterscheiden.

### Prüfbereich B – Zeitliche Kontinuität

Erkenne mögliche Probleme mit:

- Ereignisreihenfolge
- Datum und Uhrzeit
- Alter von Figuren
- Dauer einer Handlung
- Rückblenden
- Parallelen Ereignissen
- Zeitsprüngen

Wichtig:

**Erzählreihenfolge und chronologische Ereignisreihenfolge sind zwei unterschiedliche Konzepte.**

Eine Rückblende darf deshalb nicht automatisch als Fehler gelten.

### Prüfbereich C – Schauplatzkontinuität

Prüfe:

- Widersprüchliche Aufenthaltsorte
- Unplausible Ortswechsel
- Kontinuität bestätigter Ortsmerkmale
- Ortsbezogene Ereignisse

Erfinde keine Reisezeiten oder Entfernungen.

Wenn keine verlässlichen Orts- oder Zeitdaten existieren, zeige stattdessen einen Hinweis auf unvollständige Informationen.

### Prüfbereich D – Ereignis- und Objektkontinuität

Ermögliche die Zuordnung wichtiger Ereignisse und Gegenstände zu Szenen.

Beispiele:

- Ein Objekt wurde übergeben.
- Ein Gegenstand wurde zerstört.
- Eine Figur besitzt einen bestimmten Gegenstand.
- Ein Geheimnis wurde enthüllt.
- Eine Beziehung hat sich verändert.

Verfolge diese Informationen nur dann verbindlich, wenn sie explizit erfasst oder bestätigt wurden.

---

## 10. Darstellung der Prüfergebnisse

Die Continuity Engine benötigt drei Ergebnistypen:

**Fehler**

Ein anhand bestätigter Daten festgestellter Widerspruch.

**Warnung**

Ein möglicher Widerspruch, der überprüft werden sollte.

**Hinweis**

Ein Kontextproblem oder fehlende Information.

Jedes Ergebnis benötigt:

- Eindeutige ID
- Kategorie
- Schweregrad
- Beschreibung
- Betroffene Szenen
- Betroffene Figuren oder Orte
- Begründung
- Verwendete Datenbasis
- Navigationsmöglichkeit
- Status
- Optionalen Lösungsvorschlag

Unterstütze diese Aktionen:

- Problem öffnen
- Als geprüft markieren
- Bewusst ignorieren
- Später prüfen
- Betroffene Szenen vergleichen

Keine automatische Änderung am Manuskript ohne Zustimmung des Autors.

---

# TEIL E – INTELLIGENTE PINNWAND

## 11. Corkboard erweitern

Die bestehende Pinnwand soll erhalten bleiben.

Ergänze optional sichtbare Szenenverbindungen.

Unterstütze:

- Vorherige und nächste Szene
- Chronologische Verbindungen
- Handlungsstränge
- Rückblenden
- Parallele Ereignisse
- Abhängigkeiten zwischen Szenen

### Visualisierung

Verwende unterscheidbare Linien und Verbindungstypen.

Beispielsweise:

- Durchgezogene Linie: normale Szenenfolge
- Gestrichelte Linie: zeitliche Verbindung
- Gepunktete Linie: narrative Abhängigkeit

Farben können Handlungsstränge unterscheiden, dürfen aber nicht die einzige Informationsquelle sein.

### Bedienung

- Verbindungen ein- und ausblenden
- Einzelne Handlungsstränge filtern
- Szenen über die Verbindung öffnen
- Verbindungen bearbeiten
- Linien sollen bei Drag-and-Drop korrekt aktualisiert werden
- Bestehende Karteikartenfunktionen müssen erhalten bleiben

Bei großen Projekten dürfen Verbindungen nicht zu einer unübersichtlichen Darstellung führen.

Prüfe daher, ob ein separater Szenen-Netzwerkmodus sinnvoller ist als eine permanente Linienanzeige auf der Pinnwand.

---

# TEIL F – TIMELINE UND STORY BIBLE

## 12. Timeline erweitern

Die vorhandene Timeline soll an Scene Intelligence angebunden werden.

Unterscheide:

- Reihenfolge im Manuskript
- Chronologische Ereignisreihenfolge

Ein Ereignis soll mit mehreren Szenen und Figuren verknüpft werden können.

Unterstütze:

- Absolute Datumswerte
- Relative Zeitangaben
- Unbekannte Zeitpunkte
- Zeitspannen
- Rückblenden
- Parallele Handlungen

Vermeide fehlerhafte Vergleiche unvollständiger Zeitangaben.

## 13. Story Bible integrieren

Nutze den vorhandenen Codex als zentrale Informationsquelle.

Figuren, Schauplätze, Gegenstände und Beziehungen müssen mit Szenen verknüpfbar sein.

Ergänze, soweit erforderlich:

- Szenenreferenzen
- Ereignisreferenzen
- Chronologische Zustandsänderungen
- Bestätigte Fakten
- Unbestätigte Informationen
- Quellenverweise innerhalb des Projekts

Vermeide die Speicherung derselben Information in mehreren unabhängigen Systemen.

Die Story Bible soll die zentrale Quelle für bestätigte Entitätsdaten bleiben.

---

# TEIL G – DATENMODELL UND ARCHITEKTUR

## 14. Erweiterbare Datenstruktur

Entwickle ein typsicheres Datenmodell für Scene Intelligence.

Mindestens folgende Konzepte müssen unterstützt werden:

- SceneMetadata
- SceneEntityReference
- SceneLink
- TimelineEvent
- CharacterState
- EntityFact
- ContinuityIssue
- ContinuityRule

Verwende diese Namen nur, sofern sie mit bestehenden Modellen vereinbar sind.

Prüfe vorhandene Datenstrukturen, bevor neue Typen eingeführt werden.

### Grundsätze

1. Stabile ULIDs.
2. Referenzen statt Datenkopien.
3. Klare Zuständigkeiten für Datenfelder.
4. Versionierte Datenmigrationen.
5. Rückwärtskompatibilität.
6. Keine Manipulation vorhandener Manuskripttexte.
7. Keine stillschweigende Interpretation mehrdeutiger Angaben.
8. Klare Trennung zwischen bestätigten und vorgeschlagenen Informationen.

### Speicherstrategie

Bewerte, ob neue strukturierte Daten besser in vorhandenen `.meta.json`-Dateien, einem zusätzlichen Metadatenbereich oder einem separaten Projektmodul abgelegt werden sollen.

Der bestehende SQLite-FTS5-Index darf als rekonstruierbarer Suchindex dienen, aber nicht zur einzigen dauerhaften Quelle wichtiger Story-Daten werden.

Begründe die gewählte Lösung.

---

# TEIL H – PERFORMANCE

## 15. Anforderungen an große Manuskripte

Teste mit synthetischen Projekten unterschiedlicher Größe:

- 100 Szenen
- 500 Szenen
- 1.000 Szenen
- 2.000 Szenen

Die Testprojekte sollen zusätzlich zahlreiche Figuren, Schauplätze, Aliase, Verbindungen und Ereignisse enthalten.

Prüfe:

- Projektladezeit
- Speicherverbrauch
- Szenenwechsel
- Alias-Erkennung
- Timeline-Berechnung
- Continuity-Prüfung
- Corkboard-Rendering
- Suche
- Speichern

### Performance-Regeln

- Kein vollständiger Projektscan nach jedem Tastendruck.
- Inkrementelle Analyse geänderter Szenen.
- Caching mit definierter Invalidierung.
- Keine Blockierung des Editor-Threads.
- Hintergrundverarbeitung mit kontrollierter Nebenläufigkeit.
- Aktualisierung nur betroffener Szenenbeziehungen.
- Abbrechbare Analyseläufe bei Projektwechsel.

Dokumentiere die tatsächlichen Messwerte und die Testumgebung.

Erfinde keine Benchmarkergebnisse.

---

# TEIL I – WEITERE FEHLENDE AUTORENFUNKTIONEN

## 16. Funktionsprüfung und Ergänzung

Prüfe zunächst, ob folgende Funktionen bereits vorhanden sind:

| Funktion                  | Erwartetes Verhalten            |
| ------------------------- | ------------------------------- |
| Suchfunktion & ESC        | Globaler Suchdialog; ESC schließt sofort, Suche hängt nicht (Akuter Mangel) |
| Fokus-Dimmung & Ansicht   | Textfokus ohne fehlerhaftes Abdunkeln des gesamten Bildschirms (Akuter Mangel) |
| Snapshot-Funktion         | Zuverlässige Erstellung, Wort-Diff & Rollback ohne Fehler (Akuter Mangel) |
| Theme-Aktivierung         | Ausgewählte Themes werden sofort sichtbar in der UI aktiviert (Akuter Mangel) |
| Rechtschreibprüfung       | Sprachabhängige Prüfung         |
| Grammatikprüfung          | Optional und möglichst lokal    |
| Suchen und Ersetzen       | Projektweit mit Vorschau        |
| Druckfunktion             | Szene, Kapitel oder Manuskript  |
| Kommentare                | An Textstellen verankert        |
| Änderungsverfolgung       | Änderungen nachvollziehbar      |
| Wortfrequenzanalyse       | Wiederholungen finden           |
| Stilprüfung               | Optionale Verbesserungshinweise |
| DOCX-Import               | Möglichst verlustarm            |
| Text-to-Speech            | Manuskript vorlesen             |
| Projektintegritätsprüfung | Fehler erkennen                 |
| Backup-Wiederherstellung  | Sicher und nachvollziehbar      |

Klassifiziere jede Funktion als:

- Vorhanden und getestet
- Vorhanden, aber fehlerhaft (insb. Suche/ESC, Abdunklung, Snapshots, Themes)
- Teilweise vorhanden
- Nicht vorhanden
- Nicht nachgewiesen

Behebe Fehler in vorhandenen Kernfunktionen vorrangig. Insbesondere die 4 akuten Mängel (Suche/ESC, Abdunklung, Snapshots, Themes) müssen im Rahmen des Audits vor oder parallel zu neuen Modulen gelöst werden.

Neue Funktionen außerhalb von Scene Intelligence sollen im Audit priorisiert und nur dann implementiert werden, wenn sie für die aktuelle Entwicklungsphase freigegeben oder für eine sichere Integration zwingend erforderlich sind.

---

# TEIL J – MEHRSPRACHIGKEIT

## 17. Internationalisierung

MiraNovel unterstützt laut Dokumentation neun Sprachen:

- Deutsch
- Englisch
- Türkisch
- Französisch
- Spanisch
- Italienisch
- Portugiesisch (Brasilien)
- Niederländisch
- Polnisch

Alle neuen sichtbaren UI-Texte müssen über das bestehende i18n-System verwaltet werden.

Keine fest codierten deutschen oder englischen Texte in React-Komponenten.

Prüfe außerdem:

- Zeichenkodierung
- Lokalisierte Datumsangaben
- Unicode-Aliase
- Mehrsprachige Wortgrenzen
- Tastaturbedienung
- Korrekte Sortierung
- Übersetzungsabdeckung
- Screenreader-Beschriftungen

Besondere Aufmerksamkeit gilt Deutsch, Englisch und Türkisch.

Die Sprache der Benutzeroberfläche und die Sprache des Manuskripts müssen unabhängig voneinander einstellbar sein.

---

# TEIL K – TESTS UND QUALITÄTSSICHERUNG

## 18. Automatisierte Tests

Ergänze mindestens:

### Unit Tests

- Alias-Erkennung
- Szenenverknüpfungen
- Figurenstatus
- Ereignisreihenfolge
- Konflikterkennung
- Datenmigration
- Speicherintegrität
- Zeitvergleiche

### Integrationstests

- Szenenwechsel und Inspector
- Codex-Verknüpfung
- Timeline und Scene Intelligence
- Corkboard und Szene-Verbindungen
- Änderungen und Auto-Save
- Snapshots und Wiederherstellung
- Projekte älterer Versionen

### Regressionstests

- Binder-Operationen
- Drag-and-Drop
- Import und Export
- Papierkorb
- Dokumentenspeicherung
- Editor-Formatierung
- Sprachwechsel
- Themes

### Szenarientests

Erstelle ein Testmanuskript mit Figuren, Schauplätzen und mindestens 20 Szenen.

Baue absichtlich Widersprüche ein.

Beispiele:

1. Eine Figur befindet sich zum gleichen Zeitpunkt an zwei Orten.
2. Eine Figur erhält Informationen vor dem Ereignis, durch das sie diese eigentlich erfahren sollte.
3. Ein Gegenstand erscheint nach seiner bestätigten Zerstörung.
4. Eine Rückblende wird korrekt als Rückblende erkannt und nicht als Fehler behandelt.
5. Zwei Figuren besitzen identische Aliase.
6. Eine Figur wird erwähnt, ist aber nicht anwesend.
7. Ein Ereignis hat nur eine ungenaue Zeitangabe.

Die Tests müssen nachweisen, welche Probleme erkannt werden und welche bewusst nicht erkannt werden können.

---

# TEIL L – IMPLEMENTIERUNGSREIHENFOLGE

## 19. Phasen

### Phase 1 – Bestandsaufnahme & Akute Korrekturen

- Projektstruktur analysieren.
- Dokumentation mit Code vergleichen.
- Build ausführen.
- Vorhandene Tests ausführen.
- Sicherheitsrisiken erfassen.
- **Akute Fehleranalyse & Behebung**:
  - Suchfunktion: Ursache für Fehlverhalten & fehlendes ESC-Schließen ermitteln.
  - Abdunklung: Ursache für falsches Bild-Dimmen (Fokusmodus / Overlay / Backdrop) analysieren.
  - Snapshot-System: Funktionsunfähigkeit im `SnapshotDrawer` und Backend aufklären.
  - Theme-Aktivierung: Prüfen, warum Themen in der UI nicht aktiviert werden.
- Audit-Bericht schreiben (`MiraNovel-Audit.md`).

### Phase 2 – Sicherung und Architektur

- Vollständiges Backup.
- Datenmodell festlegen.
- Migrationsstrategie definieren.
- Schnittstellen und Modulgrenzen dokumentieren.
- Bestehende Tests als Ausgangsbasis sichern.

### Phase 3 – Scene Intelligence Core

- Szenenmetadaten erweitern.
- Figuren und Orte verknüpfen.
- Alias-Erkennung entwickeln.
- Regelbasierte Kontinuitätsprüfung integrieren.
- Inkrementelle Analyse implementieren.

### Phase 4 – Benutzeroberfläche

- Scene-Intelligence-Inspector.
- Kontextnavigation.
- Warnungsansicht.
- Betroffene Szenen vergleichen.
- Codex und Timeline anbinden.

### Phase 5 – Szenennetzwerk

- Szenenverbindungen modellieren.
- Corkboard optional erweitern.
- Handlungsstränge visualisieren.
- Navigation und Filter implementieren.

### Phase 6 – Qualitätssicherung

- Tests ergänzen.
- Regressionen beheben.
- Performance messen.
- Plattformkompatibilität prüfen.
- Dokumentation aktualisieren.

Arbeite in dieser Reihenfolge, soweit technische Abhängigkeiten keine andere Reihenfolge erfordern.

---

# TEIL M – ERGEBNIS UND DOKUMENTATION

## 20. Erwartete Ergebnisdateien

Erstelle beziehungsweise aktualisiere:

### `MiraNovel-Audit.md`

Enthält:

- Geprüfte Komponenten
- Tatsächlicher Implementierungsstand
- Sicherheitsprobleme
- Fehlende Funktionen
- Fehler und Risiken
- Priorisierung
- Testergebnisse

### `Scene-Intelligence-Architecture.md`

Enthält:

- Architekturdiagramm
- Komponenten
- Datenmodelle
- Verknüpfungslogik
- Continuity Rules
- Analysepipeline
- Persistenzstrategie
- Datenmigrationen
- Performancekonzept

### `Scene-Intelligence-Tests.md`

Enthält:

- Testfälle
- Testdaten
- Erwartete Ergebnisse
- Tatsächliche Ergebnisse
- Bekannte Grenzen

### `MiraNovel-Changes.md`

Enthält:

- Alle Änderungen
- Neue Dateien
- Geänderte Dateien
- Entfernte Dateien
- Begründungen
- Migrationshinweise

### `TechnickDoku.md`

Aktualisiere die vorhandene Dokumentation passend zum tatsächlichen Implementierungsstand.

Kennzeichne jede Funktion eindeutig als implementiert, getestet, teilweise implementiert oder geplant.

---

# TEIL N – ABNAHMEKRITERIEN

## 21. Wann ist die Aufgabe erfolgreich?

Die Integration gilt erst als abgeschlossen, wenn:

1. Bestehende Projekte ohne Datenverlust geöffnet werden können.
2. Bereits vorhandene Editor- und Binder-Funktionen weiterhin funktionieren.
3. Szenen mit Figuren, Orten und Ereignissen verknüpft werden können.
4. Der Inspector die Szeneninformationen korrekt darstellt.
5. Die Alias-Erkennung mit bestätigten Codex-Daten arbeitet.
6. Die Continuity Engine nachvollziehbare Widersprüche meldet.
7. Rückblenden und unvollständige Zeitdaten korrekt behandelt werden.
8. Eine erwähnte Figur nicht automatisch als anwesend gilt.
9. Ergebnisse direkt zu betroffenen Szenen führen.
10. Szenenverbindungen auf der Pinnwand optional angezeigt werden können.
11. Die Anwendung vollständig offline nutzbar bleibt.
12. Alle neuen Funktionen lokalisiert sind.
13. Die Speichervorgänge zuverlässig funktionieren.
14. Automatisierte Tests erfolgreich durchlaufen.
15. Build und TypeScript-Prüfung erfolgreich sind.
16. Dokumentation und tatsächliche Implementierung übereinstimmen.

Kennzeichne nicht erfüllte Kriterien ausdrücklich als offen.

**Behaupte niemals, ein Test sei erfolgreich, wenn er nicht tatsächlich ausgeführt wurde.**

---

# TEIL O – WICHTIGE PRODUKTENTSCHEIDUNG

## 22. Scene Intelligence darf Autoren nicht bevormunden

Die Software soll den Autor unterstützen und nicht seine kreativen Entscheidungen ersetzen.

Deshalb:

- Keine eigenmächtigen Textänderungen.
- Keine automatische Umformulierung von Szenen.
- Keine zwanghafte Story-Struktur.
- Keine obligatorische KI-Nutzung.
- Keine Warnung ohne nachvollziehbare Begründung.
- Keine erfundenen Fakten.
- Keine automatischen Entscheidungen bei Mehrdeutigkeiten.

Jede Analyse ist ein Werkzeug.

Der Autor entscheidet, welche Informationen relevant sind und welche Vorschläge übernommen werden.

---

# ABSCHLIESSENDER AUFTRAG

**Beginne jetzt mit einer vollständigen Untersuchung der vorhandenen MiraNovel-Codebasis.**

1. Lies `TechnickDoku.md`.
2. Analysiere die reale Projektstruktur.
3. Überprüfe die tatsächliche Implementierung sämtlicher dokumentierter Funktionen.
4. Führe die verfügbaren Builds und Tests aus.
5. Erstelle einen priorisierten Audit-Bericht.
6. Sichere die bestehende Codebasis.
7. Entwerfe die Scene-Intelligence-Architektur anhand der existierenden Modelle.
8. Integriere Scene Intelligence schrittweise.
9. Ergänze die Kontinuitätsprüfung.
10. Verbinde Inspector, Codex, Timeline und Pinnwand.
11. Teste bestehende und neue Funktionen.
12. Aktualisiere die technische Dokumentation.

Arbeite strukturiert, selbstständig und überprüfbar.

Unterbrich den Prozess nicht nach einer bloßen Beschreibung der geplanten Funktionen. Setze die freigegebenen und technisch sicheren Entwicklungsschritte tatsächlich im Code um.

**Priorität: Datenintegrität → bestehende Funktionalität → Scene Intelligence → Benutzerfreundlichkeit → Performance → optionale Erweiterungen.**

Das Ziel ist eine langfristig wartbare professionelle Autorensoftware, deren zentrale Stärke die intelligente Verknüpfung von Manuskript, Figuren, Schauplätzen, Ereignissen und Zeitlinien ist.

Ein wichtiger Punkt: Ich habe absichtlich festgelegt, dass Gemini zwischen Figur wird erwähnt und Figur ist tatsächlich anwesend unterscheiden muss. Ebenso werden Rückblenden und parallele Handlungen ausdrücklich unterstützt. Ohne diese Unterscheidungen würde eine Kontinuitätsprüfung bei Romanen sehr viele falsche Warnungen erzeugen.

Außerdem soll Gemini keine neue zweite Figuren-, Szenen- oder Timeline-Datenbank neben den vorhandenen Strukturen aufbauen. Die Scene Intelligence soll deine bestehenden Systeme verbinden, statt zusätzliche, widersprüchliche Datenbestände zu schaffen.