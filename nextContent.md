Kurz: Scrivener trennt Inhalt vom Aussehen. MiraNovel vermischt beides aktuell noch zu sehr.

Wenn der Export wirklich wie bei Scrivener funktionieren soll, müssen wir weg von "hartcodiertem Courier + einfacher Textsplit" hin zu Section-Layouts, Paragraph-Styles und einem echten Compile-Format-System.

## 1) Was Scrivener anders macht

| Bereich | Scrivener | MiraNovel aktuell |
| --- | --- | --- |
| **Trennung Inhalt/Darstellung** | Binder = Inhalt, \\"Compile\\"-Format = Darstellung (Schriftart, Zeilenabstand, Titel etc.) | Pipeline versucht beides gleichzeitig (Heuristiken über Titeltexte) |
| **Section Types** | Eigene \\"Section Types\\" (Part, Chapter, Scene, Front Matter). Pro Typ eigene Layouts definierbar. | Nur grob Chapter/Scene/FrontMatter/BackMatter, größtenteils über Titel-Heuristik erraten |
| **Format-Vorlagen** | \\"Manuskript\\", \\"Paperback\\", \\"eBook\\" etc. ändern Styles, Seitenumbrüche, Trennlinien komplett | CompilePreset existiert, wird aber von docx.rs/epub.rs kaum genutzt |
| **Paragraph-Styles** | Nutzt echte Word-Styles (Heading 1, Body Text, Scene Break) | docx.rs schreibt direkt Inline-Formatierung (<w:rPr>) ohne styles.xml |
| **Flexibles Layout** | \\"Show Title\\", \\"Prefix/Suffix\\", \\"Page Break Before\\", eigener Szenentrenner pro Format | Teilweise vorhanden, aber nicht UI-konfigurierbar |
| **Front/Back Matter** | Separat steuerbar (Widmung, Vorwort etc.) | Wird über Titelname erkannt, sehr fragil |

## 2) Wo wir im Code ansetzen müssen

### A) Datenmodell (src-tauri/src/core/compile/models.rs)

SectionLayout ist bereits defined, wird aber praktisch nie verwendet.

Wir müssen das erweitern:

`ust
pub struct CompileOptions {
    pub format: TargetFormat,
    pub preset: CompilePreset,
    pub metadata: CompileMetadata,
    pub filter_included_only: bool,
    pub excluded_node_ids: Vec<String>,
    pub scene_separator: String,
    pub section_layouts: HashMap<SectionType, SectionLayout>, // NEU
}
`

Ziel: Statt if title_lower.contains(\"prolog\") { ... } einfach section_layouts[&section_type] abfragen.

### B) Pipeline (src-tauri/src/core/compile/pipeline.rs)

Aktuell wird der Typ nur über Titel-Heuristiken bestimmt. Scrivener lässt den Nutzer pro Ordner/Szene den **Section Type** direkt im Binder setzen.

Dafür bräuchte man idealerweise ein Feld wie section_type: Option<SectionType> an BinderNode.

Kurzfristig können wir erst mal die SectionLayouts aus CompileOptions nutzen, statt hartcodierte Regeln.

### C) DOCX (src-tauri/src/core/compile/docx.rs)

Das größte Problem: **keine styles.xml**.

Scrivener-typisch wäre:

1. **word/styles.xml** erzeugen
   - Normal (Fließtext, 1,5-facher Zeilenabstand oder je Format)
   - ChapterTitle (zentriert, größer)
   - SceneBreak (zentriert, nur Trennlinie)
   - TitlePage etc.

2. **Im document.xml nur Styles referenzieren**
   `xml
   <w:p><w:pPr><w:pStyle w:val=\"ChapterTitle\"/></w:pPr>...</w:p>
   <w:p><w:pPr><w:pStyle w:val=\"SceneBreak\"/></w:pPr>...</w:p>
   `

3. **Preset-abhängig**
   - Normseite: Courier New, 1,5-zeilig, händisches Manuskript-Feeling
   - PaperbackKdp: Serifen-Schrift (z. B. Garamond/Cormorant), Erstzeileneinzug, keine \\"Normseite\\"-Ränder
   - EbookEpub-nah: eher für digitale Formate optimiert

Aktuell ist alles auf \\"Normseite\\"-Manuskript hartcodiert. Das ist genau der Grund, warum es noch nicht wie Scrivener wirkt.

### D) EPUB (src-tauri/src/core/compile/epub.rs)

Hier ist der Ansatz besser, aber CSS ist viel zu minimal.

Wir bräuchten:

- **CSS pro Preset**: Unterschiedliche line-height, 	ext-indent, margin, Schriftfamilie
- **Erstzeileneinzug**: Typisch für Romane (p { text-indent: 1.5em; } p:first-child, h2 + p { text-indent: 0; }) – ähnlich wie jetzt schon für ersten Absatz, aber sauberer
- **Bessere Kapiteltrennung**: Seitenumbruch in manchen Readern (page-break-before: always;)
- **Metadaten erweitern**: dc:publisher, dc:rights etc. aus CompileMetadata

### E) UI (src/components/compile/CompileModal.tsx)

Scrivener hat einen eigenen \\"Compile\\"-Dialog mit Tabs. Wir brauchen mindestens:

| Tab | Zweck |
| --- | --- |
| **Inhalt** | Welche Ordner/Kapitel einbinden (ähnlich Binder) |
| **Formatierung** | Section-Layouts pro Typ, Szenentrenner, Titel anzeigen/verbergen |
| **Seite/Layout** | Ränder, Schriftart, Zeilenabstand (nur relevant für DOCX/PDF) |
| **Metadaten** | Titel, Autor, ISBN etc. |
| **Vorschau** | Live-Vorschau wie jetzt schon vorhanden |

Aktuell wirkt CompileModal eher wie ein \\"Export speichern\\"-Dialog, nicht wie Scrivener's Compile-Panel.

## 3) Konkreter Fahrplan

Ich würde das in dieser Reihenfolge angehen, um schnell sichtbare Ergebnisse zu bekommen:

| Schritt | Aufgabe | Priorität |
| --- | --- | --- |
| **1.** | SectionLayout in Pipeline wirklich nutzen (statt nur Heuristiken) | Hoch |
| **2.** | styles.xml für DOCX erzeugen + Paragraph-Styles einführen | Hoch |
| **3.** | Presets (Normseite/PaperbackKdp) so umbauen, dass sie wirklich Styles/Ränder/Schriftart steuern | Hoch |
| **4.** | EPUB-CSS über Preset auswählbar machen + Erstzeileneinzug verfeinern | Hoch |
| **5.** | BinderNode um optionalen section_type erweitern (damit Nutzer selbst steuern kann) | Mittel-Hoch |
| **6.** | CompileModal um \\"Formatierung\\"-Tab erweitern | Mittel |
| **7.** | Fußnoten-Unterstützung ([^1]) für DOCX/EPUB nachrüsten | Mittel |

## 4) Mein Rat

**Fang klein an.** Am wirkungsvollsten für \\"Scrivener-Gefühl\\" wären exakt zwei Sachen:

1. **DOCX auf Paragraph-Styles umstellen** – plötzlich sieht das Dokument in Word/LibreOffice viel sauberer aus und lässt sich viel leichter nachbearbeiten
2. **Compile-Presets tatsächlich durchgreifen lassen** – \\"Taschenbuch\\" sollte anders aussehen als \\"Normseite\\", aktuell tun sie fast dasselbe

Wenn du willst, lese ich als Nächstes direkt CompileModal.tsx komplett durch und schlage dir dann die minimal nötigen Änderungen für Punkt 1+2 vor, um ohne großen Umbau schon sehr nah an Scrivener ranzukommen.
