# MiraNovel – Projektplan (Tauri 2)

Oct 20, 2026 · @Kemal

## Vision & Positionierung

MiraNovel wird ein plattformübergreifendes Schreibstudio für lange Texte (Romane, Drehbücher, Sachbücher, Abschlussarbeiten) – mit umfassendem professionellem Funktionsumfang im Kern und drei klaren Vorteilen: modernes UI, offenes Projektformat und echte Zusammenarbeit/Sync.

**Zielgruppen (in dieser Reihenfolge):**

1. Romanautor:innen und Self-Publisher, die bestehende Schreibprogramme zu sperrig oder zu altbacken finden
2. Drehbuch- und Serienautor:innen (Fountain-Workflow)
3. Sachbuch- und Wissenschaftsautor:innen (Zitate, Fußnoten, Zotero)
4. Studierende mit langen Arbeiten

**Positionierung:** Etablierte Autorenprogramme sind mächtig, aber Versionen fühlen sich auf Windows und Mac oft unterschiedlich an, Cloud-Sync läuft über Behelfslösungen, und es gibt keine moderne Kollaboration. MiraNovel setzt genau da an: eine Codebasis für Windows, macOS, Linux (später iPad/Android), lokale Dateien als Wahrheit, optionaler Ende-zu-Ende-verschlüsselter Sync.

**Ehrliche Einordnung zum Firmenportfolio:** [engel&engel](https://www.engel-engel.de) ist laut eigener Website IT-Dienstleister ausschließlich für Arztpraxen und MVZ. MiraNovel liegt komplett außerhalb dieses Kerngeschäfts – kein Kundenzugang, keine Vertriebssynergie. Das sollte vor dem Start bewusst entschieden werden (eigene Marke, Spin-off oder Hobby-/Nebenprojekt).

## Feature-Parität & Funktionsumfang

Diese Funktionen braucht MiraNovel, damit Autor:innen etablierter Schreibsoftware überhaupt wechseln. P1 = MVP, P2 = Version 1.0, P3 = später.

| Bereich | Standard-Funktion | MiraNovel-Umsetzung | Prio |
| --- | --- | --- | --- |
| Struktur | Binder (Baum aus Ordnern, Texten, Recherche, Papierkorb) | Virtualisierter Baum mit Drag & Drop, Mehrfachauswahl, Icons, Farben | P1 |
| Struktur | Dokument kann Unterdokumente haben (Ordner = Text) | Jeder Knoten hat Text + Kinder | P1 |
| Editor | Rich-Text-Editor mit Formatvorlagen | ProseMirror/TipTap mit Stilen (Absatz/Zeichen) | P1 |
| Editor | Verbundansicht: mehrere Dokumente als ein Fließtext | Zusammengesetzte Ansicht, Trenner zwischen Abschnitten, live editierbar | P1 |
| Editor | Split-Editor (horizontal/vertikal) | Zwei bis vier Panes, unabhängig navigierbar | P1 |
| Editor | Composition Mode (Vollbild ablenkungsfrei) | Focus-Modus mit Typewriter-Scrolling, Hintergrundbild, Absatz-Fokus | P1 |
| Editor | Typewriter-Scrolling, Seitenansicht | Beides als Ansichtsoption | P2 |
| Planung | Corkboard (Karteikarten mit Synopsis) | Kartenansicht, frei oder als Raster, Farbe per Label | P1 |
| Planung | Outliner (Tabellenansicht mit Spalten) | Tabelle mit konfigurierbaren Spalten (Status, Label, Wortzahl, Ziel, Metadaten) | P1 |
| Planung | Freeform-Corkboard (Mac) | Freies Canvas für Karten, plattformübergreifend | P2 |
| Metadaten | Synopsis, Notizen, Label, Status, Keywords | Inspector-Seitenleiste mit allen Feldern | P1 |
| Metadaten | Eigene Metadaten (Text, Checkbox, Liste, Datum) | Benutzerdefinierte Felder pro Projekt | P2 |
| Metadaten | Kommentare und Fußnoten (inline/seitlich) | Kommentar-Spalte, Fuß- und Endnoten | P1 |
| Recherche | PDFs, Bilder, Webseiten, Audio/Video im Projekt | Viewer für PDF, Bild, Medien, Web-Snapshot (HTML/MHTML) | P2 |
| Ziele | Projekt- und Session-Ziele, Deadline | Ziele pro Dokument/Projekt/Tag, Fortschrittsbalken | P1 |
| Ziele | Writing History (Wortstatistik pro Tag) | Tageshistorie mit Diagramm | P2 |
| Versionen | Snapshots pro Dokument mit Vergleich | Snapshots + Diff-Ansicht (Wort-Ebene) | P1 |
| Suche | Projektweite Suche, gespeicherte Suchen (Collections) | Volltextindex (Tantivy), Regex, Smart Collections | P1 |
| Suche | Projekt ersetzen | Suchen/Ersetzen mit Vorschau und Snapshot vorher | P2 |
| Werkzeuge | Name Generator, Linguistic Focus, Textstatistik | Namensgenerator, Wortarten-Hervorhebung, Wortwiederholungen | P3 |
| Werkzeuge | Vorlagen (Roman, Drehbuch, Essay …) | Projektvorlagen + Dokumentvorlagen | P1 |
| Werkzeuge | Bookmarks, Verknüpfungen zwischen Dokumenten | Wiki-Links \[\[…\]\] + Backlinks | P1 |
| Drehbuch | Script-Modus (Tab/Enter-Logik) | Fountain-basierter Screenplay-Modus | P2 |
| Ausgabe | Compile mit Formaten, Sektionstypen, Layouts | Eigene Compile-Engine (siehe unten) | P1 |
| Ausgabe | Export DOCX, PDF, EPUB, Kindle, RTF, Final Draft, Markdown, LaTeX | Gleiche Formate, Pandoc + Typst als Backends | P1/P2 |
| Import | DOCX, RTF, Markdown, Final Draft, Scrivener-Projekte | Import inkl. .scriv-Projekt (Migration!) | P1 |
| Sicherheit | Auto-Save, automatische Backups als ZIP | Auto-Save alle 2 s, rotierende Backups | P1 |
| Sonstiges | Diktat, Rechtschreibung, Thesaurus | System-Rechtschreibung + Hunspell/LanguageTool | P1 |

Der wichtigste Einzelpunkt ist der **.scriv-Import**: Ohne verlustarmen Umzug wechselt keiner mit einem 120.000-Wörter-Manuskript.

## Mehrwert: Was MiraNovel besser kann

Diese Funktionen sind der Grund, MiraNovel statt herkömmlicher Autorensoftware zu wählen. Pro Version maximal zwei davon bewerben, sonst verwässert die Botschaft.

| Funktion | Nutzen | Prio |
| --- | --- | --- |
| Story Bible / Codex (Figuren, Orte, Gegenstände, Lore als strukturierte Einträge) | Figuren-Namen im Text werden automatisch erkannt und verlinkt, Hover zeigt Steckbrief | P1 |
| Timeline-Ansicht | Szenen auf Story-Zeit legen, Handlungsstränge als Spuren, Konflikte (Figur an zwei Orten) markieren | P2 |
| Plot-Struktur-Vorlagen | Heldenreise, Save the Cat, 3-Akt, Snowflake als Raster über dem Corkboard | P2 |
| Echter Sync mit E2E-Verschlüsselung | Desktop ↔ Desktop ↔ Mobile ohne Dropbox-Konflikte, CRDT-basiert | P2 |
| Kollaboration | Lektor:in oder Co-Autor:in kommentiert/schreibt live mit, Änderungen nachverfolgen | P3 |
| Git-freundliches Projektformat | Markdown + JSON im Ordner, diff- und versionierbar | P1 |
| Optionaler KI-Assistent (BYO-Key oder lokal via Ollama) | Zusammenfassungen für Synopsen, Konsistenzprüfung, Stil-Feedback – nie automatisches Schreiben ohne Aufforderung | P2 |
| Moderne Typografie-Ausgabe | Typst-basierter Satz für Print-PDF in Buchqualität (KDP, Tolino, BoD-Vorgaben als Presets) | P2 |
| Plugin-System | Erweiterungen in JS/WASM (Exporter, Werkzeuge, Ansichten) | P3 |
| Schreib-Sprints & Gamification | Timer, Streaks, Wortkrieg mit Freund:innen | P2 |
| Barrierefreiheit | Screenreader-tauglich, hoher Kontrast, Tastatur komplett bedienbar | P1 |

Zum KI-Assistenten: Viele Autor:innen lehnen KI ab. Der Assistent muss standardmäßig **aus** sein, und das muss im Marketing klar stehen.

## Datenmodell & Projektformat

Entscheidung: Ein Projekt ist ein Ordner `MeinRoman.miranovel/` mit offenen Dateien als Wahrheit plus einer SQLite-Datei nur als Cache/Index. So bleibt das Projekt lesbar, wenn MiraNovel mal stirbt – ein starkes Verkaufsargument.

```
MeinRoman.miranovel/
├── project.json          # Metadaten, Einstellungen, Label/Status-Definitionen, Version des Formats
├── binder.json           # Baumstruktur: Reihenfolge, Eltern, Typ, Titel – nur IDs + Struktur
├── docs/
│   ├── 01HF…ULID.md      # Text als erweitertes Markdown (MiraMark) mit YAML-Frontmatter
│   └── 01HF…ULID.meta.json  # Synopsis, Notizen, Keywords, Custom-Metadaten, Ziele
├── codex/                # Story-Bible-Einträge (je eine .md mit Frontmatter)
├── research/             # Originaldateien (PDF, Bilder, Audio) unverändert
├── snapshots/<docId>/<timestamp>.md
├── compile/              # Compile-Formate als JSON
├── history/words.jsonl   # Writing History, eine Zeile pro Tag
└── .cache/index.sqlite   # Volltextindex, Backlinks, Wortzahlen – jederzeit neu baubar
```

**Warum Markdown statt RTF?** Diffbar, Git-tauglich, robust. Was Markdown nicht kann (Kommentare mit Anker, Fußnoten, Zeichenstile, Inline-Annotationen, Bilder mit Größe), wird über eine definierte Erweiterung abgebildet, z. B. `{>>Kommentar<<}` (CriticMarkup) und `[text]{.stil-name}` (Pandoc-Attribute). Der Editor arbeitet intern mit einem ProseMirror-Dokument; Serialisierung nach MiraMark passiert verlustfrei und ist mit Roundtrip-Tests abgesichert.

**Kern-Entitäten:**

| Entität | Wichtige Felder |
| --- | --- |
| Node (Binder-Eintrag) | id (ULID), parentId, order, type (text/folder/research/codex/trash), title, icon, labelId, statusId, includeInCompile |
| DocumentContent | nodeId, body (MiraMark), wordCount, charCount, updatedAt |
| Metadata | synopsis, notes, keywords\[\], custom{}, targets{words, deadline} |
| Snapshot | nodeId, createdAt, title, body |
| CodexEntry | id, kind (Figur/Ort/Objekt/…), name, aliases\[\], fields{}, body |
| CompileFormat | id, name, sectionTypes\[\], layouts\[\], outputSettings{} |

**IDs als ULIDs** und Dateinamen nur aus IDs: Umbenennen im Binder fasst keine Datei an, Sync-Konflikte bleiben klein.

**Formatversion** steht in `project.json`; Migrationen laufen in Rust beim Öffnen, vorher automatisches Backup.

## Editor-Konzept

Der Editor ist das Produkt – hier gehört der größte Teil der Entwicklungszeit hin. Basis: **TipTap 2 (ProseMirror)**, weil es Schemas, Kollaboration (Yjs) und eigene Node-Typen sauber unterstützt.

**Kernanforderungen:**

- Performance: 150.000 Wörter in der Verbundansicht ohne Ruckeln. Lösung: jeder Abschnitt ist eine eigene ProseMirror-Instanz, außerhalb des Viewports werden Abschnitte virtualisiert (nur Platzhalter mit gemessener Höhe).
- Formatvorlagen statt Ad-hoc-Formatierung: Absatzstile (Fließtext, Zitat, Brief, Überschrift) und Zeichenstile (Gedanke, Fremdsprache). Compile mappt Stile auf Ausgabeformate.
- Kommentare seitlich in einer Spalte, an Textbereiche verankert; Fuß- und Endnoten inline oder seitlich.
- Wiki-Links `[[Kapitel 3]]` und Codex-Erkennung: Namen und Aliase aus dem Codex werden per Decoration markiert (nicht im Text gespeichert).
- Typewriter-Scrolling, Focus-Modus (aktueller Absatz/Satz hell), ablenkungsfreier Vollbildmodus mit eigenem Theme.
- Rechtschreibung: WebView-eigene Prüfung reicht nicht überall (Linux/WebKitGTK schwach). Daher eigene Prüfung in Rust mit `spellbook`/Hunspell-Wörterbüchern, optional LanguageTool (lokal oder Server).
- Screenplay-Modus als eigener Schema-Modus: Enter/Tab wechseln zwischen Szenenkopf, Aktion, Figur, Dialog, Regieanweisung, Übergang; Speicherung als Fountain.
- Tastatur: alles über Command Palette (Strg/Cmd+K) erreichbar, frei belegbare Shortcuts.

**Ansichten** (alle auf denselben Daten): Editor, Verbundansicht (Composite), Corkboard, Freeform-Board, Outliner, Timeline, Codex. Split-View erlaubt zwei Ansichten nebeneinander (z. B. Outliner links, Editor rechts) mit „Folgen“-Verknüpfung.

## Compile/Export-Engine

Compile / Buchexport ist in etablierter Autorensoftware oft das mächtigste, aber auch am meisten gefürchtete Feature. MiraNovel übernimmt das bewährte Konzept (Sektionstypen → Sektionslayouts), macht es aber mit Live-Vorschau verständlich.

**Pipeline (alles in Rust):**

1. Auswahl: welche Binder-Knoten, Filter nach Label/Status/Keyword, „In Compile aufnehmen“-Flag
2. Zuordnung: jeder Knoten bekommt einen Sektionstyp (Kapitel, Szene, Vorwort …) per Regel (z. B. Ebene im Baum, Ordner vs. Text)
3. Transformation: Sektionslayout bestimmt Titel, Präfix („Kapitel {nummer:wort}“), Trenner (`* * *`), Stilmapping, Ersetzungen (Platzhalter, Regex)
4. Zwischenformat: ein einheitlicher Dokumentbaum (AST), kompatibel zu Pandoc-JSON
5. Backends: siehe Tabelle
6. Nachbearbeitung: Metadaten (ISBN, Autor, Cover), Validierung (EPUBCheck), Ausgabe

| Format | Backend | Hinweis |
| --- | --- | --- |
| DOCX | `docx-rs` direkt | Wichtigstes Format für Verlage/Lektorat, Normseite als Preset |
| PDF (Print) | Typst als Rust-Bibliothek eingebettet | Buchsatz mit Anschnitt, Spiegelränder, KDP/BoD-Presets – kein LaTeX nötig |
| EPUB 3 | eigener Generator | Kindle akzeptiert EPUB; MOBI/KF8 entfällt |
| Markdown, HTML | eigener Generator | trivial aus dem AST |
| ODT, RTF, LaTeX | Pandoc (optional, vom Nutzer installiert oder als Sidecar) | Sidecar vergrößert das Installationspaket um ca. 30–40 MB |
| Fountain, Final Draft (.fdx) | eigener Generator | für Screenplay-Modus |

**Live-Vorschau:** Rechts neben den Compile-Einstellungen wird ein Ausschnitt (erste 3 Kapitel) sofort neu gerendert. Das fehlt in den meisten Programmen und erspart den typischen Compile-Trial-and-Error.

## Sync, Backup & Mobile

Grundsatz: **Local-first.** Die App funktioniert ohne Konto und ohne Internet vollständig; Sync ist ein optionales Abo.

**Backup (ab MVP):**

- Auto-Save nach 2 s Inaktivität, atomares Schreiben (temp-Datei + rename), damit ein Absturz nie eine Datei halb zerstört
- Rotierende ZIP-Backups beim Schließen und alle 30 min, konfigurierbar (Anzahl, Ziel-Ordner, z. B. NAS)
- Snapshots automatisch vor jedem „Projekt ersetzen“ und vor Migrationen

**Sync (Version 1.x):**

- Variante A (Start): Ordner-Sync über Dropbox/iCloud/OneDrive/Nextcloud. Durch ID-basierte Dateien und eine Datei pro Dokument sind Konflikte selten; bei Konflikt zeigt MiraNovel einen Diff zum Zusammenführen statt still zu überschreiben.
- Variante B (Abo): eigener Sync-Dienst mit **Yjs-CRDTs** pro Dokument, Ende-zu-Ende-verschlüsselt (libsodium, Schlüssel aus Passphrase). Server sieht nur verschlüsselte Blobs; das vereinfacht DSGVO erheblich. Backend z. B. Rust (Axum) + S3-kompatibler Speicher bei einem deutschen Hoster.
- Kollaboration (später) baut auf Variante B auf: gleiche CRDTs, zusätzlich Freigaben und Rollen (Lektor:in darf nur kommentieren).

**Mobile:** Tauri 2 kann iOS und Android bauen, aber die Mobile-Toolchain ist noch rauer als Desktop (Plugins, Dateizugriff, Tastatur-Handling auf dem iPad). Plan: erst nach Desktop 1.0, zunächst nur iPad/Android-Tablet mit Editor, Binder, Corkboard und Sync – kein Compile auf Mobile.

## Risiken & ehrliche Einschätzung

Klartext: Den kompletten Funktionsumfang etablierter 15-Jahre-alter Autorensoftware ab Tag 1 zu spiegeln, ist kein realistisches MVP. Realistisch sind 12–18 Monate bis zu einer 1.0, die ernsthafte Autor:innen benutzen – mit 2–3 Vollzeit-Entwickler:innen.

| Risiko | Warum es weh tut | Gegenmaßnahme |
| --- | --- | --- |
| Datenverlust | Ein verlorenes Kapitel = Ein-Stern-Bewertung und Shitstorm in Autoren-Foren | Atomares Speichern, Backups ab Tag 1, Fuzz-Tests auf Speichern/Laden, Crash-Tests |
| WebView-Unterschiede | Tauri nutzt WebView2 (Windows), WKWebView (macOS), WebKitGTK (Linux) – Rendering, IME und Rechtschreibung verhalten sich unterschiedlich | Früh auf allen drei Plattformen testen, CI mit Playwright-Tests pro OS, Linux zuletzt priorisieren |
| Editor-Performance bei großen Projekten | Verbundansicht mit 150k Wörtern bricht naive Editoren | Virtualisierung von Beginn an einplanen, Benchmark-Projekt (z. B. gemeinfreier Roman) in CI |
| Markdown-Roundtrip verliert Formatierung | Nutzer merken es erst beim Compile | Strenges Schema, Roundtrip-Property-Tests |
| .scriv-Import unvollständig | Ohne Migration kein Wechsel | Importer früh bauen, mit echten Projekten aus der Beta testen |
| Feature-Creep | Projekt wird nie fertig | Strikte Prioritäten P1/P2/P3, MVP nach 6 Monaten veröffentlichen |
| Markt | Etablierte Autorensoftware (Einmalkauf ca. 60 €), Atticus, Plottr, Novelcrafter, Ulysses sind am Markt etabliert | Klare Nische: offen, plattformgleich, Codex + Sync; Einmalkauf-Option anbieten |
| Portfolio-Fit | engel&engel bedient Arztpraxen, kein Zugang zur Zielgruppe Autor:innen | Separate Marke, eigenes Marketing-Budget oder als Nebenprojekt deklarieren |

Außerdem: Name „MiraNovel“ vor dem Start beim DPMA/EUIPO auf Markenkonflikte prüfen und Domains sichern.

## Lizenz, Monetarisierung & Vertrieb

Empfehlung: Einmalkauf für die Desktop-App plus optionales Abo nur für Cloud-Leistungen. Autor:innen hassen Abos für Software, die lokal läuft – das ist in Foren wie r/writing ein Dauerthema.

| Modell | Inhalt | Preisidee (Annahme) |
| --- | --- | --- |
| Free / Testversion | 30 reale Schreibtage voll, danach nur lesen + exportieren | 0 € |
| MiraNovel Desktop | Einmalkauf, alle Desktop-Plattformen, Updates der Hauptversion | 59–69 € |
| MiraNovel Sync | E2E-Sync, Mobile-App, Web-Backup | 3–4 €/Monat oder 30–36 €/Jahr |
| MiraNovel Team | Kollaboration, Lektorats-Freigaben | 8–10 €/Nutzer/Monat |
| Edu-Rabatt | Studierende/Schulen | −40 % |

**Vertrieb:** eigener Shop über Paddle oder Lemon Squeezy (Merchant of Record, kümmert sich um EU-Umsatzsteuer), zusätzlich Mac App Store und Microsoft Store für Sichtbarkeit. Lizenzprüfung offline-tolerant (signierte Lizenzdatei, Ed25519), keine Online-Pflicht.

**Code-Lizenz:** Closed Source mit offenem Projektformat (Spezifikation veröffentlichen). Alternative: Open-Core (Editor/Format offen, Sync/Compile-Presets kommerziell) – bringt Community, erschwert aber Monetarisierung.

**Pflichtkram:** Code-Signing für Windows (EV- oder OV-Zertifikat, ca. 200–400 €/Jahr) und macOS (Apple Developer, 99 $/Jahr, Notarisierung), Tauri-Updater mit signierten Releases, Datenschutzerklärung und AVV für Sync.

## Nächste Schritte

Die ersten vier Wochen klären, ob das Projekt überhaupt gestartet wird – erst danach Code.

- [ ] Entscheidung: Firmenprojekt, eigene Marke/Spin-off oder Nebenprojekt (Portfolio-Fit)
- [ ] Markenrecherche „MiraNovel“ (DPMA/EUIPO) und Domains sichern (.com, .de, .app)
- [ ] 10–15 Interviews mit Autor:innen: Was nervt an aktuellen Programmen, was fehlt, würden sie wechseln?
- [ ] Wettbewerbsanalyse vertiefen: Novelcrafter, Atticus, Plottr, Ulysses, Manuskript (Open Source)
- [ ] Technischer Spike (2 Wochen): Tauri 2 + TipTap, 150k Wörter Verbundansicht auf Windows, macOS, Linux messen
- [ ] Spike: .scriv-Projekt einlesen (XML-Binder + RTF) und als MiraMark speichern
- [ ] Projektformat-Spezifikation v0.1 schreiben
- [ ] Clickable Prototype (Figma oder HTML) von Binder, Editor, Corkboard, Inspector
- [ ] Go/No-Go-Entscheidung mit Budget für Phase 1

