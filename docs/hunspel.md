# MiraNovel – Hunspell Dictionary Provider
## Entwicklungsanweisung für Gemini

### 1. Ziel

Erweitere die bestehende Wörterbuchverwaltung von MiraNovel um einen **Hunspell Dictionary Provider**.

Benutzer sollen Rechtschreibwörterbücher direkt innerhalb von MiraNovel herunterladen, installieren, aktualisieren und entfernen können.

Die Datenquellen sind öffentlich zugängliche Hunspell-/nspell-Wörterbuch-Repositories.

**Technologie:**
- Rust als Backend
- Tauri 2 als Anwendungsschicht
- Svelte als Benutzeroberfläche
- Keine Python-Abhängigkeiten
- Unterstützung für Windows, Linux und macOS

Die vorhandene Dictionary-Manager-Implementierung muss erhalten bleiben und erweitert werden.

### 2. Datenquellen

Primäre Quelle:

https://github.com/wooorm/dictionaries

Weitere mögliche Quelle:

https://github.com/LibreOffice/dictionaries

Zentraler MiraNovel-Katalog:

https://raw.githubusercontent.com/OlgunBeyaz/MiraNovel-Dictionaries/main/catalog.json

**Wichtig:** Die Quell-Repositories enthalten unterschiedliche Dateiformate, Verzeichnisstrukturen und Lizenzbedingungen.

Implementiere deshalb einen Provider, der die jeweiligen Formate berücksichtigt, statt feste Downloadpfade vorauszusetzen.

Die verwendeten Download-URLs, Versionen und SHA-256-Prüfsummen sollen über einen geprüften Katalog verwaltet werden.

### 3. Wörterbuchverwaltung erweitern

Neuer Menüpunkt beziehungsweise Erweiterung der bestehenden Ansicht:

**Werkzeuge → Wörterbuchverwaltung**

Innerhalb dieser Ansicht sollen zwei getrennte Kategorien existieren:

**A. Rechtschreibung (Hunspell)**

- Verfügbare Sprachen anzeigen
- Sprachvarianten wie en-US und en-GB unterscheiden
- Wörterbuch installieren
- Installierte Version anzeigen
- Nach Updates suchen
- Wörterbuch aktualisieren
- Wörterbuch entfernen
- Lizenzinformationen anzeigen

**B. Synonyme (SQLite)**

- Bestehende `dilek_*.db`-Datenbanken verwalten
- Download über das MiraNovel-GitHub-Repository
- Bestehende Importfunktionen beibehalten
- Keine Änderungen an vorhandenen Synonymdaten ohne Benutzerbestätigung

### 4. Unterstützte Sprachen

Initial folgende Sprachen vorsehen:

| Sprache | Sprachcode |
|---|---|
| Deutsch | de-DE |
| Englisch (USA) | en-US |
| Englisch (UK) | en-GB |
| Türkisch | tr-TR |
| Französisch | fr-FR |
| Spanisch | es-ES |
| Italienisch | it-IT |
| Portugiesisch | pt-PT |
| Portugiesisch (Brasilien) | pt-BR |
| Niederländisch | nl-NL |
| Polnisch | pl-PL |

Weitere Sprachen müssen ohne Änderung der Rust-Geschäftslogik über den Katalog ergänzt werden können.

### 5. Rust-Modulstruktur

Bestehende Module zunächst analysieren und möglichst wiederverwenden.

Vorgeschlagene Struktur:

```text
src-tauri/src/dictionary/
├── mod.rs
├── manager.rs
├── catalog.rs
├── installer.rs
├── validator.rs
├── database.rs
├── commands.rs
└── providers/
    ├── mod.rs
    ├── github.rs
    └── hunspell.rs
```

Die Komponenten sollen folgende Aufgaben übernehmen:

- `catalog.rs`: Online-Katalog laden, parsen und validieren
- `hunspell.rs`: Hunspell-Quellen und Sprachvarianten verwalten
- `github.rs`: MiraNovel-Sprachpakete aus GitHub Releases beziehen
- `installer.rs`: Downloads und sichere Installation
- `validator.rs`: Prüfsummen, Dateistruktur und Wörterbuchformate prüfen
- `manager.rs`: Installationsstatus und verfügbare Sprachen verwalten
- `commands.rs`: Sichere Tauri-Kommandos für das Svelte-Frontend

Keine bereits vorhandenen Module unnötig duplizieren.

### 6. Automatische Installation

Beim Klick auf „Installieren“ muss MiraNovel:

1. Die ausgewählte Sprache und Sprachvariante ermitteln.
2. Den freigegebenen Katalogeintrag laden.
3. Downloadadresse, Version, Prüfsumme und Lizenz prüfen.
4. Die Wörterbuchdateien in ein temporäres Verzeichnis herunterladen.
5. Die SHA-256-Prüfsumme überprüfen.
6. `.aff`- und `.dic`-Dateien validieren.
7. Dateien sicher in das passende lokale Sprachverzeichnis übernehmen.
8. Den Installationsstatus aktualisieren.
9. Das neue Wörterbuch ohne Neustart von MiraNovel verfügbar machen, soweit die bestehende Rechtschreibengine das unterstützt.

Unvollständige Installationen dürfen nicht aktiviert werden.

### 7. Installationsverzeichnisse

Zur Laufzeit dürfen Wörterbücher nicht in `src-tauri/resources` geschrieben werden.

Verwende stattdessen das plattformspezifische Anwendungsdatenverzeichnis über die Tauri-2-Pfadverwaltung.

Beispiel unter Windows:

```text
AppData/Roaming/MiraNovel/
└── dict/
    ├── de/
    │   ├── de_DE.aff
    │   ├── de_DE.dic
    │   └── dilek_de.db
    ├── en/
    │   ├── en_US.aff
    │   ├── en_US.dic
    │   ├── en_GB.aff
    │   ├── en_GB.dic
    │   └── dilek_en.db
    ├── tr/
    │   ├── tr_TR.aff
    │   ├── tr_TR.dic
    │   └── dilek_tr.db
    └── installed.json
```

Das tatsächliche Basisverzeichnis muss aus der Tauri-Konfiguration und der Application-ID abgeleitet werden, nicht aus einem fest codierten Windows-Pfad.

Vorinstallierte Ressourcen und später heruntergeladene Sprachpakete müssen gemeinsam erkannt werden.

### 8. Online-Katalog erweitern

Der bestehende MiraNovel-Katalog soll neben Synonymdatenbanken auch Hunspell-Pakete verwalten.

Vorgeschlagene Datenstruktur:

```json
{
  "schema_version": 2,
  "languages": [
    {
      "code": "en-US",
      "name": "English (United States)",
      "components": [
        {
          "type": "spelling",
          "provider": "hunspell",
          "version": "1.0.0",
          "source": "wooorm/dictionaries",
          "url": "VERIFIZIERTE_DOWNLOAD_URL",
          "sha256": "ECHTE_SHA256_PRUEFSUMME",
          "license": "LIZENZ_DER_QUELLE"
        }
      ]
    }
  ]
}
```

Diese Struktur ist ein Schemaentwurf, kein bereits veröffentlichter Katalogeintrag.

Vor der produktiven Nutzung muss die Kompatibilität mit dem vorhandenen `catalog.json` geprüft werden.

Änderungen am Katalogschema dürfen bestehende MiraNovel-Versionen nicht unkontrolliert beschädigen.

### 9. Benutzeroberfläche

Die Wörterbuchverwaltung bleibt als integrierte Svelte-Ansicht im MiraNovel-Hauptfenster.

Pro Sprache anzeigen:

- Sprache und regionale Variante
- Rechtschreibwörterbuch vorhanden / nicht installiert
- Synonymdatenbank vorhanden / nicht installiert
- Version
- Quelle
- Lizenz
- Installationsgröße
- Installationsfortschritt

Verfügbare Aktionen:

**Installieren · Aktualisieren · Entfernen · Details**

Während eines Downloads muss eine Fortschrittsanzeige sichtbar sein.

Netzwerkfehler dürfen die Oberfläche nicht blockieren.

### 10. Lizenzverwaltung

Jedes installierbare Wörterbuch benötigt eindeutige Lizenzinformationen.

Vor Veröffentlichung müssen geprüft werden:

- Kommerzielle Nutzbarkeit
- Weiterverbreitungsrechte
- Erforderliche Namensnennung
- Verpflichtungen bei veränderten Wörterbuchdaten
- Beizufügende Lizenztexte

GPL-, LGPL-, MPL-, MIT- und BSD-lizenzierte Wörterbücher dürfen nicht ohne Prüfung ihrer jeweiligen Bedingungen gleich behandelt werden.

Die Original-Lizenztexte müssen bei der Installation verfügbar bleiben.

### 11. Sicherheitsanforderungen

- Nur HTTPS und explizit erlaubte Downloadquellen
- SHA-256-Integritätsprüfung
- Schutz gegen ZIP-Path-Traversal und ZIP-Bombs
- Keine Ausführung heruntergeladener Skripte
- Keine Installation ausführbarer Dateien aus Wörterbuchpaketen
- Größenlimits für Downloads und entpackte Dateien
- Validierung der Dateinamen und Sprachcodes
- Temporäre Installation mit Rollback
- Sichere Behandlung von Verbindungsabbrüchen
- Keine unkontrollierten Überschreibungen
- Benutzerdaten getrennt von heruntergeladenen Wörterbüchern speichern

### 12. Tests

Implementiere Tests für:

1. Erfolgreiche Installation eines Hunspell-Pakets
2. Fehlende `.aff`-Datei
3. Fehlende `.dic`-Datei
4. Fehlerhafte Prüfsumme
5. Netzwerkunterbrechung
6. Wiederholte Installation
7. Update einer vorhandenen Version
8. Rollback bei Installationsfehlern
9. Deinstallation
10. Offline-Verfügbarkeit
11. Unterschiedliche Sprachvarianten
12. Inkompatible Katalogversion
13. Ungültige oder manipulierte ZIP-Dateien
14. Erhalt eigener Benutzerwörter

### 13. Abschließende Anforderungen

Vor der Implementierung die bestehende MiraNovel-Projektstruktur und Dictionary-Manager-Architektur untersuchen.

Bestehende Funktionen nicht entfernen oder beschädigen.

Die neue Funktion soll vollständig in Rust und Svelte umgesetzt werden.

Nach der Implementierung:

- Rust-Code formatieren
- `cargo check` ausführen
- Vorhandene Tests ausführen
- Neue Tests hinzufügen
- Frontend-Build prüfen
- Tatsächliche Installationspfade überprüfen
- Fehler und offene Punkte dokumentieren

**Erwartetes Ergebnis:** MiraNovel besitzt einen integrierten, mehrsprachigen Wörterbuchmanager, mit dem Benutzer Hunspell-Rechtschreibwörterbücher und SQLite-Synonymdatenbanken unabhängig voneinander installieren und verwalten können.