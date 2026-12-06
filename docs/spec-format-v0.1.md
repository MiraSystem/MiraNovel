# MiraNovel – Projektformat-Spezifikation v0.1

**Status:** Entwurf / v0.1  
**Datum:** 20. Oktober 2026  
**Autor:** @Kemal  
**Dateiendung:** `.miranovel` (Verzeichnis-Paket)

---

## 1. Übersicht & Philosophie

Ein MiraNovel-Projekt ist ein standardmäßiges Verzeichnis auf dem Dateisystem, das die Namenskonvention `[Projektname].miranovel` trägt.

### Grundsätze
1. **Offenheit (Plain Text as Truth):** Alle Primärinhalte liegen als lesbares Markdown und JSON vor. Stirbt die Software, bleiben alle Texte für den Nutzer mit jedem Texteditor lesbar.
2. **Git- & Sync-Freundlichkeit:** IDs statt menschenlesbarer Dateinamen. Umbenennungen im Binder ändern keine Dateinamen, was Merge-Konflikte bei Cloud-Diensten (Dropbox, Nextcloud, iCloud) drastisch reduziert.
3. **Flüchtiger Cache:** Alle Indizes (Wortzahlen, Volltext-Index, Backlinks) liegen in einer separaten SQLite-Datei im Cache. Das Löschen des Cache-Ordners führt zu keinem Datenverlust.
4. **Crash-Resistenz:** Alle Schreibvorgänge laufen atomar (`Temp-Datei -> fsync -> atomarer Rename`).

---

## 2. Verzeichnisstruktur

```
MeinRoman.miranovel/
├── project.json              # Metadaten, Einstellungen, Formatversion, globale Label/Status
├── binder.json               # Strukturbaum: IDs, Hierarchie, Reihenfolge, Typen
├── docs/                     # Text-Inhalte und zugehörige Metadaten
│   ├── 01JF...ULID.md        # Textdokument in MiraMark (mit YAML-Frontmatter)
│   └── 01JF...ULID.meta.json # Synopsis, Notizen, Ziele, Schlagworte
├── codex/                    # Story Bible: Figuren, Orte, Gegenstände, Lore
│   └── 01JF...ULID.md        # Eintrag mit YAML-Frontmatter
├── research/                 # Recherche-Dateien (Bilder, PDFs, Audio, unverändert)
├── snapshots/                # Manuelle & automatische Dokumentversionen
│   └── <nodeId>/
│       └── 20261020T143000Z.md
├── compile/                  # Benutzerdefinierte Compile- & Layout-Profile
│   └── default.json
├── history/                  # Schreibstatistik & Historie
│   └── words.jsonl           # Eine Zeile pro Tag / Schreibsession
└── .cache/                   # Flüchtige Indizes (in .gitignore)
    └── index.sqlite          # SQLite-FTS5-Volltextindex, Backlinks, Wortstatistiken
```

---

## 3. Dateispezifikationen & JSON-Schemas

### 3.1 `project.json`
Zentrale Konfigurationsdatei des Projekts.

```json
{
  "$schema": "https://miranovel.app/schemas/v0.1/project.json",
  "formatVersion": 1,
  "id": "01JFA8B3C4D5E6F7G8H9J0K1L2",
  "title": "Mein Neuer Roman",
  "subtitle": "Ein spannender Thriller",
  "author": "Kemal",
  "createdAt": "2026-10-20T13:00:00Z",
  "updatedAt": "2026-10-20T13:30:00Z",
  "settings": {
    "defaultLanguage": "de-DE",
    "typography": {
      "smartQuotes": "germanDouble", // germanDouble („ “), germanSingle (‚ ‘), frenchGuillemets (« »), englishDouble (“ ”)
      "smartDashes": true
    },
    "autoSaveIntervalSeconds": 2,
    "backup": {
      "enabled": true,
      "intervalMinutes": 30,
      "maxBackups": 10
    }
  },
  "labels": [
    { "id": "lbl_idee", "name": "Idee", "color": "#94a3b8" },
    { "id": "lbl_kapitel", "name": "Hauptkapitel", "color": "#3b82f6" },
    { "id": "lbl_nebenplot", "name": "Nebenplot", "color": "#a855f7" }
  ],
  "statuses": [
    { "id": "st_todo", "name": "Zu tun", "color": "#ef4444" },
    { "id": "st_entwurf", "name": "Erster Entwurf", "color": "#f59e0b" },
    { "id": "st_ueberarbeitung", "name": "Überarbeitung", "color": "#3b82f6" },
    { "id": "st_fertig", "name": "Fertig", "color": "#10b981" }
  ]
}
```

---

### 3.2 `binder.json`
Definiert den virtuellen Dokumentenbaum. Die Liste ist flach organisiert; die Baumstruktur ergibt sich aus `parentId` und `order`.

```json
{
  "$schema": "https://miranovel.app/schemas/v0.1/binder.json",
  "nodes": [
    {
      "id": "01JFA900000000000000000001",
      "parentId": null,
      "order": 1000,
      "type": "folder",
      "title": "Manuskript",
      "icon": "book",
      "labelId": null,
      "statusId": null,
      "includeInCompile": true
    },
    {
      "id": "01JFA900000000000000000002",
      "parentId": "01JFA900000000000000000001",
      "order": 1000,
      "type": "text",
      "title": "Kapitel 1: Der Anfang",
      "icon": "file-text",
      "labelId": "lbl_kapitel",
      "statusId": "st_entwurf",
      "includeInCompile": true
    },
    {
      "id": "01JFA900000000000000000003",
      "parentId": null,
      "order": 2000,
      "type": "folder",
      "title": "Recherche & Notizen",
      "icon": "folder",
      "labelId": null,
      "statusId": null,
      "includeInCompile": false
    },
    {
      "id": "01JFA900000000000000000099",
      "parentId": null,
      "order": 999999,
      "type": "trash",
      "title": "Papierkorb",
      "icon": "trash-2",
      "labelId": null,
      "statusId": null,
      "includeInCompile": false
    }
  ]
}
```

**Knotentypen (`type`):**
- `folder`: Klassischer Ordner (kann Kinder haben).
- `text`: Dokument mit eigenem Fliesstext (kann ebenfalls Unterdokumente haben).
- `research`: Verweis auf eine externe Datei in `research/`.
- `codex`: Verknüpfung zu einem Story-Bible-Eintrag.
- `trash`: System-Papierkorb (genau einer pro Projekt).

---

### 3.3 Dokumentinhalte: `docs/<nodeId>.md` (MiraMark)
Erweitertes Markdown mit standardisiertem YAML-Header:

```markdown
---
id: 01JFA900000000000000000002
language: de-DE
updatedAt: 2026-10-20T14:15:22Z
wordCount: 420
charCount: 2650
---

Es war eine stürmische Herbstnacht, als die Sirenen in der Ferne ertönten. {>>Hier noch mehr Atmosphäre einbauen<<}

Kemal blickte durch das regennasse Fenster und dachte an [[Die geheime Mission]]. 

[Dies ist ein vertraulicher Gedanke]{.gedanke}.
```

**MiraMark Syntax-Erweiterungen:**
1. **Kommentare:** `{>>Kommentartext<<}` (CriticMarkup-Standard).
2. **Inline-Stile:** `[Text]{.stilname}` (Pandoc-Attribute, z. B. `.gedanke`, `.zitat`, `.fremdsprache`).
3. **Sprach-Tagging:** `[bonjour]{lang="fr"}` (für Wörterbücher & Screenreader).
4. **Wiki-Links:** `[[Titel oder NodeId]]` mit optionalem Label `[[NodeId|Angezeigter Text]]`.
5. **Fußnoten:** Standard Pandoc / MultiMarkdown `[^1]` und `[^1]: Erklärungstext`.

---

### 3.4 Dokument-Metadaten: `docs/<nodeId>.meta.json`
Trennt reine Metadaten vom eigentlichen Fliesstext:

```json
{
  "nodeId": "01JFA900000000000000000002",
  "synopsis": "Einführung des Protagonisten Kemal in einer regnerischen Nacht.",
  "notes": "Recherche zu Polizeisirenen in den 90ern überprüfen.",
  "keywords": ["Prolog", "Kemal", "Regen"],
  "targets": {
    "targetWords": 1500,
    "deadline": "2026-11-01"
  },
  "custom": {
    "pov": "Kemal",
    "stimmung": "Düster"
  }
}
```

---

### 3.5 Story Bible: `codex/<ulid>.md`

```markdown
---
id: 01JFA999990000000000000001
category: character # character | location | item | faction | lore
name: Kemal
aliases: ["K.", "Der Ermittler"]
image: research/kemal_portrait.jpg
tags: ["Hauptfigur", "Polizei"]
fields:
  Alter: "38"
  Beruf: "Kriminalhauptkommissar"
  Augenfarbe: "Braun"
---

Kemal leitet die Sonderkommission im Fall des verschwundenen Manuskripts.
Er ist bekannt für seine analytische Denkweise und seine Vorliebe für Espresso.
```

---

## 4. Schreib- & Sicherungsregeln (I/O)

1. **Atomares Schreiben:**
   ```rust
   // Pseudo-Code für atomares Speichern
   let temp_path = path.with_extension("tmp");
   fs::write(&temp_path, &content)?;
   temp_path.sync_all()?;
   fs::rename(&temp_path, &path)?;
   ```
2. **Rotierende Backups:**
   - Beim Schließen des Projekts und im Intervall (Standard: alle 30 Min) wird das gesamte Verzeichnis (ohne `.cache`) als ZIP nach `~/.miranovel/backups/<project-id>/<timestamp>.zip` komprimiert.
3. **Snapshots:**
   - Vor jedem „Projekt ersetzen“ (Find & Replace all) oder manuell via `Cmd/Ctrl + 5` wird eine Kopie nach `snapshots/<nodeId>/<timestamp>.md` gelegt.

---

## 5. Versionskompatibilität

- Die Datei `project.json` enthält das Attribut `formatVersion` (aktuell: `1`).
- Steigt die `formatVersion`, führt der Rust-Core beim Öffnen eine automatische Migration aus.
- Vor jeder Migration wird zwingend ein automatischer Snapshot des gesamten Projektordners als Sicherheits-ZIP erstellt.
