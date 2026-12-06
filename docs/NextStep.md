# MiraNovel – Entwicklungsplan & Nächste Schritte

Dokumentation des aktuellen Entwicklungsstands und der geplanten Aufgaben für die nächste Arbeitssitzung.

---

## 📌 Aktueller Stand (Erreichte Meilensteine)

### 1. UI & Layout-Bereinigung
- **Header**: Projektname in den Binder verlegt; Header zeigt links nur noch sauber `📖 MiraNovel`.
- **Binder**: Projektname & Autor linksbündig über der Baumstruktur; überflüssige `+`/`📁+`-Buttons in der Kopfzeile entfernt.
- **Inspector**: „Ziele“-Bereich vollständig bereinigt; Synopsis und Notizen folgen direkt aufeinander.
- **Statusleiste**: Wort- und Zeichenzähler sowie visueller Speicherstatus (Gespeichert/Ungespeichert), Normseiten-Anzeige.

### 2. Speichersystem & Auto-Save
- Auto-Save mit 1,5 Sekunden Debounce implementiert.
- Dynamische Farbindikatoren im Header & in der Statuszeile:
  - 💾 Blau: Ungespeicherte Änderungen
  - ⏳ Spinner: Wird gespeichert...
  - ✅ Grün: Erfolgreich gespeichert
  - ⚠️ Rot: Fehler beim Speichern

### 3. Themes & Farbschemata (nach altem Studio)
- Alle 12 Themes aus der Vorgängerversion extrahiert und in modularen Einzeldateien unter `src/themes/` abgelegt:
  - **7 Theme-Familien** (je Light & Dark): Neutral, Luft, Wasser, Feuer, Erde, Nebel, Schatten.
  - **5 Klassische Themes**: Graphite Dark, Obsidian OLED, Warmes Buchpergament, Apple Paper White, Nordic Slate.
- **1-Klick-Lichtschalter**: Sonne ☀️ / Mond 🌙 im Header für sofortigen Wechsel zwischen Hell- und Dunkelmodus.
- **Theme-Picker-Modal**: Farbpalettenauswahl mit Live-Vorschau.

### 4. Papierkorb-System (Trash Management)
- Echte Papierkorb-Verwaltung als Container (`type: "trash"`) statt Szenen-Darstellung:
  - `deletedAt`: Exaktes Löschdatum & Uhrzeit (lokalisiert formatiert).
  - `originalParentId`: Ursprünglicher Ort im Binder dokumentiert.
  - Aktionen: Wiederherstellen (🔄) und endgültiges Löschen (🗑️) einzelner Elemente.
  - „Papierkorb leeren“-Funktion mit Sicherheitsabfrage.
  - Schreibgeschützte Dokumentenvorschau für gelöschte Szenen.
  - Papierkorb-Zählerbadge im Binder.

### 5. Internationale Mehrsprachigkeit (i18n für alle 9 Sprachen)
- **UI-Sprachumschalter aus Top-Bar entfernt**: Sprache kann ausschließlich in den Einstellungen geändert werden.
- **Sofortige reaktive UI-Aktualisierung (React 19)**: Root-App mit `<I18nextProvider i18n={i18n}>` gekoppelt; Sprachwechsel in den Einstellungen schlägt ohne Neuladen der Seite sofort durch.
- **Alle 9 Sprachen aus `funktions.md` vollständig übersetzt und in `src/i18n/locales/` implementiert**:
  - 🇩🇪 **Deutsch** (`de.json`)
  - 🇬🇧 **English** (`en.json`)
  - 🇹🇷 **Türkçe** (`tr.json`)
  - 🇫🇷 **Français** (`fr.json`)
  - 🇪🇸 **Español** (`es.json`)
  - 🇮🇹 **Italiano** (`it.json`)
  - 🇧🇷 **Português** (`pt-BR.json`)
  - 🇳🇱 **Nederlands** (`nl.json`)
  - 🇵🇱 **Polski** (`pl.json`)
- **Vollständige Lokalisierung aller Ansichten & Dossiers**:
  - **Binder-Systemordner**: Dynamische Übersetzung von *Manuskript*, *Figuren & Charaktere*, *Weltenbau & Schauplätze*, *Recherche & Notizen* und *Papierkorb*.
  - **Figuren-Editor (`CharacterEditorView.tsx` & `CharacterRelationsTab.tsx`)**: Titel, Untertitel, Rollen (Protagonist, Antagonist, Mentor etc.), Tabs, psychologische Felder (Want, Need, Flaw, Fear) und Beziehungsnetzwerk vollständig lokalisiert.
  - **Weltenbau-Editor (`WorldEditorView.tsx`)**: Kategorien (Ort, Fraktion, Magie, Kultur, Epoche), Umgebungstypen, Zugänglichkeit, Gefahrenstufen, Atmosphäre und Geheimnisse lokalisiert.
  - **Recherche-Editor (`ResearchEditorView.tsx`)**: Status (Entwurf, Zu prüfen, Verifiziert), Quelltypen, Zitate, Kernerkenntnisse und Schlagwörter lokalisiert.
  - **Papierkorb (`TrashView.tsx`)**: Ursprüngliche Pfade und Ordnernamen dynamisch in der Zielsprache aufgelöst.
  - **Editor & Toolbar**: Alle 15 Format- & Ausrichtungs-Tooltips sowie Platzhalter gebunden.
  - **Header, Statusleiste & Modals**: Sämtliche Schaltflächen, Themes und Einstellungstabs lokalisiert.
- Sprache wird persistent in `localStorage` (`mira_novel_lang`) gespeichert.

### 6. Editor & Schreibfunktionen (TipTap)
- **Typografische Anführungszeichen (Smart Quotes)**: Automatische Ersetzung beim Tippen (Deutsch `„ “`, Englisch `“ ”`, Französisch `« »`).
- **Literarische Stilprüfung (Papyrus-Modus)**:
  - Wortwiederholungs-Scanner im gleitenden Satzfenster.
  - Füllwort-Scanner (dezent bernsteinfarben markiert).
  - Ausnahmen für Eigennamen aus dem Autoren-Wörterbuch.
- **Schreib-Modi**:
  - Schreibmaschinen-Modus: Vertikale Zentrierung der aktuellen Cursorzeile bei 45% Bildschirmhöhe.
  - Fokus-Dimmung: Inaktive Absätze dezent abgedunkelt (`opacity: 0.28`).

---

## 🚀 Aufgaben für die nächsten Schritte

### Priorität 1: Lokale KI-Integration & Inline-Assistent
- [ ] Anbindung des konfigurierten KI-Providers (Ollama / OpenAI / Claude) an einen Inline-Assistenten:
  - Text umschreiben / straffen
  - Szene fortführen
  - Dialoge schärfen
  - Synonym- und Formulierungsvorschläge
- [ ] Tastaturkürzel (`Strg + J` oder `Alt + AI`) für schnellen KI-Prompt im Editor.

### Priorität 2: Export & Kompilierung (Compile)
- [ ] Export-Presets finalisieren:
  - Standard-Manuskript (Normseite: 30 Zeilen à 60 Anschläge, Monospace)
  - Taschenbuch-Format (A5 / 5.5"x8.5")
  - E-Book (EPUB)
- [ ] Titelei, Kapitelnummerierung und Inhaltsverzeichnis dynamisch generieren.

### Priorität 3: Desktop-Build & Offline-Test
- [ ] Tauri 2.0 Desktop-Build auf Windows prüfen (`cargo tauri build`).
- [ ] Native Dateidialoge für Backup-Export/Import und Projekt-Öffnen verifizieren.

---

## 📋 Richtlinien & Code-Qualität
- **Zeilenlimit**: Maximal 250 Zeilen pro Datei strikt eingehalten (Watchdog geprüft).
- **Urheberrecht**: Keine geschützten Markennamen außerhalb des Import-Dialogs verwenden.
- **Offline First**: 100% lokale Datenhaltung ohne externe Tracker oder Cloud-Zwänge.
