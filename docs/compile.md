# MiraNovel – KRITISCHER FIX: Compile-Engine und alle Exportformate reparieren

**Priorität:** P0 – Kritischer Funktionsfehler  
**Anwendung:** MiraNovel  
**Architektur:** Tauri 2 / Rust / React / TypeScript  
**Ziel:** Voll funktionsfähige DOCX-, EPUB-, RTF-, PDF-, Typst- und Markdown-Exporte

## 1. Bestätigter Fehler

Bei einem Testprojekt namens „Kara Biber“ wurden folgende Dateien exportiert:

- `Kara_Biber.docx`
- `Kara_Biber.epub`
- `Kara_Biber.md`
- `Kara_Biber.rtf`

Die drei zuerst genannten Dateien enthalten denselben 8.874 Byte großen Text und beginnen mit `# Kara Biber`.

DOCX und EPUB besitzen keine gültige ZIP-Containerstruktur. Die zuvor geprüfte RTF-Datei besitzt ebenfalls keine gültige RTF-Struktur.

Außerdem erscheinen HTML-Tags wie `<h1>`, `<p>`, `<strong>` und `<li>` als Quelltext.

Der PDF-Export erzeugt nach Benutzerangabe ebenfalls eine nicht lesbare Datei.

**Schlussfolgerung:** Die Export-Pipeline führt offenbar nicht für jedes gewählte Ausgabeformat eine echte Dateiformatkonvertierung aus. Das ist zu untersuchen, nicht ungeprüft als Ursache vorauszusetzen.

## 2. Sofortige Ursachenanalyse

Untersuche die vollständige Export-Pipeline:

Frontend:

- `CompileModal.tsx`
- `CompilePreviewPane.tsx`
- `CompilePresetSelector.tsx`
- `compilePresets.ts`
- `projectApi.ts`
- `types/compile.ts`

Rust-Backend:

- `compile_project`-Command beziehungsweise tatsächlich registrierter Command
- `preview_compile`
- CompileEngine und Format-Dispatcher
- DOCX-Generator
- RTF-Generator
- EPUB-Generator
- Markdown-Generator
- Typst-/PDF-Generator
- Dateischreibfunktionen

Suche insbesondere nach:

1. Fallbacks, die unbekannte Formate automatisch nach Markdown umleiten.
2. `match`-Anweisungen, die verschiedene Formate identisch behandeln.
3. Fehlerhafter Deserialisierung von `TargetFormat`.
4. Unterschieden zwischen Frontend-Formatnamen und Rust-Enum-Varianten.
5. Verwechslungen zwischen `preset`, `format` und `extension`.
6. Generischen Schreibfunktionen, die stets denselben Text schreiben.
7. Fehlender Übergabe des gewünschten PDF-/Typst-Ausgabetyps.

Protokolliere bei einem Testexport strukturiert:

- Ankommendes Format
- Gewähltes Preset
- Gewählte Dateiendung
- Verwendeter Exporter
- Anzahl der geladenen Dokumente
- Anzahl der Wörter
- Ergebnisgröße in Bytes
- Validierungsstatus

Keine Manuskripttexte in Logs speichern.

## 3. Format-Dispatcher verbindlich korrigieren

Der Rust-Compiler muss für jedes Ausgabeformat einen eindeutigen Exportpfad verwenden.

Soll-Zuordnung:

| Frontend-Format | Erforderlicher Exporter |
|---|---|
| `docx_normseite` | DOCX/OpenXML |
| `rtf` | Rich Text Format |
| `epub3` | EPUB 3 |
| `markdown` | Markdown beziehungsweise TXT |
| `typst_pdf` + `.pdf` | Typst → echtes PDF |
| `typst_pdf` + `.typ` | Typst-Quelldatei |

Die tatsächlichen Enum-Namen der Codebasis überprüfen und bestehende Verträge möglichst erhalten.

**Verboten:**

- Ein Markdown-Dokument lediglich als `.docx`, `.epub`, `.rtf` oder `.pdf` speichern.
- Bei einem fehlgeschlagenen Exporter stillschweigend Markdown erzeugen.
- Unbekannte Formate automatisch als Markdown interpretieren.
- Aus der Dateiendung allein auf die Gültigkeit einer Datei schließen.

Bei nicht unterstütztem Format einen expliziten Fehler zurückgeben.

## 4. Dokumentinhalte korrekt aufbereiten

Untersuche, in welcher Repräsentation der Editor die Texte speichert:

- TipTap-/ProseMirror-JSON
- HTML
- MiraMark
- Markdown
- Plaintext

Erstelle beziehungsweise vervollständige eine zentrale Konvertierung in ein semantisches Dokumentmodell.

Das Modell soll mindestens enthalten:

- Absätze
- Überschriften mit Hierarchie
- Fett und Kursiv
- Listen mit Listenebenen
- Zitate
- Zeilenumbrüche
- Codebereiche
- Kapitel- und Szenengrenzen
- Unicode-Zeichen

Wichtig:

Echte HTML-Formatierungs-Tags müssen in die entsprechenden Strukturen des Ausgabeformats überführt werden.

Wörtliche HTML-Beispiele innerhalb von Codeblöcken müssen dagegen als Text erhalten bleiben.

HTML-Entities dürfen nicht doppelt decodiert oder escaped werden.

Verwende einen geeigneten Parser statt regulärer Ausdrücke zum pauschalen Entfernen von HTML-Tags.

Bestehende Manuskriptdateien nicht umschreiben.

## 5. Zentrale Projektdaten vollständig laden

Überprüfe, ob die Compile-Engine nur aktive beziehungsweise bereits geladene Dokumente erhält.

Verwende die zentrale Projektdatenquelle als Single Source of Truth.

Anforderungen:

- Vollständige Binder-Reihenfolge
- Alle eingeschlossenen Szenen und Kapitel
- Aktuelle ungespeicherte Editoränderungen
- Metadaten und Überschriften
- Keine versehentlich ausgelassenen Dokumente
- Unterstützung des neuen `.miranovel`-Containers
- Unterstützung älterer Projektordner

Nicht geladene Dokumente dürfen nicht mit absichtlich leeren Dokumenten verwechselt werden.

## 6. Format-Exporter gezielt reparieren

### DOCX

Die Datei muss ein gültiger OOXML-ZIP-Container sein.

Mindestens prüfen:

- `[Content_Types].xml`
- `_rels/.rels`
- `word/document.xml`
- Korrekte XML-Struktur
- Textabsätze und Formatierungen
- Seitenlayout und Normseiten-Preset

Die Datei muss sich mit Microsoft Word beziehungsweise LibreOffice öffnen lassen.

### EPUB 3

Die Datei muss ein gültiges EPUB-Archiv sein.

Prüfen:

- `mimetype` mit `application/epub+zip`
- Unkomprimierter `mimetype`-Eintrag an erster Stelle
- `META-INF/container.xml`
- OPF-Paketdokument
- Navigation
- XHTML-Inhaltsdateien
- Dateireferenzen und Spine
- EPUB-3-Konformität

Mit einem unabhängigen EPUB-Validator testen.

### RTF

Erzeuge gültige RTF-Daten beginnend mit einem korrekten RTF-Header.

Unterstütze Unicode, Absätze, Überschriften, Fett, Kursiv und relevante Layoutoptionen.

HTML-Quelltext darf nicht anstelle einer echten RTF-Repräsentation ausgegeben werden.

### PDF

Prüfe, ob der Typst-Compiler tatsächlich ein PDF erzeugt.

- Typst-Quelltext korrekt generieren
- PDF-Kompilierung ausführen
- Exit-Status prüfen
- Fehlermeldungen auswerten
- Gültige PDF-Bytes schreiben
- PDF mit unabhängigem Parser öffnen
- Erwarteten Manuskripttext extrahieren und vergleichen

### Markdown/TXT

Markdown darf echte Markdown-Syntax enthalten.

HTML-Strukturen aus dem Editor müssen jedoch entsprechend der definierten Markdown-Exportregeln konvertiert werden.

TXT muss reiner, lesbarer Text sein.

## 7. Dateivalidierung verpflichtend machen

Vor dem endgültigen Speichern und vor jeder Erfolgsmeldung:

1. Export vollständig in temporäre Datei erzeugen.
2. Tatsächliche Dateigröße prüfen.
3. Formatkennung und Dateistruktur prüfen.
4. Datei mit unabhängigem Parser wieder öffnen.
5. Stichprobenartig den erwarteten Manuskripttext vergleichen.
6. Nur bei erfolgreicher Validierung am Zielort speichern beziehungsweise ersetzen.

Eine vorhandene funktionierende Exportdatei darf bei einem fehlgeschlagenen Versuch nicht zerstört werden.

Fehler müssen klar angezeigt werden, beispielsweise:

`EXPORT_INVALID_DOCX`

`EXPORT_INVALID_EPUB`

`EXPORT_INVALID_RTF`

`EXPORT_INVALID_PDF`

`EXPORT_SOURCE_EMPTY`

`EXPORT_FORMAT_UNSUPPORTED`

`EXPORT_TYPST_FAILED`

Eine Erfolgsmeldung darf nicht schon deshalb erfolgen, weil ein Schreibvorgang ohne Exception beendet wurde.

## 8. Automatische Regressionstests

Erstelle einen festen Testdatensatz mit:

- Drei Kapiteln
- Mehreren Szenen
- Unterschiedlichen Überschriften
- Absätzen
- Fett/Kursiv
- Listen
- Codeblöcken mit wörtlichen HTML-Tags
- Deutschen und türkischen Sonderzeichen
- Unicode-Interpunktion

Exportiere diesen Testdatensatz in sämtliche unterstützten Formate.

Prüfe:

- Korrekte Dateistruktur
- Tatsächliche Lesbarkeit
- Vorhandensein der erwarteten Texte
- Richtige Kapitelreihenfolge
- Formatierung
- Keine unbeabsichtigten HTML-Tags
- Keine unerwarteten leeren Kapitel
- Keine fehlerhaften Dateiendungen

Zusätzlich einen Regressionstest mit dem dokumentierten Fehlverhalten anlegen: Eine nicht gültige `.docx`-/`.epub`-Datei, die lediglich Markdown enthält, muss zuverlässig abgelehnt werden.

Tests dürfen sich nicht ausschließlich auf Dateiendung oder Existenz der Datei beschränken.

## 9. Architekturvorgaben

- Tauri 2 und Rust beibehalten.
- Keine neue parallele Compile-Engine entwickeln.
- Vorhandene Exporter zuerst analysieren und korrigieren.
- Bestehenden zentralen Projektstore verwenden.
- 250-Zeilen-Regel für Rust- und TypeScript-Module beachten.
- Keine Manuskriptdaten verändern.
- Keine zusätzlichen Cloud-Abhängigkeiten.
- Windows, Linux und macOS berücksichtigen.
- Die Frontend-Vorschau darf nicht von einer anderen inhaltlichen Quelle ausgehen als der tatsächliche Export.

## 10. Abschluss und Freigabe

Führe aus:

- `cargo fmt --check`
- `cargo clippy`
- `cargo test`
- TypeScript-Typprüfung
- Frontend-Tests
- Produktions-Build

Erstelle einen Bericht je Ausgabeformat mit:

- Identifizierter Ursache
- Korrigierter Funktion
- Betroffenen Quelldateien
- Erfolgreichem Schreibtest
- Erfolgreichem Wiederöffnungstest
- Tatsächlich geprüftem Textinhalt

**Aufgabe gilt erst als abgeschlossen, wenn DOCX, EPUB, RTF und PDF echte, gültige Dateien enthalten und Markdown sauber exportiert wird.**

Keine Erfolgsmeldung ausschließlich auf Basis bestandener Unit-Tests.

Keinen Fehler durch Umbenennen von Dateien oder durch Ausblenden von Fehlermeldungen kaschieren.