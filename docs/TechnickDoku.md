# MiraNovel — Umfassende Technische Dokumentation

> **Projekt:** MiraNovel — Professionelles Autoren-Studio für Romane, Manuskripte & Worldbuilding  
> **Stand:** 21. Oktober 2026  
> **Architektur:** Tauri 2 (Rust Core) + React 19 / TypeScript + TipTap 2 / ProseMirror + Tailwind CSS  
> **Dokumentationsversion:** 1.0.0 (Vollständiger Entwicklungsvorgang von Inception bis zur Gegenwart)

---

## Inhaltsverzeichnis

1. [Vision, Leitphilosophie & Grundprinzipien](#1-vision-leitphilosophie--grundprinzipien)
2. [Technologie-Stack & Systemarchitektur](#2-technologie-stack--systemarchitektur)
3. [Chronologische Entstehungsgeschichte (Von Tag 1 bis heute)](#3-chronologische-entstehungsgeschichte-von-tag-1-bis-heute)
   - [Phase 0: Bestandsaufnahme & Architekturwechsel](#phase-0-bestandsaufnahme--architekturwechsel)
   - [Phase 1: Fundament, Tauri 2 & Rust-Core](#phase-1-fundament-tauri-2--rust-core)
   - [Phase 2: Binder & Dokumentenhierarchie](#phase-2-binder--dokumentenhierarchie)
   - [Phase 3: TipTap 2 High-Performance Editor & Schreibmodi](#phase-3-tiptap-2-high-performance-editor--schreibmodi)
   - [Phase 4: Planungsansichten (Corkboard & Outliner)](#phase-4-planungsansichten-corkboard--outliner)
   - [Phase 5: Story Bible & Codex](#phase-5-story-bible--codex)
   - [Phase 6: Scrivener-Migration (.scriv Importer)](#phase-6-scrivener-migration-scriv-importer)
   - [Phase 7: Compile- & Export-Pipeline](#phase-7-compile---export-pipeline)
   - [Phase 8: Sicherheit, Snapshots & Volltextsuche](#phase-8-sicherheit-snapshots--volltextsuche)
   - [Phase 9: Autoren-Werkzeuge, Dashboards & Timeline](#phase-9-autoren-werkzeuge-dashboards--timeline)
   - [Phase 10: UI-Redesign, Auto-Save & Theme-Architektur](#phase-10-ui-redesign-auto-save--theme-architektur)
   - [Phase 11: Professionelles Papierkorb-System](#phase-11-professionelles-papierkorb-system)
   - [Phase 12: Vollständige Internationalisierung (9 Sprachen) & Dossier-Lokalisierung](#phase-12-vollständige-internationalisierung-9-sprachen--dossier-lokalisierung)
   - [Phase 13: Professionelles Hamburger-Hauptmenü & Scene Intelligence](#phase-13-professionelles-hamburger-hauptmenü--scene-intelligence)
   - [Phase 14: System-Sektionsschutz](#phase-14-system-sektionsschutz)
   - [Phase 15: Nativer Projekt-Erstellungsdialog & Desktop-Iconset](#phase-15-nativer-projekt-erstellungsdialog--desktop-iconset)
   - [Phase 16: Vollständige Theme-Aktivierung & Tailwind v4 Token-Injektion](#phase-16-vollständige-theme-aktivierung--tailwind-v4-token-injektion)
   - [Phase 17: Eigenes, blickdichtes Snapshot-Farbschema & Modale Deckkraft](#phase-17-eigenes-blickdichtes-snapshot-farbschema--modale-deckkraft)
   - [Phase 18: System-Schrifterkennung, Live-Vorschau & intelligentes Caching](#phase-18-system-schrifterkennung-live-vorschau--intelligentes-caching)
   - [Phase 19: Duale Farbkennzeichnung für Status & Labels im Inspektor und Binder](#phase-19-duale-farbkennzeichnung-für-status--labels-im-inspektor-und-binder)
   - [Phase 20: Vollständige Realisierung des erweiterten Druckstudios](#phase-20-vollständige-realisierung-des-erweiterten-druckstudios)
   - [Phase 21: Compile-Ordnerauswahl & Schnellwahl](#phase-21-komponenten-architektur-phase-21)
   - [Phase 22: Scrivener-Projekt-Import Integration](#10-scrivener-projekt-import-integration-phase-22)
   - [Phase 23: Globales Tooltip-System](#11-globales-tooltip-system-phase-23)
4. [Das `.miranovel`-Paketformat](#4-das-miranovel-paketformat)
5. [Die strikte 250-Zeilen-Regel & Code-Qualität](#5-die-strikte-250-zeilen-regel--code-qualität)
6. [Detaillierte Feature-Matrix](#6-detaillierte-feature-matrix)
7. [Status quo & Ausblick (Nächste Meilensteine)](#7-status-quo--ausblick-nächste-meilensteine)
8. [Spezifikation & Architektur: Erweiterte Druckfunktion (Advanced Print Studio)](#8-spezifikation--architektur-erweiterte-druckfunktion-advanced-print-studio)
9. [Compile-Ordnerauswahl & Export-Verbesserungen (Phase 21)](#phase-21-komponenten-architektur-phase-21)
10. [Scrivener-Projekt-Import Integration (Phase 22)](#10-scrivener-projekt-import-integration-phase-22)
11. [Globales Tooltip-System (Phase 23)](#11-globales-tooltip-system-phase-23)

---

## 1. Vision, Leitphilosophie & Grundprinzipien

MiraNovel entstand als Reaktion auf die Einschränkungen klassischer Textverarbeitungsprogramme (wie Word) und proprietärer Autoren-Suiten (wie Scrivener oder Papyrus Autor), kombiniert mit den Stärken moderner Web- und Systemtechnologien.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        MIRANOVEL LEITPRINZIPIEN                        │
├───────────────────┬───────────────────┬────────────────────────────────┤
│   100% OFFLINE    │   ATOMARE I/O     │      AUTOREN-ERGONOMIE         │
│   Keine Cloud     │   Kein Daten-     │   Ablenkungsfreie Arbeits-     │
│   Kein Tracking   │   verlust bei     │   umgebung, Smart Quotes,      │
│   Volle Kontrolle │   Abstürzen/Strom │   Typographie, 12 Themes       │
└───────────────────┴───────────────────┴────────────────────────────────┘
```

### Die vier Kernpfeiler

1. **100% Offline-First & Datensouveränität**:
   Autoren vertrauen der Software ihre intimsten Gedanken und Werke an. MiraNovel sendet keinerlei Daten ungefragt an externe Server. Alle Texte, Metadaten, Snapshots, Backups und Caches verbleiben ausschließlich lokal auf dem Rechner des Nutzers.
2. **Atomare Dateisicherheit (`write_atomic`)**:
   Dateikorruption durch Stromausfälle oder Programmabstürze wird systemisch ausgeschlossen. Dateien werden immer erst in eine temporäre Datei (`.tmp`) geschrieben, verifiziert und erst dann per atomarem Filesystem-Swap (`rename`) auf das Ziel geschrieben.
3. **Ergonomie & Fokus**:
   Der Editor bietet echte typografische Anführungszeichen (Smart Quotes), einen vertikal zentrierten Schreibmaschinen-Modus (Typewriter Scrolling), eine Fokus-Dimmung inaktiver Absätze sowie einen ablenkungsfreien Vollbildmodus (Composition Mode).
4. **Strikte Modulare Code-Architektur (Die 250-Zeilen-Regel)**:
   Keine Quellcodedatei (`.ts`, `.tsx`, `.rs`) darf mehr als 250 Zeilen umfassen. Dies erzwingt saubere Abstraktionen, hohe Testbarkeit und verhindert unübersichtliche "God-Objekte".

---

## 2. Technologie-Stack & Systemarchitektur

MiraNovel setzt auf eine hybride Architektur aus schnellem Systemcode (Rust) und flexibler, moderner Benutzeroberfläche (React 19, TypeScript, Tailwind CSS):

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (WEBVIEW)                              │
│  React 19  │  TypeScript  │  Tailwind CSS  │  TipTap 2 / ProseMirror  │ i18n │
│  Zustand   │  Lucide Icons│  Split-Editor  │  12 Themes (Light/Dark)         │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ IPC Bridge (invoke / Tauri Commands)
                                       │ Fallback: MockWebBridge (im Browser)
┌──────────────────────────────────────▼───────────────────────────────────────┐
│                             BACKEND (TAURI 2 / RUST)                         │
│  ProjectIo (Atomic)  │  BackupManager (ZIP)  │  IndexDb (SQLite FTS5)        │
│  CompileEngine       │  ScrivenerImporter    │  HistoryTracker               │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Lokales Dateisystem
┌──────────────────────────────────────▼───────────────────────────────────────┐
│                      LOKALER SPEICHER: [Projekt].miranovel/                  │
│  project.json │ binder.json │ docs/<id>.md │ .cache/index.sqlite │ backups/  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Komponenten-Übersicht

| Schicht | Technologie | Verantwortlichkeit |
|---|---|---|
| **Core Runtime** | **Tauri 2 (Rust)** | Native OS-Fenster, Dateisystem-I/O (`std::fs`), atomare Transaktionen, rotierende Backups, SQLite-Indexierung, Schriften-Scan. |
| **UI Framework** | **React 19 & TypeScript** | Reaktives Komponentenmodell, Concurrent Rendering, Hook-basierte Zustandssynchronisation. |
| **Styling & Themes** | **Tailwind CSS & CSS Vars** | 12 Farbwelten (7 Theme-Familien je Light/Dark + 5 klassische Themes), Tag/Nacht-Lichtschalter. |
| **Rich Text Editor** | **TipTap 2 & ProseMirror** | Reibungslose Bearbeitung großer Dokumente, Smart Quotes, Typewriter-Scrolling, Wortzähler. |
| **Suche & Index** | **SQLite (FTS5)** | Flüchtiger Volltextindex, Wortstatistiken, Schnellnavigation. |
| **Lokalisierung** | **i18next & react-i18next** | 9 Sprachen (DE, EN, TR, FR, ES, IT, PT-BR, NL, PL) mit sofortiger Reaktivität via `<I18nextProvider>`. |

---

## 3. Chronologische Entstehungsgeschichte (Von Tag 1 bis heute)

### Phase 0: Bestandsaufnahme & Architekturwechsel
- **Ausgangspunkt**: Eine frühe Electron-basierte Codebasis (dokumentiert in `funktions.md`, Stand 2026.1.0 mit ~31.600 Zeilen).
- **Entscheidung**: Wechsel von Electron zu **Tauri 2**. Gründe: Deutlich geringerer Speicherverbrauch (RAM), blitzschneller Kaltstart (< 500 ms), kleinere Installer-Größe und native Rust-Performance für rechenintensive Aufgaben (Compile, FTS5-Index, ZIP-Backups).
- **Regeldefinition**: Einführung der strikten **250-Zeilen-Regel** für alle TypeScript- und Rust-Dateien zur Vermeidung technischer Schulden.

### Phase 1: Fundament, Tauri 2 & Rust-Core
- **Rust-Backend (`src-tauri/`)**:
  - Implementierung von `core::io::project::ProjectIo` mit atomarer Speicherung (`write_atomic`).
  - Serde-Datenmodelle für `Project`, `Binder`, `DocumentMeta`, `ParsedMiraMark`.
  - ULID-Generierung (`01JF...`) für kollisionsfreie, zeitlich sortierbare IDs ohne Datenbankbindung.
  - Implementierung des `BackupManager` für rotierende ZIP-Archive bei jedem Schließen/Speichern.
  - Integration von `IndexDb` auf Basis von SQLite mit FTS5 (Full-Text Search).
- **Frontend-Grundstein**:
  - React 19 + TypeScript + Vite + Tailwind CSS Setup.
  - Etablierung des Dual-API-Prinzips: Direkte Tauri-Kommunikation bei nativer Ausführung und nahtloser `mockData.ts`-Fallback für die lokale Web-Entwicklung (`http://localhost:1420/`).

### Phase 2: Binder & Dokumentenhierarchie
- **Virtueller Binder (`BinderSidebar.tsx`)**:
  - Verschachtelte Hierarchie aus Ordnern (Kapitel) und Dokumenten (Szenen).
  - Drag-and-Drop zur intuitiven Umstrukturierung von Szenen und Kapiteln.
  - Inline-Umbenennung (`F2` oder Doppelklick) ohne modale Dialoge.
  - Farb-Labels (z. B. Plotstränge) und Status-Flags (z. B. *Zu tun*, *Entwurf*, *Überarbeitung*, *Fertig*).
- **Inspector (`InspectorSidebar.tsx`)**:
  - Metadaten-Inspektor für Synopsis, Szenen-Notizen, Wortzahl-Ziele und Statusverwaltung.

### Phase 3: TipTap 2 High-Performance Editor & Schreibmodi
- **Editor-Kern (`TipTapEditor.tsx`)**:
  - TipTap 2 mit ProseMirror-Engine für lagfreies Tippen selbst bei Romanlänge.
  - **Smart Quotes**: Automatische Ersetzung gerader Anführungszeichen durch typografische Buchzeichen beim Tippen (konfigurierbar nach Sprache: `„ “` für Deutsch, `“ ”` für Englisch, `« »` für Französisch).
  - **Typewriter Scrolling**: Hält die aktive Eingabezeile vertikal zentriert (bei 45% der Bildschirmhöhe).
  - **Fokus-Dimmung**: Inaktive Absätze werden sanft ausgeblendet (`opacity: 0.28`), um den Blick auf den aktuellen Satz zu fokussieren.
  - **Composition Mode (`CompositionModeOverlay.tsx`)**: Vollbild-Schreibumgebung ohne störende UI-Elemente mit wählbarem Farbmodus.
  - **Verbundansicht (`CompositeView.tsx` / Scrivenings)**: Mehrere Szenen eines Kapitels werden nahtlos hintereinander dargestellt und können wie ein einziges Fließdokument bearbeitet werden.

### Phase 4: Planungsansichten (Corkboard & Outliner)
- **Corkboard (`CorkboardView.tsx`)**:
  - Visuelle Pinnwand mit Karteikarten.
  - Jede Karte repräsentiert eine Szene mit Synopsis, Status-Badge und Farbbalken des zugewiesenen Labels.
- **Outliner (`OutlinerView.tsx`)**:
  - Tabellarische Gliederungsansicht zur Übersicht über Wortzahlen, Status und Metadaten aller Szenen.

### Phase 5: Story Bible & Codex
- **Codex (`CodexView.tsx`)**:
  - Dedizierte Enzyklopädie für Romanwelten.
  - Strukturierte Verwaltung nach Kategorien: Figuren (Characters), Schauplätze (Locations), Gegenstände (Items), Gruppen (Factions) und Überlieferungen (Lore).
  - Alias-System zur automatischen Erkennung im Text.

### Phase 6: Scrivener-Migration (.scriv Importer)
- **Rust-Importer (`ScrivenerImporter`)**:
  - Parser für `project.scrivx` XML-Projektbäume.
  - Automatische Konvertierung von altem Scrivener-RTF in sauberes MiraMark (Markdown).
  - Extraktion von Notizen, Synopsen und Snapshots in das `.miranovel`-Format.

### Phase 7: Compile- & Export-Pipeline
- **Multi-Format Export-Engine (`core::compile`)**:
  - **DOCX Normseite**: Deutsches Standard-Manuskript (30 Zeilen à 60 Anschläge, Monospace-Schrift, definierte Ränder).
  - **Typst PDF**: Hochästhetischer Buchsatz via Typst-Engine mit automatischer Silbentrennung nach Zielsprache.
  - **EPUB 3**: Valides E-Book-Format mit Inhaltsverzeichnis und Metadaten.
  - **Markdown**: Universeller Rohdatenexport.
  - **Echtzeit-Vorschau (`CompileModal.tsx`)**: Sofortige optische Vorschau der ersten Kapitel vor dem Rendern.

### Phase 8: Sicherheit, Snapshots & Volltextsuche
- **Snapshots (`SnapshotDrawer.tsx`)**:
  - Manuelle oder automatische Dokumentenstände.
  - Integrierter Wort-Ebene-Diff zur Visualisierung von Streichungen und Ergänzungen mit Rollback-Funktion.
- **Volltextsuche (`ProjectSearchModal.tsx`)**:
  - Schnelle Suche via SQLite FTS5 über sämtliche Szenen, Notizen und Synopsen mit Suchbegriff-Hervorhebung.

### Phase 9: Autoren-Werkzeuge, Dashboards & Timeline
- **Timeline (`TimelineView.tsx`)**: Chronologische Abbildung von Ereignissen und Handlungssträngen.
- **Dashboard (`DashboardView.tsx`)**: Gesamtwortzahl, Tagesziel, Schreibstreaks und Manuskript-Fortschrittsbalken.
- **Autoren-Kalkulator & Cover Studio**:
  - `RoyaltyCalculatorModal.tsx`: Berechnung von Tantiemen für KDP, Tolino und Eigenverlag.
  - `CoverStudioModal.tsx`: Buchcover-Planer mit Abmessungen für Rückenbreite (Spine) basierend auf Seitenzahl und Papiergewicht.
  - `CommandCenterModal.tsx`: Schneller Zugriff auf alle Werkzeuge via Tastatur (`Ctrl+K`).

### Phase 10: UI-Redesign, Auto-Save & Theme-Architektur
- **Header- & Binder-Bereinigung**:
  - Der Projektname wurde aus der oberen Menüleiste entfernt und ergonomisch direkt über dem Binder-Baum platziert.
  - Die Kopfzeile bleibt sauber und übersichtlich mit Logo, Ansichts-Reitern, Lichtschalter und Einstellungsbutton.
- **Dynamischer Speicherstatus & Auto-Save**:
  - 1,5 Sekunden Debounce-Autosave mit visuellen Feedback-Indikatoren in Header und Statusleiste:
    - 💾 **Blau**: Ungespeicherte Änderungen vorhanden
    - ⏳ **Spinner**: Wird im Hintergrund gespeichert...
    - ✅ **Grün**: Erfolgreich atomar gesichert
    - ⚠️ **Rot**: Speicherfehler
- **Modulares Theme-System (`src/themes/`)**:
  - 12 vollwertige Themes in eigenständigen Modulen:
    - **7 Theme-Familien** (mit Light- und Dark-Modus): Neutral, Luft, Wasser, Feuer, Erde, Nebel, Schatten.
    - **5 Klassiker**: Graphite Dark, Obsidian OLED, Warmes Buchpergament, Apple Paper White, Nordic Slate.
  - 1-Klick-Lichtschalter (☀️ / 🌙) für sofortigen Tag/Nacht-Wechsel.

### Phase 11: Professionelles Papierkorb-System
- **Problem**: Gelöschte Dokumente verhielten sich zuvor wie gewöhnliche Szenen, was zu Verwirrung führte.
- **Lösung (`src/components/trash/TrashView.tsx`)**:
  - Echter Papierkorb-Container (`type: "trash"`).
  - Speicherung von Metadaten: `deletedAt` (ISO-Zeitstempel mit lokalisierter Anzeige von Datum & Uhrzeit) und `originalParentId` (Dokumentation des ursprünglichen Ordners).
  - Schutz vor versehentlicher Bearbeitung: Gelöschte Dateien erhalten eine schreibgeschützte Ansicht mit gelbem Sicherheitsbanner.
  - Aktionen: Wiederherstellen (🔄) an den ursprünglichen Ort, endgültiges Löschen (🗑️) und „Papierkorb leeren“ mit Sicherheitsabfrage.

### Phase 12: Vollständige Internationalisierung (9 Sprachen) & Dossier-Lokalisierung
- **Entfernung des Top-Bar-Sprachumschalters**:
  - Zur Wahrung einer aufgeräumten Schreibumgebung wurde der `DE / EN`-Schalter aus dem Header entfernt; die Sprachwahl erfolgt strukturiert im Einstellungsmenü (`GeneralTab.tsx`).
- **Lösung des React 19 Reaktivitäts-Problems**:
  - Unter React 19 führte `i18n.changeLanguage()` ohne Context-Provider zu fehlenden UI-Neuzeichnungen.
  - In `src/main.tsx` wurde `<I18nextProvider i18n={i18n}>` als Root-Provider integriert. Dadurch schlägt jeder Sprachwechsel **sofort und live ohne Neuladen** im gesamten UI durch.
- **Vollständige Übersetzung aller 9 Sprachen**:
  - 🇩🇪 Deutsch (`de.json`), 🇬🇧 Englisch (`en.json`), 🇹🇷 Türkisch (`tr.json`), 🇫🇷 Französisch (`fr.json`), 🇪🇸 Spanisch (`es.json`), 🇮🇹 Italienisch (`it.json`), 🇧🇷 Portugiesisch (`pt-BR.json`), 🇳🇱 Niederländisch (`nl.json`), 🇵🇱 Polnisch (`pl.json`).
- **Lokalisierung der Entitäts-Dossiers**:
  - **Binder-Systemordner**: Dynamische Anzeige von *Manuskript*, *Figuren & Charaktere*, *Weltenbau & Schauplätze*, *Recherche & Notizen* und *Papierkorb* in allen Sprachen.
  - **Figuren-Editor (`CharacterEditorView.tsx` & `CharacterRelationsTab.tsx`)**: Rollen (Protagonist, Antagonist, Mentor etc.), psychologische Kernfelder (*Want*, *Need*, *Flaw*, *Fear*), Beziehungsgeflecht und Tabs.
  - **Weltenbau-Editor (`WorldEditorView.tsx`)**: Kategorien (Ort, Fraktion, Magie, Kultur, Epoche), Umgebungstypen, Zugänglichkeit, Gefahrenstufen, Atmosphäre und Geheimnisse.
  - **Recherche-Editor (`ResearchEditorView.tsx`)**: Status (Entwurf, Zu prüfen, Verifiziert), Quelltypen, Zitate, Exzerpte und Schlagwörter.
  - **Papierkorb-Pfade**: Lokalisierte Rückverfolgung des Ursprungsorts (*Original Location*).

### Phase 13: Professionelles Hamburger-Hauptmenü & Scene Intelligence
- **Barrierefreies Hamburger-Menü (`src/components/menu/`)**:
  - Platzierung oben links im Header als primärer, einheitlicher Einstiegspunkt (`MainMenu.tsx`).
  - Vollständige W3C WAI-ARIA Menüsemantik (`role="menu"`, `role="menuitem"`, `aria-haspopup="menu"`, `aria-expanded`).
  - Umfassende Tastatursteuerung:
    - `ArrowDown` / `ArrowUp`: Zyklische Navigation durch Menüeinträge und Kategorien.
    - `ArrowRight` / `Enter` / `Space`: Öffnen von Untermenüs (z. B. Scene Intelligence).
    - `ArrowLeft`: Verlassen verschachtelter Untermenüs zurück in die Elternebene.
    - `Escape` & Klick außerhalb: Sofortiges Schließen und Fokus-Rückgabe an den Hamburger-Button.
  - 7 standardisierte Hauptkategorien: **Datei**, **Bearbeiten**, **Ansicht**, **Schreibwerkzeuge**, **Projekt**, **Einstellungen**, **Hilfe**.
  - Dynamische Bildschirmrand-Kollisionsprüfung: Automatische Ausrichtung nach links, falls ein Untermenü den rechten Bildschirmrand berühren würde.
  - Plattformspezifische Tastenkürzel (`shortcutUtils.ts`): macOS zeigt Symbole (`⌘`, `⇧`, `⌥`), Windows/Linux Textkürzel (`Ctrl+`/`Strg+`, `Shift+`/`Umschalt+`).
  - Kontextsensitive Deaktivierung (`disabled`): Befehle wie *Speichern*, *Snapshot*, *Kompilieren* oder *Drucken* werden intelligent deaktiviert, wenn kein Projekt oder kein aktives Dokument geöffnet ist.
  - Vollständige Lokalisierung aller Menüeinträge in allen 9 Sprachen.
- **Schutz der System-Stammsektionen gegen Löschen & Umbenennen (`isSystemSectionNode`)**:
  - Die 5 primären Stammordner (*Manuskript*, *Figuren & Charaktere*, *Weltenbau & Schauplätze*, *Recherche & Notizen*, *Papierkorb*) sind permanent gegen Löschen und Umbenennen geschützt.
  - Im UI ([BinderSidebar.tsx](file:///f:/MiraSystems/MiraNovel/src/components/BinderSidebar.tsx)) werden Umbenennen- (`Edit2`) und Löschen-Buttons (`X`) für diese 5 Sektionen ausgeblendet; Inline-Rename via Doppelklick oder F2 ist blockiert. Der Hinzufügen-Button (`Plus`) bleibt aktiv, um Kapitel, Szenen und Dossiers unterzubringen.
  - Auch in den jeweiligen Dossier-Headern ([CharacterEditorView.tsx](file:///f:/MiraSystems/MiraNovel/src/components/character/CharacterEditorView.tsx), [WorldEditorView.tsx](file:///f:/MiraSystems/MiraNovel/src/components/world/WorldEditorView.tsx), [ResearchEditorView.tsx](file:///f:/MiraSystems/MiraNovel/src/components/research/ResearchEditorView.tsx)) ist der Titel bei Stammordnern auf `readOnly` gesetzt.
  - Auf Daten- und Operationsebene ([binderOperations.ts](file:///f:/MiraSystems/MiraNovel/src/utils/binderOperations.ts) und [App.tsx](file:///f:/MiraSystems/MiraNovel/src/App.tsx)) weisen `moveNodeToTrashInBinder`, `renameNodeInBinder` und `permanentlyDeleteNode` jegliche Manipulationsversuche an Stammordnern unverändert ab.
  - Automatisierte Tests ([src/utils/binderProtection.test.ts](file:///f:/MiraSystems/MiraNovel/src/utils/binderProtection.test.ts)) sichern dieses Verhalten kontinuierlich ab.

### Phase 14: Projekt-Erstellung (New Project Dialog) & App-Icon-Integration
- **Erstellung neuer Romane & Projekte (`src/components/modals/NewProjectModal.tsx`)**:
  - Ergonomischer Erstellungsdialog für neue `.miranovel`-Projekte.
  - Formularfelder:
    - **ProjektName / Romantitel**: Automatische Bereinigung und Validierung.
    - **Speicherort wählen**: Direkte Ordnerauswahl mit nativer Verzeichnisauswahl (`webkitdirectory`).
    - **Autor:in**: Optionaler Autorname für Metadaten und Titelei.
    - **Live-Pfadvorschau**: Visuelle Anzeige des Zielpfads (z. B. `C:/MeineRomane/MeinTitel.miranovel`).
  - Umschaltung zwischen Erstellungsmodus („Neu“) und Öffnen-Modus („Projekt öffnen...“).
  - Anbindung an das Hamburger-Menü (`Datei` -> `Neues Projekt...` [Ctrl+Alt+N] / `Projekt öffnen...` [Ctrl+O]) und den Willkommens-Screen.
  - Backend-Anbindung an atomaren Tauri-Command `create_project`.
- **App-Icon-Integration**:
  - Generierung des plattformübergreifenden Icon-Satzes aus `src-tauri/icons/miranovel.png` via `tauri icon`:
    - Windows: `icon.ico`
    - macOS: `icon.icns`
    - Linux / Web: `icon.png`, `32x32.png`, `128x128.png`, `StoreLogo.png`
  - Einbindung des MiraNovel-Icons in `public/miranovel.png` und `index.html` (`<link rel="icon">`).
  - Aktualisierung des Tauri-Fenstertitels in `src-tauri/tauri.conf.json` auf „MiraNovel“.

### Phase 15: Snapshot-Layout & Responsivitäts-Optimierung
- **Behebung der Überlagerungs- und Darstellungsfehler (`SnapshotDrawer.tsx`)**:
  - **Backdrop-Integration**: Sanftes Dimmen (`bg-black/40 backdrop-blur-xs`) des gesamten Arbeitsbereichs (Editor, Header, Inspector) bei geöffnetem Snapshot-Drawer. Verhindert visuelles Überschneiden mit dem rechten Inspektor.
  - **Click-Outside & Escape-Taste**: Klick auf den Hintergrund oder Drücken von `Escape` schließt den Drawer (bzw. das Diff-Modal) unmittelbar und sauber.
  - **Trennung von Snapshot-Steuerung & Suchfeld**:
    - **Snapshot-Steuerung**: Eigene Zeile mit Beschreibungs-Input (`flex-1 min-w-0`) und „Neu“-Schaltfläche (`shrink-0`), die bei jeder Fensterbreite exakt nebeneinander stehen und sich nicht überlagern.
    - **Suchfeld**: Neues reaktives Suchfeld (`In Snapshots suchen...`) mit Lupe und Clear-Button (`X`) zum Durchsuchen und Filtern bestehender Snapshots nach Beschreibung und Zeitstempel.
  - **Responsives Verhalten bei begrenzter Fensterbreite**:
    - Drawer-Breite dynamisch angepasst auf `w-full sm:w-[400px] max-w-[calc(100vw-1rem)]`.
    - `Header.tsx` und `ViewModeTabs.tsx`: Flexible Einklappung von Textbeschriftungen (`hidden xl:inline`, `hidden sm:inline`) auf schmalen Bildschirmen, um Überschneidungen zwischen Reiter-Navigation und Header-Werkzeugen vollständig auszuschließen.

### Phase 16: Theme-System Reaktivierung & globale CSS-Synchronisation
- **Ursachenanalyse des Aktivierungsproblems**:
  - Tailwind CSS v4 löst Farbklassen (`dark:bg-slate-900`, `border-slate-800`, `bg-white`, `text-slate-800` etc.) dynamisch über CSS-Variablen (`var(--color-slate-*)`, `var(--color-white)`) auf.
  - `src/themes/themeManager.ts` definierte zuvor lediglich `--color-neutral-*` und `--mn-*` Variablen auf `:root`. Dadurch blieben alle Slate- und White-Tokens unberührt auf ihren statischen Standardwerten.
  - `body` in `src/index.css` wies fest verdrahtete Hintergrundfarben (`#f8fafc` / `#0f172a`) auf, die Theme-Änderungen überlagerten.
  - Klassische Farbpaletten (z. B. Obsidian OLED, Warmes Buchpergament / Sepia, Graphite Dark, Apple Paper White, Nordic Slate) erhielten die `.mn-themed`-Klasse nicht.
- **Implementierte Lösungen**:
  - **Vollständige Tailwind v4 Token-Injektion (`themeManager.ts`)**:
    - Dynamische Injektion aller relevanten Tailwind-Tokens (`--color-slate-50` bis `--color-slate-950`, `--color-white`, `--color-indigo-*`, `--color-primary`, `--color-card`, `--color-border`, `--color-muted`, `--color-background`, `--color-foreground`) direkt in `:root` und `.dark`.
    - Gezielte semantische CSS-Klassen-Overrides für Dark- und Light-Mode, wodurch Header, Binder, Editor, Inspector, Modals und Werkzeugleisten ohne Einzelrefactoring unmittelbar die Palette des gewählten Themes annehmen.
    - Automatisches Hinzufügen von `.mn-themed` sowohl für alle 7 Familien (Light/Dark) als auch für alle 5 Klassiker.
  - **Globale CSS-Anbindung (`src/index.css`)**:
    - `body` und `body.dark` nutzen nun `var(--mn-surface)` und `var(--mn-text-primary)` mit fließendem 0.15s Transition-Effekt.
  - **FOUC-Prävention (`src/main.tsx`)**:
    - Synchroner Aufruf von `applyTheme(getStoredTheme())` unmittelbar vor dem React DOM-Mounting verhindert ungestylte Darstellungen beim App-Start.
  - **Automatisierte Testsuite (`src/themes/theme.test.ts`)**:
    - Vitest-Tests sichern Theme-Modus-Erkennung, Tag/Nacht-Umschaltung, Klassenvergabe und dynamische Style-Tag-Injektion lückenlos ab.

### Phase 17: Eigenes, blickdichtes Snapshot-Farbschema & Modale Deckkraft
- **Problem & Ursachenanalyse**:
  - Im Snapshot-Drawer schienen die Elemente des dahinterliegenden Inspektors („SUBSEKTION“, „Synopsis“, Metadaten etc.) durch, da `bg-card` in Tailwind CSS v4 ohne explizites Mapping transparent blieb.
- **Umgesetzte Maßnahmen**:
  - **Eigenständiges, blickdichtes Snapshot-Panel (`SnapshotDrawer.tsx`)**:
    - Feste, deckende Hintergrundfarben: `bg-slate-100 dark:bg-slate-900` mit `border-l border-slate-300 dark:border-slate-700` und tiefem Schlagschatten (`shadow-2xl`).
    - Akzentuierter Header (`bg-white dark:bg-slate-950`) mit indigo Kamera-Icon-Badge, Dokumentenstand-Zähler und sauberem Schließen-Button.
    - Vollständig blickdichte Eingabefelder und Snapshot-Karten (`bg-white dark:bg-slate-850`) zur klaren optischen Abhebung.
  - **Modulare Zerlegung (`SnapshotDiffModal.tsx`)**:
    - Auslagerung des Wort-Diff-Dialogs in eine eigene Komponente zur strikten Einhaltung der 250-Zeilen-Regel (`SnapshotDrawer.tsx`: 211 Zeilen, `SnapshotDiffModal.tsx`: 55 Zeilen).
  - **Globale CSS-Fallbacks (`src/index.css`)**:
    - Deklaration robuster Fallback-Regeln für `.bg-card`, `.bg-muted`, `.border-border`, `.text-card-foreground` etc., gebunden an `--mn-paper`, `--mn-panel`, `--mn-border`, um Transparenzfehler in allen Modal-Dialogen dauerhaft auszuschließen.
  - **Exakte Fluchtlinien-Ausrichtung des Headers an den Binder (`Header.tsx`)**:
    - Der linke Header-Bereich (`MainMenu` + `MiraNovel`) ist exakt auf `w-64` (256px) mit `border-r border-slate-200 dark:border-slate-800` fixiert, wodurch die rechte Trennlinie der Binder-Sidebar nahtlos durch den Header fortgeführt wird.
    - Der Ansichts-Umschalter (`ViewModeTabs`) beginnt unmittelbar rechts dieser Trennlinie im exakt gleichen Raster wie die `EditorToolbar` und der Editor-Inhalt.
  - **Optimierung des Editor-Textbereichs (`TipTapEditor.tsx`)**:
    - Fester, linksbündiger Binder-Abstand von 48 px (`md:pl-12`, responsive `pl-4 sm:pl-8`), wodurch der Text beim Ein- und Ausblenden des rechten Inspektors absolut stabil bleibt und nicht mehr horizontal springt.
    - Feste maximale Textbreite von 800 px (`max-w-[800px] w-full`) für optimale Lesbarkeit und Buchsatz-Ergonomie.
    - Zentrierte Darstellung bleibt im Fokus-/Composition-Modus erhalten (`mx-auto`).

### Phase 18: System-Schrifterkennung, Live-Vorschau & intelligentes Caching
- **Rust-Backend Schrifterkennung (`src-tauri/src/core/fonts.rs`)**:
  - Plattformübergreifende Erkennung installierter Schriftarten unter Windows (Registry & Font-Verzeichnisse), Linux (`fc-list` & Fontconfig) und macOS (`fc-list` & System-Fonts).
  - Unterstützung für TTF, OTF, TTC (TrueType Collections) und Variable Fonts via OpenType SFNT `name`-Tabellen-Parsing.
  - Bereinigung von Schriftschnitten ("Bold", "Italic", "Variable", "Display") und Deduplizierung zu sauberen Schriftfamilien (`BTreeSet`).
- **Frontend-Caching & Fallbacks (`src/utils/fontUtils.ts`, `src/api/projectApi.ts`)**:
  - Sofortige Bereitstellung via In-Memory- und `localStorage`-Caching zur Eliminierung von Ladeverzögerungen.
  - Intelligente Fallback-Generierung (`getFontFamilyWithFallback`): Fehlende Schriften werden automatisch über typografisch passende Buchsatz-Fallbacks (Serif, Sans-Serif, Monospace) dargestellt, ohne die im Manuskript gespeicherte Schriftauswahl zu verändern.
- **Interaktiver Font-Picker mit Live-Vorschau (`src/components/font/FontPicker.tsx`)**:
  - Live-Schriftvorschau: Jeder Eintrag zeigt den Schriftnamen sowie einen typografischen Blindtext im jeweiligen Original-Schriftsatz.
  - Schnelle Filterung mit Suchleiste, Trefferzähler und Tastaturnavigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`).

### Phase 19: Duale Farbkennzeichnung für Status & Labels im Inspektor und Binder

Um den Arbeitsfortschritt sowie die dramaturgische Gliederung von Szenen und Kapiteln auf einen Blick erfassbar zu machen, wurde ein durchdachtes Farbleitsystem im Inspektor und Binder implementiert.

#### 1. Farbpsychologie & Systemtrennung

Zur Vermeidung visueller Mehrdeutigkeiten sind **Status** und **Labels** in zwei grundlegend getrennte Farbfamilien unterteilt:

| Kategorie | Element | Empfohlene Farbe | Hex-Code | Tailwind-Token | Bedeutung & Verwendung |
|---|---|---|:---:|---|---|
| **Status** *(Fortschritt)* | **Angefangen** | 🔴 Rot | `#ef4444` | `bg-red-500` | Erste Stichpunkte, Rohfassung begonnen |
| | **In Arbeit** | 🟡 Gelb | `#eab308` | `bg-yellow-500` | Szene befindet sich aktiv im Schreibfluss |
| | **Fertig** | 🟢 Grün | `#22c55e` | `bg-emerald-500` | Abgeschlossen, lektoriert, bereit für Export |
| **Label** *(Struktur)* | **Idee** | 💡 Türkis / Cyan | `#06b6d4` | `bg-cyan-500` | Spontane Eingebung, Gedankennotiz, alternatives Konzept |
| | **Hauptkapitel** | 📘 Königsblau | `#3b82f6` | `bg-blue-500` | Tragende Säule des Hauptplots / Primärhandlung |
| | **Nebenplot** | 🟣 Lila / Violett | `#a855f7` | `bg-purple-500` | Subplot, Charakter-Nebenstrang, Hintergrundhandlung |

> **Ergonomischer Vorteil:** Status nutzt warme Ampelfarben (Rot, Gelb, Grün), während Labels kühle Strukturfarben (Türkis, Blau, Lila) verwenden. Autor:innen erkennen den Status und Typ einer Szene ohne geistige Überlastung intuitiv im Bruchteil einer Sekunde.

#### 2. Implementierung im Inspektor (`src/components/InspectorSidebar.tsx`)

- **Runde Farb-Badges neben Überschriften**: Direkt neben den Labels `Status` und `Label` befindet sich ein `w-2.5 h-2.5 rounded-full`-Badge mit dezenter Schatten- und Ring-Kontur in der Farbe des aktuell zugewiesenen Eintrags.
- **Aktiver Farbpunkt im Dropdown-Feld**: In den nativen `<select>`-Feldern wird links ein absolut positionierter Farbkreis gerendert (`absolute left-2.5 w-2 h-2 rounded-full`), während das Eingabefeld per `pl-6` eingerückt wird.
- **Unicode-Kennzeichnung in den Optionen**: Jede Auswahlliste zeigt zur barrierefreien Orientierung ein führendes Unicode-Bullet `●` vor dem Namen.

```
┌──────────────────────────────────────────────┐
│ STATUS               🔴 │ LABEL            💡│
├─────────────────────────┼────────────────────┤
│ [ 🔴 Angefangen      ▼] │ [ 💡 Idee        ▼]│
└─────────────────────────┴────────────────────┘
```

#### 3. Implementierung im Binder: Die Dual-Badge-Pille (`src/components/BinderSidebar.tsx`)

Um im vertikalen Binder-Baum **beide** Attribute gleichzeitig darzustellen, ohne den Lesefluss oder die Schnellaktionen zu behindern, werden beide Farbpunkte in einer eleganten Pille rechts neben dem Titel gebündelt:

```text
[ 📁 Kapitel 1: Der Nebel                ( 🟡  📘 ) ]  --> "Status: In Arbeit • Label: Hauptkapitel"
[   📄 Szene 1: Am Kai                   ( 🟡  📘 ) ]  --> "Status: In Arbeit • Label: Hauptkapitel"
[   📄 Szene 2: Das Treffen              ( 🔴  💡 ) ]  --> "Status: Angefangen • Label: Idee"
[ 📁 Kapitel 2: Die Speicherstadt        ( 🔴  📘 ) ]  --> "Status: Angefangen • Label: Hauptkapitel"
[   📄 Szene 1: Morgendämmerung          ( 🟢  🟣 ) ]  --> "Status: Fertig • Label: Nebenplot"
```

- **Pillen-Container**: Subtiler Hintergrund (`bg-slate-200/60 dark:bg-slate-800/80`) mit abgerundeter Kontur (`border border-slate-300/40 dark:border-slate-700/60 px-1.5 py-0.5 rounded-full shrink-0 ml-auto`).
- **Punkte-Anordnung**:
  - **Links**: Status-Punkt (`w-2 h-2 rounded-full ring-1 ring-black/10 dark:ring-white/20`).
  - **Rechts**: Label-Punkt (`w-2 h-2 rounded-full ring-1 ring-black/10 dark:ring-white/20`).
  - Ist nur eines von beiden vergeben, rendert die Pille exakt den einzelnen relevanten Punkt.
- **Interaktiver Tooltip**: Beim Überfahren mit der Maus zeigt der native HTML-Tooltip den vollständigen Text an (z. B. `Status: In Arbeit • Label: Hauptkapitel`).
- **Hover-Stabilität**: Die Aktions-Schaltflächen (Hinzufügen, Umbenennen, Löschen) blenden sich nahtlos neben der Pille ein, ohne das Layout zu verschieben.

#### 4. Backend- & Mockdaten-Synchronisation

- **TypeScript-Mockdaten (`src/api/mockData.ts`)**: Definition der Standard-IDs `st_angefangen`, `st_in_arbeit`, `st_fertig` sowie `lbl_idee`, `lbl_kapitel`, `lbl_nebenplot`.
- **Rust-Projektmodell (`src-tauri/src/core/models/project.rs`)**: `default_statuses()` und `default_labels()` liefern dieselben validierten Standardwerte für neue Projekte.
- **Rust-Bindermodell (`src-tauri/src/core/models/binder.rs`)**: Synchronisierte Standard-Statusverknüpfung (`st_in_arbeit`).

### Phase 20: Vollständige Realisierung des erweiterten Druckstudios (Advanced Print Studio)

In direkter Fortführung der Spezifikation wurde das professionelle Druckstudio für MiraNovel modular realisiert und in alle Menü- und Tastaturebenen integriert.

- **Kern-Engine & Typografie (`src/utils/printEngine.ts`, `src/types/print.ts`)**:
  - Dynamische Filterung der Druckdokumente nach Bereich: Gesamtes Manuskript, Aktuelles Kapitel, Aktuelle Szene oder benutzerdefinierte Auswahl.
  - Vollständige Implementierung der Presets: Standard-Normseite (Courier Prime, 30 Zeilen à 60 Anschläge, 30mm Ränder), Lektorats-Fahne (Garamond 11pt, doppelter Zeilenabstand, 50mm Korrekturrand rechts, Zeilennummerierung), Taschenbuch A5 (Bundsteg-Innenrand, Schmutztitel) und Öko/Kompaktdruck.
  - Template-Interpolation für Kopf-/Fußzeilen: `{{author}}`, `{{title}}`, `{{chapter}}`, `{{scene}}`, `{{page}}`, `{{totalPages}}`, `{{date}}`.
- **CSS Paged Media & Druckstile (`src/styles/print.css`)**:
  - Exakte `@page`-Vorgaben mit dynamischer Variablen-Injektion (`--print-margin-*`, `--print-font-size`, `--print-line-height`).
  - Spezieller `#miranovel-active-print-root`-Container für saubere, isolierte Druckausgabe ohne Artefakte der Benutzeroberfläche.
  - Wasserzeichen-Layer mit anpassbarer Deckkraft (`ENTWURF`, `VERTRAULICH`, `REZENSION`, `LEKTORAT`).
- **Benutzeroberfläche & Live-Vorschau (`src/components/print/`)**:
  - `PrintSettingsPanel.tsx`: Kompakte Steuerleiste für Presets, Druckbereiche, Typografie, Schieberegler für Ränder und Wasserzeichen.
  - `PrintPreviewContainer.tsx`: Interaktive Doppelseiten- (Buchgefühl) und Einzelseiten-Vorschau mit Zoom (`ZoomIn`/`ZoomOut`, 40%–150%), nativer Paginierung und Blätter-Steuerung.
  - `PrintModal.tsx`: Bildschirmfüllendes Dialogstudio mit Tastatursteuerung (`Escape`, `Ctrl+P`), PDF-Export-Schaltfläche und Direktdruck.
- **Systemweite Integration & Shortcuts**:
  - Globale Tastenkombination `Ctrl+P` / `Cmd+P` via `src/hooks/useGlobalShortcuts.ts`.
  - Hauptmenü-Eintrag `Datei > Drucken` in `src/components/Header.tsx`.
  - Direkter Schnellbefehl im Command Center (`Ctrl+K` -> `Druckstudio`).
- **Testabdeckung**:
  - Neue Vitest-Testsuite `src/utils/printEngine.test.ts` sichert alle Paginierungs-, Preset- und Interpolationsfunktionen lückenlos ab (24/24 Tests grün).

---

## 4. Das `.miranovel`-Paketformat

Das Projektformat ist als Verzeichnisbündel konzipiert. Jedes Projekt ist ein Ordner mit der Endung `.miranovel`.

```
MeinRoman.miranovel/
├── project.json              # Globale Projekteinstellungen, Autor, Labels, Statuses
├── binder.json               # Baumstruktur aller Ordner, Szenen und Sektionen
├── docs/                     # Textdateien und Metadaten (ULID-benannt)
│   ├── 01JF8A9B2C.md         # Reine Markdown-/MiraMark-Datei (Fließtext)
│   ├── 01JF8A9B2C.meta.json  # Dokumenten-Metadaten (Synopsis, Notizen, Ziele)
│   └── ...
├── codex/                    # Story Bible Einträge
│   ├── 01JF9X7Y1Z.md         # Steckbrief / Beschreibung
│   └── 01JF9X7Y1Z.meta.json  # Kategorie (character, location), Aliase, Tags
├── snapshots/                # Versionierung
│   └── 01JF8A9B2C/
│       └── 20261021-090000.json
├── .cache/                   # Flüchtige Caches (kann gelöscht werden)
│   └── index.sqlite          # SQLite FTS5 Volltextindex & Wortzählung
└── backups/                  # Automatische rotierende ZIP-Archive
    ├── 2026-10-21_08-30.zip
    └── ...
```

### Atomare I/O-Sicherheit (`write_atomic`)

Um Korruption bei Systemabstürzen auszuschließen, folgt jede Dateioperation in Rust diesem Schema:

```
1. Dateiinhalt im Arbeitsspeicher serialisieren (JSON / UTF-8 Markdown)
2. Schreiben in temporäre Datei: `path.with_extension("tmp_12345")`
3. Flush & sync auf die Festplatte (`File::sync_all`)
4. Atomarer Systemaufruf: `std::fs::rename(tmp_path, target_path)`
```

---

## 5. Die strikte 250-Zeilen-Regel & Code-Qualität

Um maximale Wartbarkeit, Lesbarkeit und Stabilität zu garantieren, gilt für das gesamte Projekt ein festes Zeilenlimit:

> **Regel:** Keine `.ts`-, `.tsx`- oder `.rs`-Datei darf mehr als **250 physische Zeilen** lang sein.

### Aktuelle Zeilenstatistik der Kernkomponenten

| Datei | Pfad | Zeilen | Status |
|---|---|:---:|:---:|
| `TrashView.tsx` | `src/components/trash/TrashView.tsx` | **225** | ✅ Konform |
| `App.tsx` | `src/App.tsx` | **223** | ✅ Konform |
| `binderOperations.ts` | `src/utils/binderOperations.ts` | **223** | ✅ Konform |
| `BinderSidebar.tsx` | `src/components/BinderSidebar.tsx` | **247** | ✅ Konform |
| `CharacterEditorView.tsx` | `src/components/character/CharacterEditorView.tsx` | **220** | ✅ Konform |
| `NewProjectModal.tsx` | `src/components/modals/NewProjectModal.tsx` | **219** | ✅ Konform |
| `SceneIntelligenceView.tsx` | `src/components/SceneIntelligenceView.tsx` | **216** | ✅ Konform |
| `projectApi.ts` | `src/api/projectApi.ts` | **240** | ✅ Konform |
| `fonts.rs` | `src-tauri/src/core/fonts.rs` | **231** | ✅ Konform |
| `EditorToolbar.tsx` | `src/components/EditorToolbar.tsx` | **213** | ✅ Konform |
| `ResearchEditorView.tsx` | `src/components/research/ResearchEditorView.tsx` | **206** | ✅ Konform |
| `themeManager.ts` | `src/themes/themeManager.ts` | **208** | ✅ Konform |
| `Header.tsx` | `src/components/Header.tsx` | **223** | ✅ Konform |
| `WorldEditorView.tsx` | `src/components/world/WorldEditorView.tsx` | **195** | ✅ Konform |
| `DashboardView.tsx` | `src/components/DashboardView.tsx` | **186** | ✅ Konform |
| `TipTapEditor.tsx` | `src/components/TipTapEditor.tsx` | **183** | ✅ Konform |
| `InspectorSidebar.tsx` | `src/components/InspectorSidebar.tsx` | **180** | ✅ Konform |
| `CodexView.tsx` | `src/components/CodexView.tsx` | **179** | ✅ Konform |
| `FontPicker.tsx` | `src/components/font/FontPicker.tsx` | **168** | ✅ Konform |
| `SnapshotDrawer.tsx` | `src/components/snapshots/SnapshotDrawer.tsx` | **211** | ✅ Konform |
| `PrintSettingsPanel.tsx` | `src/components/print/PrintSettingsPanel.tsx` | **217** | ✅ Konform |
| `AppModals.tsx` | `src/components/AppModals.tsx` | **199** | ✅ Konform |
| `CommandCenter.tsx` | `src/components/CommandCenter.tsx` | **193** | ✅ Konform |
| `printEngine.ts` | `src/utils/printEngine.ts` | **187** | ✅ Konform |
| `PrintModal.tsx` | `src/components/print/PrintModal.tsx` | **141** | ✅ Konform |
| `PrintPreviewContainer.tsx` | `src/components/print/PrintPreviewContainer.tsx` | **132** | ✅ Konform |
| `ViewModeTabs.tsx` | `src/components/ViewModeTabs.tsx` | **111** | ✅ Konform |
| `CharacterRelationsTab.tsx` | `src/components/character/CharacterRelationsTab.tsx` | **69** | ✅ Konform |
| `SnapshotDiffModal.tsx` | `src/components/snapshots/SnapshotDiffModal.tsx` | **55** | ✅ Konform |

---

## 6. Detaillierte Feature-Matrix

| Kategorie | Funktion | Beschreibung | Status |
|---|---|---|:---:|
| **Projekt** | Neues Projekt | Dialog mit Ordnerwahl, Projekttitel, Autor und Pfadvorschau. | ✅ Fertig |
| **Projekt** | Desktop Icon | Offizielles MiraNovel-Iconset für Windows (.ico), macOS (.icns), Linux & Web. | ✅ Fertig |
| **Editor** | TipTap 2 Rich Text | Formatierungen: Fett, Kursiv, Unterstrichen, Durchgestrichen, H1, H2, Zitat, Listen, Ausrichtung (Links, Zentriert, Rechts, Blocksatz). | ✅ Fertig |
| **Editor** | Smart Quotes | Automatische Sprachanpassung der Anführungszeichen beim Tippen („ “, “ ”, « »). | ✅ Fertig |
| **Editor** | Typewriter Scrolling | Vertikale Zentrierung der aktuellen Schreibzeile im Sichtfeld. | ✅ Fertig |
| **Editor** | Fokus-Dimmung | Sanfte Abdunklung inaktiver Absätze zur Konzentrationsförderung. | ✅ Fertig |
| **Editor** | Composition Mode | Ablenkungsfreier Vollbildmodus mit eigenen Farb-Themes. | ✅ Fertig |
| **Struktur** | Binder | Beliebig tief verschachtelbare Ordner und Szenen mit Drag & Drop. | ✅ Fertig |
| **Struktur** | Binder Dual-Badge | Simultane Anzeige von Status- (Fortschritt) und Labelfarbe (Typ) als kompakte Pille mit Kombi-Tooltip. | ✅ Fertig |
| **Struktur** | Smart Add | Kontextsensitives Anlegen von Kapiteln, Szenen oder Dossiers mit `+`. | ✅ Fertig |
| **Struktur** | System-Schutz | Lösch- und Umbenennungsschutz für Hauptsektionen (Manuskript, Figuren etc.). | ✅ Fertig |
| **Struktur** | Papierkorb-System | Vollwertige Papierkorbverwaltung mit Löschzeitpunkt, Ursprungsort und Wiederherstellung. | ✅ Fertig |
| **Inspektor** | Status & Label Farbleitsystem | Runder Farb-Badge an Überschriften, aktiver Farbindikator im Dropdown und Bullet-Kennzeichnung. | ✅ Fertig |
| **Ansichten** | Verbundansicht | Nahtlose Bearbeitung zusammenhängender Kapitel (*Composite View*). | ✅ Fertig |
| **Ansichten** | Corkboard | Virtuelle Pinnwand mit Karteikarten, Farblabels und Synopsen. | ✅ Fertig |
| **Ansichten** | Outliner | Tabellarische Manuskriptübersicht mit Metadaten-Filterung. | ✅ Fertig |
| **Worldbuilding**| Codex / Story Bible | Enzyklopädie für Figuren, Orte, Gegenstände, Gruppen und Lore mit Schnellsuche. | ✅ Fertig |
| **Dossiers** | Figuren-Editor | Psychologischer Steckbrief (*Want, Need, Flaw, Fear*) und Beziehungsnetzwerk. | ✅ Fertig |
| **Dossiers** | Weltenbau-Editor | Schauplatz-Dossiers mit Gefahrenstufen, Sinnenwahrnehmungen und Geheimnissen. | ✅ Fertig |
| **Dossiers** | Recherche-Editor | Quellenverwaltung mit Zitaten, Exzerpten und Verifikationsstatus. | ✅ Fertig |
| **Export** | Normseite DOCX | Manuskript-Standard (30 Zeilen à 60 Anschläge, Monospace). | ✅ Fertig |
| **Export** | Typst PDF | Typografischer Buchsatz mit automatischer Silbentrennung. | ✅ Fertig |
| **Export** | EPUB 3 & Markdown | Valide E-Books und universeller Markdown-Export mit Live-Vorschau. | ✅ Fertig |
| **Druck** | Advanced Print Studio | Vollwertiges Druckstudio mit Normseite, Lektorats-Fahne, Taschenbuch, Doppelseiten-Vorschau & Wasserzeichen. | ✅ Fertig |
| **Import** | Scrivener (.scriv) | Nativer Import von Scrivener-Projekten inkl. Binder, RTF-Konvertierung und Notizen. | ✅ Fertig |
| **Sicherheit** | Snapshots & Diff | Automatische und manuelle Versionsstände mit Wort-Diff und Rollback. | ✅ Fertig |
| **Sicherheit** | Volltextsuche | High-Speed SQLite FTS5 Suche über alle Texte und Metadaten. | ✅ Fertig |
| **Sicherheit** | Auto-Save & Backups | 1,5s Debounce-Autosave mit dynamischen Statusfarben & rotierenden ZIP-Archiven. | ✅ Fertig |
| **Design** | 12 Themes | 7 Theme-Familien (Light/Dark) + 5 Klassiker mit 1-Klick Tag/Nacht-Lichtschalter. | ✅ Fertig |
| **i18n** | 9 Sprachen | Deutsch, Englisch, Türkisch, Französisch, Spanisch, Italienisch, Portugiesisch, Niederländisch, Polnisch. | ✅ Fertig |

---

## 7. Status quo & Ausblick (Nächste Meilensteine)

Der aktuelle Entwicklungsstand ist voll funktionsfähig, stabil, typensicher und vollständig lokalisiert.

## 8. Spezifikation & Architektur: Erweiterte Druckfunktion (Advanced Print Studio)

> **Status:** ✅ Vollständig implementiert, getestet & integriert (Phase 20)  
> **Modul-Ziel:** Vollwertiges Autoren-Druckstudio für Szenen-, Kapitel-, Manuskript- und Lektoratsausdrucke mit Live-Vorschau, Buchsatz-Presets, Paginierung und Wasserzeichen.

---

### 1. Vision & Anwendungsbereiche

Klassische Schreibprogramme beschränken sich häufig auf ein primitives `window.print()`, das weder Buchsatzregeln noch Normseiten oder wechselnde Kopfzeilen beherrscht. MiraNovel erhält ein **professionelles, modulares Druckstudio**, das Autoren in allen Phasen des Schreibprozesses unterstützt:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ANWENDUNGSBEREICHE                              │
├───────────────────┬───────────────────┬────────────────────────────────┤
│ 1. LEKTORAT       │ 2. VERLAGSEINREI- │ 3. TESTLESER & VORABDRUCK      │
│    (Korrekturrand,│    CHUNG          │    (Doppelseitiges Buchformat, │
│     Zeilennummern,│    (Standard-     │     Szenentrenner, Bundsteg,   │
│     Notizfelder)  │     Normseite)    │     Wasserzeichen "Entwurf")   │
└───────────────────┴───────────────────┴────────────────────────────────┘
```

---

### 2. Funktionale Kernanforderungen

#### 2.1 Druckbereich-Selektion (Print Scope)
- **Aktives Einzeldokument**: Druckt exakt die aktuell im Editor bearbeitete Szene.
- **Aktuelles Kapitel**: Druckt den übergeordneten Kapitelordner inklusive aller hierarchisch untergeordneten Szenen.
- **Gesamtes Manuskript**: Druckt alle Binder-Knoten, bei denen `includeInCompile: true` gesetzt ist.
- **Benutzerdefinierte Auswahl**: Checkbox-Baum zur freien Zusammenstellung beliebiger Ordner und Dokumente.
- **Dossiers & Story Bible**: Druck von Figuren-Steckbriefen, Schauplatz-Dossiers und Recherche-Quellen mit strukturierter Tabelle.
- **Revisions-Modus**: Druckt Textabschnitte optional inklusive vorangestellter Synopsis, Notizen, Wortzähler, Status und Labels.

#### 2.2 Typografische Druck-Presets

| Preset | Schrift & Größe | Zeilenabstand | Ränder (O / U / L / R) | Besonderheiten |
|---|---|:---:|---|---|
| **Standard-Normseite** | Courier Prime 12pt | 1.5 (24pt fest) | 30 / 30 / 30 / 30 mm | 30 Zeilen à 60 Zeichen, Seitenzahl & Autor oben rechts |
| **Lektorats-Fahne** | Garamond / Georgia 11pt | 2.0 (doppelt) | 25 / 25 / 25 / **50 mm** | Breiter Korrekturrand rechts, Zeilennummerierung (alle 5 Zeilen) |
| **Taschenbuch (A5)** | Minion / Serif 10.5pt | 1.35 | 20 / 22 / **24 (Bund)** / 18 mm | Reziproker Innensteg für Buchbindung, Schmutztitel |
| **Kompaktdruck / Öko** | System-Sans 9pt | 1.15 | 12 / 12 / 12 / 12 mm | 2 logische Seiten pro Blatt, minimale Tonernutzung |
| **Individuell** | Frei wählbar | Frei (1.0–2.5) | Manuell einstellbar | Eigene Ränder, Schriftarten und Abstände |

#### 2.3 Dynamische Kopf- & Fußzeilen-Engine

Kopf- und Fußzeilen unterstützen dynamische Platzhalter, dreispaltige Ausrichtung (Links, Mitte, Rechts) sowie gespiegelte Duplex-Layouts:

- **Unterstützte Variablen**:
  - `{{title}}` — Buchtitel
  - `{{author}}` — Autor:innenname
  - `{{chapter}}` — Name des aktuellen Kapitels
  - `{{scene}}` — Titel der aktuellen Szene
  - `{{page}}` — Aktuelle Seitennummer
  - `{{totalPages}}` — Gesamtzahl der generierten Druckseiten
  - `{{date}}` — Druckdatum (formatiert nach Systemsprache)
  - `{{wordCount}}` — Wortanzahl des gedruckten Bereichs
- **Duplex-Regeln (Verso / Recto)**:
  - *Gerade Seiten (Links)*: Buchtitel links, Seitenzahl außen.
  - *Ungerade Seiten (Rechts)*: Aktuelles Kapitel zentriert, Seitenzahl außen.
- **Kapitelstart-Unterdrückung**:
  - Auf der ersten Seite eines neuen Kapitels wird die Kopfzeile automatisch ausgeblendet; die Paginierung erfolgt versenkt in der Fußzeile mittig.

#### 2.4 Szenentrenner & Paginierungs-Steuerung

- **Szenentrenner-Stile**:
  1. *Einfache Leerzeile* (Standard)
  2. *Asterismus* (`* * *` zentriert)
  3. *Typografisches Ornament* (`✦ ✦ ✦` oder `#`)
  4. *Nummeriert* (Szene 1, Szene 2 ...)
- **Kapitelumbruch-Modi**:
  - *Immer neue Seite* (Page Break)
  - *Rechtsstart* (Kapitel beginnen im Buchsatz zwingend auf ungeraden / rechten Seiten, leere Vakatseite bei Bedarf)
  - *Fortlaufend* (Für Anthologien oder Kurzgeschichten mit Trennlinie)

#### 2.5 Sicherheit & Wasserzeichen-Generator

- Optionale diagonale Text-Wasserzeichen über jede gedruckte Seite:
  - Vorlagen: `ENTWURF`, `VERTRAULICH`, `REZENSIONSEXEMPLAR`, `LEKTORAT STAND {{date}}`.
  - Anpassbare Deckkraft (10 % bis 35 %) zur Gewährleistung der vollen Lesbarkeit des Haupttextes.

---

### 3. UI-Konzept: Interaktives Print-Modal (`PrintModal.tsx`)

Das Druckstudio öffnet sich als bildschirmfüllendes, modales Overlay mit Zwei-Spalten-Architektur:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  DRUCKSTUDIO — DER SCHATTEN VON HAMBURG                             [Esc] [✕] │
├──────────────────────────┬───────────────────────────────────────────────────┤
│ EINSTELLUNGEN & VORLAGEN │ LIVE-DRUCKVORSCHAU (Doppelseite)                  │
├──────────────────────────┤                                                   │
│ Druckbereich:            │   ┌─────────────────────┐   ┌─────────────────┐   │
│ [ Gesamtes Manuskript ▼] │   │ Kemal               │   │ Der Schatten... │   │
│                          │   │                     │   │                 │   │
│ Druckprofil:             │   │ 1. Der Nebel        │   │ Kemal zog den   │   │
│ [ Standard-Normseite  ▼] │   │                     │   │ Kragen hoch und │   │
│                          │   │ Der dichte Nebel    │   │ sah in das dunkle│  │
│ Typografie & Ränder:     │   │ über der Elbe lag   │   │ Wasser des Kais.│   │
│ • Schrift: Courier Prime │   │ schwer auf den      │   │                 │   │
│ • Ränder: 30mm rundum    │   │ Kaispeichern...     │   │                 │   │
│                          │   │                     │   │                 │   │
│ Kopf- & Fußzeile:        │   │               [ 1 ] │   │           [ 2 ] │   │
│ ☑ Kapitelstarts versenken│   └─────────────────────┘   └─────────────────┘   │
│ ☑ Duplex spiegeln        │                                                   │
│                          │  Zoom: [ - ] 100% [ + ]   Blättern: ◀ [ 1-2 / 48 ] ▶│
│ Wasserzeichen:           ├───────────────────────────────────────────────────┤
│ [ Kein Wasserzeichen  ▼] │ Selections-Druck: [ 1-48       ]   Drucker: System│
├──────────────────────────┴───────────────────────────────────────────────────┤
│ Abbrechen                                              [ PDF Export ] [ Drucken ]│
└──────────────────────────────────────────────────────────────────────────────┘
```

---

### 4. Technische Komponenten-Architektur (Strikte $\le 250$-Zeilen-Regel)

Zur Wahrung der Wartbarkeit und Einhaltung des 250-Zeilen-Limits wird das Drucksystem in fünf fokussierte Module zerlegt:

```
src/
├── components/
│   └── print/
│       ├── PrintModal.tsx             # Orchestrierung, Hotkeys, Schließen (~190 Zeilen)
│       ├── PrintSettingsPanel.tsx     # Konfigurationsleiste für Presets & Ränder (~210 Zeilen)
│       └── PrintPreviewContainer.tsx  # Doppelseiten-/Einzelseiten-Canvas (~180 Zeilen)
├── utils/
│   └── printEngine.ts                 # HTML-Generierung, Paginierung, Platzhalter (~220 Zeilen)
└── styles/
    └── print.css                      # CSS Paged Media Regeln (@page, Umbrüche) (~110 Zeilen)
```

#### 4.1 Aufgabenverteilung der Komponenten

1. **`src/utils/printEngine.ts`**:
   - Extrahiert Textblöcke aus Binder-Knoten und wandelt TipTap-JSON / HTML in bereinigtes Druck-HTML um.
   - Berechnet Zeilenumbrüche, Normseiten-Äquivalente und interpoliert Variablen (`{{title}}`, `{{author}}`, etc.).
   - Fügt konfigurierte Szenentrenner und Kapitel-Seitenumbrüche (`<div class="page-break"></div>`) ein.
2. **`src/styles/print.css`**:
   - Definiert CSS Paged Media `@page`:
     ```css
     @page {
       size: A4 portrait;
       margin: var(--print-margin-top) var(--print-margin-right) var(--print-margin-bottom) var(--print-margin-left);
       @bottom-center { content: counter(page); }
     }
     @media print {
       body { background: white !important; color: black !important; }
       .no-print { display: none !important; }
       .page-break { break-after: page; page-break-after: always; }
     }
     ```
3. **`src/components/print/PrintPreviewContainer.tsx`**:
   - Skaliert die gerenderten Seiten virtuell über CSS-Transform (`scale(zoom)`) für die Voransicht im Browser/Tauri-Fenster.
   - Unterstützt nahtloses horizontales Blättern durch das gesamte Buch.
4. **`src/components/print/PrintSettingsPanel.tsx`**:
   - Auswahl der 5 Druck-Presets mit Sofort-Aktualisierung der Vorschau.
   - Schieberegler für Zoom, Ränder und Wasserzeichen-Deckkraft.
5. **`src/components/print/PrintModal.tsx`**:
   - Bindet an `window.print()` oder Tauri Systemdialoge an.
   - Tastenkürzel: `Ctrl+P` / `Cmd+P` löst Drucken aus, `Escape` schließt das Studio.

---

### 5. Schritt-für-Schritt Implementierungs-Fahrplan

| Schritt | Modul / Datei | Meilenstein & Deliverable | Abhängigkeiten |
|:---:|---|---|---|
| **1** | `src/styles/print.css` & `src/utils/printEngine.ts` | Paged Media CSS-Regeln, Normseiten-Berechnung & Variablen-Ersetzung | Keine |
| **2** | `src/components/print/PrintSettingsPanel.tsx` | Preset-Selektor (Normseite, Lektorat, Taschenbuch, Öko) & Steuerung | Schritt 1 |
| **3** | `src/components/print/PrintPreviewContainer.tsx` | Interaktiver Doppelseiten-Viewer mit Zoom und Seitennavigation | Schritt 1, 2 |
| **4** | `src/components/print/PrintModal.tsx` | Zentraler Modal-Dialog mit Tastaturnavigation und Druckauslösung | Schritt 2, 3 |
| **5** | `src/components/Header.tsx` & `CommandCenter.tsx` | Verknüpfung von `Drucken` im Hauptmenü (`Datei > Drucken`) und Shortcuts | Schritt 4 |
| **6** | `src/utils/printEngine.test.ts` | Vitest-Testsuite für Paginierung, Platzhalter und Umbrüche | Schritt 1–5 |

---

## 9. Compile-Studio Optimierung & Export-Ordner-Auswahl (Phase 21)

> **Status:** ✅ Vollständig implementiert, getestet & verifiziert (Phase 21)  
> **Modul-Ziel:** Exakte, dynamische Wörter- und Seitenzählung für das Kompilieren nach Schreibpausen sowie benutzerdefinierte Zielordner-Auswahl für den Manuskript-Export.

---

### 1. Analyse & Behebung der Compile-Probleme

1. **Falsche Wörterzahl (Word Count Accuracy):**
   - **Ursache A (Browser/Mock-Modus):** In `src/api/projectApi.ts` lieferte die Methode `previewCompile` statisch hardcodierte `total_words: 1240, estimated_pages: 5, sections_count: 2`, unabhängig vom tatsächlichen Projektumfang oder vorgenommenen Änderungen im Editor.
   - **Ursache B (Stammordner-Struktur):** Im Rust-Kompilierer (`pipeline.rs`) wurde der Wurzelordner `Manuskript` (Tiefe 0) fälschlicherweise als `Kapitel 1: Manuskript` mit 0 Wörtern gewertet, was die Kapitelzählung und Abschnittsstruktur verzerrte.
   - **Ursache C (Schreibpause & Autosave-Synchronisation):** Vor dem Öffnen des Compile-Modals (per Menü oder Tastenkürzel `Ctrl+Shift+E`) wurde der Editor-Puffer nicht erzwungen gespeichert, wodurch nach einer kurzen Schreibpause noch ungespeicherte Wörter im Speicher lagen.
   - **Lösung:** 
     - Erstellung von `src/utils/compileEngine.ts`: Exakte Traversierung der Binder-Hierarchie mit Ignorieren von Papierkorb, Berücksichtigung von `includeInCompile` & `excluded_node_ids`, Überspringen des Stamm-Containers `Manuskript` als Kapitel und dynamische Summation der Wörter.
     - Automatische Auslösung von `handleSave()` beim Öffnen des Compile-Modals, sodass der Editorinhalt sofort auf die Festplatte bzw. den Speicher synchronisiert wird.
     - Rust-Pipeline (`src-tauri/src/core/compile/pipeline.rs`) erkennt `is_root_container` auf Ebene 0 und traversiert direkt in die Unterkapitel.

2. **Export-Ordner-Auswahl (Export Folder Selection):**
   - **Ursache:** Der Exportpfad war fest auf `${projectPath}/export/${title}.${ext}` verdrahtet, ohne dass der Benutzer das Zielverzeichnis anpassen oder durchsuchen konnte.
   - **Lösung:**
     - Neue modulare Komponente `src/components/compile/CompileFolderPicker.tsx`:
       - Direkt editierbares Pfad-Eingabefeld mit Systempfad.
       - „Durchsuchen“-Schaltfläche mit Ordnerauswahl-Dialog (`webkitdirectory`).
       - 1-Klick-Schnellwahl für Zielordner (`Projekt /export`, `Desktop`, `Downloads`).
       - Zieldatei-Vorschau mit dynamischem Dateinamen und Format-Badge (z. B. `.docx`, `.epub`, `.md`).
     - Dual-Modus: Im Tauri-Desktop-Betrieb wird der gewählte Ordnerpfad direkt vom Rust-Backend erstellt und beschrieben; im Web-Modus löst `downloadCompiledFile` einen direkten Browser-Download aus.

---

### 2. Komponenten-Architektur (Phase 21)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        COMPILE ARCHITEKTUR                             │
├───────────────────────────────────┬────────────────────────────────────┤
│ 1. BERECHNUNG & STATISTIK         │ 2. ZIELORDNER & EXPORT             │
│    • compileEngine.ts             │    • CompileFolderPicker.tsx       │
│      - buildCompiledSections()    │      - Dateisystem-Dialog          │
│      - calculateCompileStats()    │      - Pfad-Editor & Schnellwahl   │
│      - renderCompileHtmlPreview() │      - Zieldatei-Vorschau          │
│    • Rust pipeline.rs             │    • CompileModal.tsx              │
│      - is_root_container Filter   │      - handleExport()              │
│      - calculate_stats()          │      - downloadCompiledFile()      │
└───────────────────────────────────┴────────────────────────────────────┘
```

---

## 10. Scrivener-Projekt-Import Integration (Phase 22)

> **Status:** ✅ Vollständig integriert, getestet & verifiziert (Phase 22)  
> **Modul-Ziel:** Nahtlose Verfügbarkeit des Scrivener-Imports (`.scriv`) aus allen relevanten Bereichen der Anwendung (Hauptmenü, Befehlszentrale, Projektdialoge).

---

### 1. Ausgangslage & Problembehebung

* **Ursache:** Die Backend-Import-Logik für Scrivener (`ScrivenerImporter`, XML-Parser für `project.scrivx`, RTF-Konverter) war zwar im Rust-Core und im API-Layer vorhanden, in der Benutzeroberfläche jedoch ausschließlich im `WelcomeModal` platziert. Da MiraNovel beim Start direkt ein aktives Projekt lädt, war das `WelcomeModal` für den Benutzer im normalen Arbeitsfluss unsichtbar. Es gab keinen Menüeintrag und keinen Schnellbefehl.
* **Lösung:**
  1. **Neues `ScrivenerImportModal.tsx`**: Eigenständiger Dialog mit Dateisystem-Ordnerauswahl (`webkitdirectory`), Pfadvalidierung, Feature-Übersicht (Übernahme von Binder, RTF-zu-MiraMark Konvertierung, Synopsen & Metadaten) sowie Ladezustands-Anzeige.
  2. **Hauptmenü (`Datei` / `File`)**: Neuer Menüeintrag `menu.importScrivener` („Scrivener-Projekt importieren...“) mit Tastaturkürzel `Ctrl+Alt+I` / `Strg+Alt+I` und Icon `FileUp`.
  3. **Befehlszentrale (`CommandCenter.tsx`)**: Neuer Befehl `a-scrivener` („Scrivener-Projekt importieren (.scriv)“) bei `Ctrl+K`.
  4. **Neues-Projekt-Dialog (`NewProjectModal.tsx`)**: Direkter Schnelllink im Dialogfuß für den sofortigen Wechsel zum Scrivener-Import.
  5. **Automatischer Projektwechsel**: Nach erfolgreichem Import wird das neue MiraNovel-Projekt sofort geladen und als aktives Projekt im Editor geöffnet.

---

## 11. Globales Tooltip-System (Phase 23)

> **Status:** ✅ Vollständig integriert, getestet & verifiziert (Phase 23)  
> **Spezifikation:** `docs/tooltip.md`  
> **Modul-Ziel:** Zentrales, einheitliches und barrierefreies Tooltip-System für alle Werkzeugleisten, Aktionen und Schaltflächen in MiraNovel.

---

### 1. Architektur & Design-Prinzipien

Das Tooltip-System wurde exakt nach den Vorgaben der Spezifikation in `docs/tooltip.md` entwickelt und löst die vorherigen uneinheitlichen nativen Browser-Tooltips durch eine moderne, performante Lösung ab:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      MIRA TOOLTIP ARCHITEKTUR                          │
├───────────────────────────────────┬────────────────────────────────────┤
│ 1. POSITIONING & FLIP ENGINE      │ 2. REACT PORTAL OVERLAY            │
│    • tooltipUtils.ts              │    • MiraTooltip.tsx               │
│      - calculateTooltipCoords()   │      - createPortal(document.body) │
│      - Collision Detection        │      - z-60 Layering               │
│      - Viewport Margin Clamping   │      - Debounce Timer (500 ms)     │
│      - Axis Flipping (Top/Bottom) │      - Escape / Scroll Dismissal   │
├───────────────────────────────────┼────────────────────────────────────┤
│ 3. UI INTEGRATION                 │ 4. INTERNATIONALISIERUNG           │
│    • Header.tsx (Save, Compile...)│    • de.json ("tooltip": {...})    │
│    • EditorToolbar.tsx (Styles)   │    • en.json ("tooltip": {...})    │
│    • BinderNodeActions.tsx (Tree) │    • tr.json ("tooltip": {...})    │
└───────────────────────────────────┴────────────────────────────────────┘
```

1. **Zentrale Komponente (`MiraTooltip.tsx`)**:
   - `createPortal(..., document.body)` garantiert, dass Tooltips niemals durch übergeordnete Container mit `overflow: hidden` abgeschnitten werden.
   - `z-60` gewährleistet saubere Layer-Hierarchie über Dialogen und Modals (`z-50`).
   - 500 ms Hover-Verzögerung verhindert flackernde Popups bei schnellen Mausbewegungen.
   - Vollständige Unterdrückung von Touch-Events (`pointerType === "touch"`), um die Bedienung auf Tablets und Touchscreens nicht zu blockieren.
   - Vollständige Barrierefreiheit: `role="tooltip"`, dynamische Verknüpfung via `aria-describedby` und Schließen bei Betätigung der Escape-Taste.

2. **Kollisionserkennung & Randbegrenzung (`tooltipUtils.ts`)**:
   - Berechnet präzise Koordinaten relativ zum Auslöser.
   - Dreht die Platzierungsachse automatisch um (`top` ↔ `bottom`, `left` ↔ `right`), wenn am Viewport-Rand zu wenig Platz vorhanden ist.
   - Begrenzt die Position auf einen Sicherheitsabstand von 8 px zu allen Bildschirmrändern, wodurch horizontale oder vertikale Scrollbalken ausgeschlossen sind.

3. **Integrierte Bereiche**:
   - **Header**: Projekt speichern (`Strg+S`), Kompilieren (`Strg+Umschalt+E`), Volltextsuche (`Strg+Umschalt+F`), Statistiken & Schreibziele, Snapshots & Versionen (`Strg+5`), Tantiemenrechner, Cover-Designer, Befehlszentrale (`Strg+K`), Theme-Umschalter und Einstellungen (`Strg+,`).
   - **EditorToolbar**: Fett (`Strg+B`), Kursiv (`Strg+I`), Unterstrichen (`Strg+U`), Durchgestrichen, Überschrift 1 (`Strg+Alt+1`), Überschrift 2 (`Strg+Alt+2`), Blockzitat, Aufzählungsliste, Textausrichtungen (Linksbündig, Zentriert, Rechtsbündig, Blocksatz), Schriftarten-Wähler, Schreibmaschinen-Modus und Fokusmodus (`F11`).
   - **Binder & Struktur**: Dokument hinzufügen, Ordner anlegen, Umbenennen (`F2`), In den Papierkorb verschieben, Wiederherstellen und Endgültig löschen (`BinderNodeActions.tsx`).

4. **Qualitätssicherung**:
   - Unit-Tests: `src/components/ui/tooltipUtils.test.ts` verifiziert die Berechnungslogik, Kollisionen und Ränder (6/6 Tests erfolgreich).
   - Strikte 250-Zeilen-Regel: Sämtliche neuen und modifizierten Dateien (`tooltipUtils.ts`, `MiraTooltip.tsx`, `BinderNodeActions.tsx`, `Header.tsx`, `EditorToolbar.tsx`, `BinderSidebar.tsx`) unterschreiten ausnahmslos das Limit von 250 Zeilen.

### 12. Startup-Prüfung, Start-Dialog & Bereinigung leerer Projekte

Gemäß Spezifikation startet MiraNovel nicht mehr mit fest verdrahteten Demo-Projekten (wie „Der Schatten von Hamburg“). Stattdessen prüft die App beim Start bestehende Projekte, öffnet einen Start-Dialog und erzeugt neue Projekte ohne Beispieldateien.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   MIRANOVEL STARTUP-ARCHITEKTUR                        │
├───────────────────────────────────┬────────────────────────────────────┤
│ 1. STARTUP-PRÜFUNG                │ 2. START-DIALOG (StartupModal.tsx) │
│    • recentProjects.ts            │    • Zuletzt geöffnetes Projekt:   │
│      - getLastProject()           │      - Titel, Pfad, Zeitstempel    │
│      - getRecentProjects()        │      - 1-Klick „Projekt fortsetzen“│
│      - Fallback MemoryStore       │    • Aktionen:                     │
│    • App.tsx Mount-Hook:          │      - „Neues Projekt anlegen“     │
│      - Dialog öffnet automatisch  │      - „Projektordner öffnen...“   │
│      - Auto-Load entfernt         │      - „Scrivener importieren“     │
├───────────────────────────────────┼────────────────────────────────────┤
│ 3. SAUBERE PROJEKTE (0 MOCKS)     │ 4. FORMULAR- & EDITOR-HYGIENE      │
│    • createEmptyProjectData()     │    • noValidate auf Formularen     │
│    • Manuskript: 1 leeres Dokument│    • spellCheck={false} auf Inputs │
│    • Figuren: 0 Charaktere        │    • TipTap spellcheck="false"     │
│    • Weltenbau: 0 Orte/Einträge   │    • Keine roten Browser-Linien    │
│    • Recherche: 0 Notizen         │    • Sanfter Indigo-Fokusring      │
│    • Papierkorb: 0 gelöschte Docs │                                    │
└───────────────────────────────────┴────────────────────────────────────┘
```

1. **Bereinigung leerer Projekte (0 Beispieldateien)**:
   - `createEmptyProjectData` in `src/api/mockData.ts` und `src/api/projectApi.ts`:
     - Initialisiert nur die standardmäßigen Stammordner (*Manuskript*, *Figuren & Charaktere*, *Weltenbau & Schauplätze*, *Recherche & Notizen*, *Papierkorb*).
     - Ordner *Figuren*, *Weltenbau*, *Recherche* und *Papierkorb* sind vollständig leer (`children = []`).
     - Ordner *Manuskript* enthält ein leeres erstes Dokument (*Kapitel 1*) mit leerem Textkörper (`""`, 0 Wörter, 0 Zeichen).
     - Codex-Einträge, Snapshots und Notizen starten jungfräulich bei 0.
   - Auch im Rust-Backend (`src-tauri/src/core/models/binder.rs` und `project_io.rs`) wurden Beispieldokumente (*Hauptfigur*, *Hauptschauplatz*, *Szene 1*) entfernt.

2. **Startup-Prüfung (`src/utils/recentProjects.ts`)**:
   - Verwaltet `miranovel_last_project` und `miranovel_recent_projects` in `localStorage` mit automatischem In-Memory-Fallback für Test- und node-Umgebungen.
   - Funktionen: `getLastProject()`, `setLastProject(path, title)`, `getRecentProjects()`, `addRecentProject(path, title)`, `removeRecentProject(path)`.
   - Speichert die letzten 6 geöffneten Projekte mit Zeitstempeln und Namen.

3. **Start-Dialog (`src/components/modals/StartupModal.tsx`)**:
   - Öffnet sich beim Start der Anwendung automatisch (`isStartupOpen = true`).
   - **Wenn ein letztes Projekt existiert**:
     - Prominente Karte mit Projektname, Pfad und letztem Bearbeitungszeitpunkt.
     - Primäre Schaltfläche: **„Projekt fortsetzen“** lädt das Projekt mit 1 Klick.
     - Schnellauswahl: **„Neues Projekt anlegen“**, **„Projekt öffnen“**, **„Scrivener importieren“**.
     - Liste weiterer zuletzt geöffneter Projekte.
   - **Wenn noch kein Projekt existiert**:
     - Übersichtliche Einstiegskarten zur Erstellung oder zum Öffnen eines Projekts.

4. **Beseitigung störender „roter Linien“**:
   - `NewProjectModal.tsx`: `noValidate` auf den Formularen und Entfernung nativer `required`-Attribute verhindert hässliche rote Browser-Standardränder (`:invalid`) beim Tippen.
   - `spellCheck={false}` auf Titel-, Pfad- und Autorfeldern unterdrückt rote Unterstreichungen von Buchnamen.
   - `TipTapEditor.tsx`: `spellcheck="false"`, `autoCapitalize="off"`, `autoCorrect="off"` in den `editorProps.attributes` schaltet die störenden roten Zickzack-Wellenlinien des Browsers im Roman-Schreibbereich vollständig ab.

5. **Qualitätssicherung & Limits**:
   - Unit-Tests: `src/utils/recentProjects.test.ts` (4/4 Tests erfolgreich; 38/38 Gesamttests im Projekt erfolgreich).
   - Strikte 250-Zeilen-Regel: Alle betroffenen Dateien (`StartupModal.tsx`: 178 Zeilen, `App.tsx`: 223 Zeilen, `AppModals.tsx`: 234 Zeilen, `projectApi.ts`: 195 Zeilen, `mockData.ts`: 66 Zeilen, `recentProjects.ts`: 114 Zeilen) halten das Limit von 250 Zeilen strikt ein.
   - Portable Windows Executable: `MiraNovel-Portable.exe` neu kompiliert (~768 KB).

---

*Dokumentation gepflegt durch das MiraNovel-Entwicklungsteam.*  
*Alle Rechte vorbehalten — MiraSystems.*




