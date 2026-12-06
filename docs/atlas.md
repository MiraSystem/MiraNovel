# MiraNovel – Zentrales Atlas-System in Rust entwickeln und integrieren

## 1. Projekt

**Anwendung:** MiraNovel  
**Backend:** Rust  
**Desktop:** Tauri 2  
**Frontend:** React / TypeScript / TipTap  
**Projektformat:** `.miranovel`  
**Betriebssysteme:** Windows, Linux, macOS


 Keine zweite Figurenverwaltung.
- Keine zweite Ortsverwaltung.
- Keine separaten Inspector-Datenkopien.
- Keine Beispieldaten in leeren Projekten.
- Keine vorhandenen Funktionen entfernen.
- Keine bestehenden Benutzerprojekte überschreiben.
- Keine IDs ohne ausdrückliche Migration ändern.
- Die bestehende Binder-Darstellung erhalten.
- Vorhandene Themes und Icon-Sets unterstützen.
- Keine KI oder Cloud-Dienste voraussetzen.
- Die Anwendung muss offline funktionieren.

## 2. Hauptaufgabe

Entwickle beziehungsweise überarbeite das bestehende Atlas-System von MiraNovel.

Der Atlas soll als **zentrale Wissensdatenbank für sämtliche erzählerischen Informationen eines Romans** dienen.

Folgende Bereiche müssen vollständig integriert werden:

1. Figuren-Atlas
2. Orts-Atlas
3. Beziehungs-Atlas
4. Bewegungs- und Zeit-Atlas
5. Szenen-Intelligenz
6. Kontinuitätsprüfung

Verwende vorhandene Datenmodelle und Komponenten. Keine zweite unabhängige Atlas-Datenbank entwickeln.

**Grundregel: Eine Information darf nur eine maßgebliche Datenquelle besitzen.**

---

## 3. Bestehendes System analysieren

Untersuche zunächst:

- Binder-Datenmodell
- Codex und CodexEntry
- ProjectIo
- Projekt-Store
- Inspector
- Figurenverwaltung
- Weltenbau
- Recherche
- Szenenverwaltung
- Corkboard
- Outline
- Timeline
- Scene Intelligence
- Bestehende Atlas-Komponenten
- `.miranovel`-Containerformat

Erstelle vor Änderungen eine Übersicht:

- Welche Datenmodelle bereits existieren?
- Wo werden Figuren gespeichert?
- Wo werden Orte gespeichert?
- Wo werden Beziehungen gespeichert?
- Wo werden Szeneninformationen gespeichert?
- Welche Komponenten verwenden lokale Kopien dieser Daten?
- Welche Daten werden nicht dauerhaft gespeichert?
- Welche Verknüpfungen fehlen?

Identifiziere bestehende Inkonsistenzen und deren Ursachen.

Keine Daten löschen oder ungefragt migrieren.

## 4. Zentrales Datenmodell

Verwende stabile IDs, beispielsweise ULIDs.

Jede Entität muss über eine eindeutige ID verfügen.

### Figuren

Eine Figur sollte unter anderem besitzen:

- ID
- Name
- Alternative Namen und Spitznamen
- Beschreibung
- Rolle
- Alter beziehungsweise Geburtsdaten
- Geschlecht, sofern vom Autor angegeben
- Äußere Merkmale
- Persönlichkeit
- Motivation
- Hintergrundgeschichte
- Ziele
- Konflikte
- Status
- Zugehörige Szenen
- Beziehungen
- Bilder
- Benutzerdefinierte Felder

Bestehende Felder müssen erhalten bleiben.

### Orte

Ein Ort sollte besitzen:

- ID
- Name
- Alternative Bezeichnungen
- Beschreibung
- Ortstyp
- Übergeordneten Ort
- Geografische Informationen, soweit vorhanden
- Zugehörige Figuren
- Zugehörige Szenen
- Bilder
- Recherchematerial
- Benutzerdefinierte Felder

Unterstütze hierarchische Orte, beispielsweise:

Welt → Land → Stadt → Gebäude → Raum.

### Beziehungen

Beziehungen müssen echte Datenobjekte sein.

Beispiele:

- Freundschaft
- Feindschaft
- Familie
- Liebe
- Berufliche Beziehung
- Bekanntschaft
- Individueller Beziehungstyp

Jede Beziehung benötigt:

- Eindeutige ID
- Ausgangsfigur
- Zielfigur
- Beziehungstyp
- Beschreibung
- Beginn und optionales Ende
- Zugehörige Szenen
- Optionalen Intensitätswert
- Optionalen zeitlichen Verlauf

Unterscheide gerichtete und ungerichtete Beziehungen.

Beispiel: „Ben ist Annas Bruder“ ist nicht identisch mit „Anna ist Bens Bruder“.

### Szenenverknüpfungen

Eine Szene muss referenzieren können:

- Beteiligte Figuren
- POV-Figur
- Schauplatz
- Zeitpunkt
- Erzählzeit
- Handlungszeit
- Ereignisse
- Vorherige und nächste Szene
- Relevante Beziehungen
- Notizen

**Wichtig: Szenen speichern Referenzen auf Atlas-IDs, keine vollständigen Kopien von Figuren- oder Ortsdatensätzen.**

---

## 5. Figuren-Atlas

Implementiere eine übersichtliche Figurenverwaltung.

Funktionen:

- Figuren erstellen
- Figuren bearbeiten
- Figuren löschen beziehungsweise archivieren
- Figuren suchen
- Figuren filtern
- Figuren gruppieren
- Bilder zuordnen
- Beziehungen verwalten
- Auftritte in Szenen anzeigen
- POV-Szenen anzeigen
- Figurendossier erstellen

Beim Anklicken einer Figur sollen die zugehörigen Szenen und Beziehungen erreichbar sein.

Wenn eine Figur umbenannt wird, müssen sämtliche UI-Bereiche automatisch den neuen Namen anzeigen.

Die gespeicherten Referenzen bleiben unverändert.

## 6. Orts-Atlas

Implementiere eine zentrale Verwaltung sämtlicher Schauplätze.

Funktionen:

- Orte erstellen und bearbeiten
- Hierarchische Orte verwalten
- Bilder und Beschreibungen zuordnen
- Figuren mit Orten verknüpfen
- Szenen nach Schauplatz filtern
- Aufenthaltsverläufe anzeigen
- Recherchematerial referenzieren

Ein Schauplatz muss sowohl im Orts-Atlas als auch im Inspector und in der Szenen-Intelligenz identisch dargestellt werden.

## 7. Beziehungs-Atlas

Erstelle eine interaktive Beziehungsvisualisierung.

### Darstellung

- Figuren als Knoten
- Beziehungen als Verbindungslinien
- Freundschaft: Grün
- Feindschaft: Rot
- Familie: Blau
- Liebe: Rosa
- Neutral: Grau
- Individuelle Beziehung: definierbare Farbe

Linien müssen bei Auswahl einer Beziehung deren Informationen anzeigen.

Unterstütze:

- Zoom
- Verschieben
- Knotenauswahl
- Verbindung erstellen
- Verbindung bearbeiten
- Verbindung löschen
- Automatische Anordnung
- Manuelle Positionierung
- Filter
- Zeitbezogene Darstellung

Speichere die Positionen der Knoten getrennt von den eigentlichen Beziehungsdaten.

Die Beziehungsgrafik darf keine eigene unabhängige Figurenverwaltung besitzen.

## 8. Bewegungs- und Zeit-Atlas

Entwickle eine gemeinsame Verwaltung von:

- Szenenzeitpunkten
- Ereignissen
- Figurenbewegungen
- Aufenthaltsorten
- Zeiträumen
- Zeitlichen Abhängigkeiten

Beispiel:

Ben befindet sich am Montag in Berlin.

Am Dienstag reist Ben nach Hamburg.

Am Mittwoch spielt eine Szene mit Ben in München.

Der Atlas soll diesen Ablauf visualisieren und bei widersprüchlichen Angaben Hinweise ausgeben können.

### Zeitmodell

Unterstütze sowohl absolute Zeitangaben als auch relative Angaben.

Beispiele:

- 12.05.2026, 14:00 Uhr
- Tag 3
- Zwei Stunden nach Szene 5
- Am folgenden Morgen
- Unbekannter Zeitpunkt

Erfinde bei unvollständigen Zeitangaben keine Datumswerte.

### Bewegungsmodell

Bewegungen sollen referenzieren:

- Figur
- Ausgangsort
- Zielort
- Startzeit
- Ankunftszeit
- Transportart, sofern angegeben
- Zugehörige Szene

Visualisiere Bewegungen als zeitliche und räumliche Verbindungen.

## 9. Inspector vollständig integrieren

Der Inspector darf keine unabhängigen Figuren- oder Ortsdatensätze verwalten.

Beim Öffnen einer Szene muss er die zentral gespeicherten Informationen anzeigen.

Beispiel:

**Szene 4**

- POV: Anna
- Figuren: Anna, Ben
- Schauplatz: Bahnhof
- Zeitpunkt: Tag 2, 09:30 Uhr
- Vorherige Szene: Szene 3
- Nächste Szene: Szene 5

Änderungen im Inspector müssen sofort im zentralen Projektzustand übernommen und dauerhaft gespeichert werden.

Nach dem Schließen und erneuten Öffnen des Projekts müssen alle Zuordnungen erhalten bleiben.

## 10. Binder integrieren

Die vorhandene Binder-Darstellung muss erhalten bleiben.

Wenn unter Figuren, Weltenbau oder Recherche ein entsprechender Atlas-Eintrag existiert, muss dieser im Binder beziehungsweise im dafür vorgesehenen Bereich sichtbar sein.

Vermeide doppelte Entitäten.

Das Erstellen einer Figur über den Binder und das Erstellen derselben Figur über den Atlas müssen denselben zentralen Erstellungsprozess verwenden.

Die UI darf keine Beispiel- oder Platzhalterfiguren als echte Projektdaten speichern.

## 11. Szenen-Intelligenz

Die Szenen-Intelligenz soll automatisch strukturierte Informationen aus dem zentralen Atlas zusammenführen.

Zeige:

- Aktuelle Szene
- Vorherige Szene
- Nächste Szene
- Beteiligte Figuren
- POV
- Schauplatz
- Zeitpunkt
- Beziehungen
- Relevante Ereignisse
- Kontinuitätshinweise

Es dürfen keine Figuren oder Orte angezeigt werden, die nicht tatsächlich im Projekt vorhanden beziehungsweise explizit zugeordnet sind.

Optional können Textvorkommen von bekannten Figuren- und Ortsnamen regelbasiert erkannt werden.

Solche Treffer sind zunächst Vorschläge und dürfen nicht automatisch als bestätigte Zuordnungen gespeichert werden.

## 12. Kontinuitätsprüfung ohne KI

Implementiere eine deterministische Prüfengine in Rust.

Mögliche Prüfungen:

### Figuren

- Referenz auf nicht vorhandene Figur
- Unterschiedliche Schreibweisen bekannter Namen
- Widersprüchliche explizit gespeicherte Statusangaben
- Fehlende POV-Zuordnung
- Unplausible Anwesenheit gemäß vorhandenen Orts- und Zeitdaten

### Orte

- Referenz auf gelöschten Ort
- Gleichzeitige Aufenthalte an widersprüchlichen Orten
- Fehlende Schauplatzzuordnung
- Ungültige Ortshierarchie

### Zeit

- Ereignis vor seinem ausdrücklich definierten Vorgänger
- Negative Reisedauer
- Widersprüchliche Zeitangaben
- Ungültige Abhängigkeiten
- Zyklische zeitliche Beziehungen

### Beziehungen

- Ungültige Figurenreferenzen
- Doppelte Beziehungen
- Widersprüchliche Beziehungstypen, sofern sie nach den definierten Regeln nicht gleichzeitig gelten dürfen

Jeder Hinweis muss enthalten:

- Eindeutige Regel-ID
- Kategorie
- Schweregrad
- Beschreibung
- Betroffene Entitäten
- Betroffene Szenen
- Nachvollziehbare Begründung
- Optionalen Lösungsvorschlag

**Keine Vermutungen als sichere Fehler anzeigen.**

Unbekannte Informationen müssen als unbekannt behandelt werden.

Der Benutzer entscheidet, ob ein Hinweis relevant ist.

## 13. Rust-Architektur

Nutze nach Möglichkeit:

```text
src-tauri/src/core/atlas/
├── mod.rs
├── models/
│   ├── character.rs
│   ├── location.rs
│   ├── relationship.rs
│   ├── event.rs
│   └── movement.rs
├── repository/
│   ├── mod.rs
│   └── atlas_repository.rs
├── services/
│   ├── character_service.rs
│   ├── location_service.rs
│   ├── relationship_service.rs
│   ├── timeline_service.rs
│   └── scene_service.rs
├── continuity/
│   ├── mod.rs
│   ├── character_rules.rs
│   ├── location_rules.rs
│   ├── time_rules.rs
│   └── relationship_rules.rs
└── tests/
```

Prüfe vor der Anlage neuer Module, welche Funktionen bereits unter `core::io`, `core::models`, `core::cache` oder `core::codex` existieren.

Vorhandene Fachmodelle erweitern statt duplizieren.

## 14. Tauri-Integration

Implementiere beziehungsweise erweitere Tauri-Commands für:

- Atlas-Einträge lesen
- Figuren erstellen und bearbeiten
- Orte erstellen und bearbeiten
- Beziehungen verwalten
- Szenenverknüpfungen speichern
- Figurenauftritte abrufen
- Ortsauftritte abrufen
- Bewegungen verwalten
- Zeitachsen abrufen
- Kontinuitätsprüfung ausführen

Wenn bestehende Codex-Commands diese Aufgaben bereits erfüllen, verwende sie weiter.

Erzeuge keine zwei konkurrierenden APIs für dieselbe Datenfunktion.

## 15. Persistenz und .miranovel-Dateiformat

Der Atlas muss vollständig Bestandteil der `.miranovel`-Projektdatei sein.

Beim Speichern müssen sämtliche Atlas-Informationen erhalten bleiben.

Dazu gehören:

- Figuren
- Orte
- Beziehungen
- Szenenreferenzen
- Ereignisse
- Bewegungen
- Zeitangaben
- Benutzerdefinierte Felder
- Bilder und Anlagen
- Gespeicherte Visualisierungspositionen

Beim Öffnen müssen alle Verbindungen anhand ihrer IDs wiederhergestellt werden.

Beachte die bestehende Arbeitskopie- und Containerverwaltung.

Verändere das Projektformat nur, wenn es erforderlich ist, und implementiere dann eine versionierte, rückwärtskompatible Migration.

Keine Datenverluste bei Migrationen zulassen.

## 16. Frontend und globale Synchronisation

Verwende die vorhandene React-State-Verwaltung.

Sorge dafür, dass Änderungen sofort in allen Ansichten sichtbar werden.

Beispiel:

1. Benutzer erstellt die Figur Anna im Figuren-Atlas.
2. Anna erscheint im entsprechenden Binder-Bereich.
3. Anna kann im Inspector als POV ausgewählt werden.
4. Eine Beziehung zu Ben kann erstellt werden.
5. Die Szenen-Intelligenz zeigt diese Beziehung.
6. Das Projekt wird gespeichert.
7. Nach einem Neustart sind alle Informationen unverändert vorhanden.

Vermeide voneinander unabhängige lokale Kopien derselben Entität.

Nutze stabile IDs als zentrale Referenzen.

## 17. Integration mit dem Lektorat

Das geplante zspell-Lektorat soll Atlas-Eigennamen berücksichtigen können.

Dazu gehören:

- Figurennamen
- Spitznamen
- Ortsnamen
- Eigene Begriffe des Romans

Atlas-Namen dürfen nicht als normale Rechtschreibfehler markiert werden, sofern sie vom Autor ausdrücklich als gültige Eigennamen festgelegt wurden.

Die Lektorat-Engine liest diese Begriffe aus der zentralen Atlas-Datenquelle.

Keine zweite Eigennamendatenbank anlegen.

## 18. Tests

Erstelle automatisierte Tests für:

1. Figur erstellen und speichern.
2. Figur im Binder anzeigen.
3. Figur im Inspector auswählen.
4. POV-Zuordnung speichern.
5. Figur umbenennen.
6. Beziehungen erstellen.
7. Beziehungen bearbeiten.
8. Orte erstellen.
9. Schauplatz einer Szene zuweisen.
10. Zeitangaben speichern.
11. Bewegungen zwischen Orten erfassen.
12. Szenenreihenfolge ändern.
13. Kontinuitätsprüfung ausführen.
14. Ungültige Referenzen erkennen.
15. Projekt speichern und schließen.
16. `.miranovel`-Datei erneut öffnen.
17. Sämtliche Entitäten und Referenzen vergleichen.
18. Migration bestehender Projektdaten testen.
19. Leeres Projekt ohne Beispieldaten erstellen.
20. Große Projekte mit vielen Figuren, Orten und Szenen prüfen.

Besonders wichtig ist ein vollständiger Roundtrip-Test:

**Figur erstellen → Szene zuordnen → Beziehung hinzufügen → Projekt speichern → MiraNovel schließen → Projekt erneut öffnen → alle Daten und Referenzen vergleichen.**

## 19. Sicherheit und Datenintegrität

- Keine stillschweigende Löschung referenzierter Entitäten.
- Keine beschädigten Referenzen speichern.
- Keine doppelten IDs erzeugen.
- Keine unvollständigen Schreibvorgänge als erfolgreich melden.
- Fehler bei der Speicherung sichtbar machen.
- Bestehende Projekte vor Migrationen sichern.
- Projektänderungen möglichst transaktionssicher speichern.
- Keine Benutzerdaten für Tests verwenden.

## 20. Qualitätssicherung

Führe sämtliche verfügbaren Prüfungen aus:

```bash
cd src-tauri
cargo fmt --check
cargo check
cargo test
cargo clippy --all-targets
```

Zusätzlich:

- TypeScript-Typprüfung
- React-Build
- Vorhandene Frontend-Tests
- Tauri-Integrationstests
- Manuelle Prüfung der Atlas-Oberflächen

Dokumentiere nicht ausführbare Tests ausdrücklich.

## 21. Ergebnisbericht

Erstelle einen Bericht über:

- Gefundene Probleme in der bisherigen Atlas-Architektur
- Zentrale Datenmodelle
- Angelegte und geänderte Dateien
- Binder-Integration
- Inspector-Integration
- Szenen-Intelligenz-Integration
- Beziehungen
- Timeline und Bewegungen
- Kontinuitätsprüfungen
- Speicherung im `.miranovel`-Container
- Testergebnisse
- Noch offene Einschränkungen

## 22. Verbindliche Regeln

**Alle Daten müssen zentral sein.**

Weitere Vorgaben:

-

## Endziel

MiraNovel besitzt einen vollständig integrierten Atlas als zentrale Wissens- und Kontinuitätsverwaltung.

Figuren, Orte, Beziehungen, Ereignisse, Bewegungen und Zeitangaben bilden ein konsistentes Datenmodell.

**Binder, Inspector, Figuren-Atlas, Orts-Atlas, Timeline, Corkboard, Szenen-Intelligenz und Lektorat greifen auf dieselben Informationen zu.**

Alle Daten werden zuverlässig in der `.miranovel`-Projektdatei gespeichert und beim erneuten Öffnen vollständig wiederhergestellt.

Implementiere die Funktionen tatsächlich. Keine bloßen Platzhalter, Mock-Daten oder reine Architektur-Dokumentation erstellen.