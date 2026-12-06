# OpenCode-Anleitung: Figuren und Orte beim Überfahren im Editor anzeigen

## Analyse der Vorlage

Die gewünschte Funktion ist eine Vorschau direkt im Manuskript-Editor.
Die Maus steht auf einem Figurennamen. Ein kleines Fenster zeigt die Eigenschaften der Figur.
Bei einem Ortsnamen zeigt das Fenster die Eigenschaften des Ortes.
Der Benutzer muss dafür weder klicken noch den Editor verlassen.

Die Vorlage nutzt dafür sinnvollerweise vorhandene Entitäten und ProseMirror-Decorations.
Ihre Angaben zu React, TipTap, Dateipfaden und Codex-Modellen sind jedoch nur Angaben aus der Datei.
Der tatsächliche Quellcode wurde für diese Analyse nicht bereitgestellt.
OpenCode muss diese Angaben vor der Umsetzung im Repository prüfen.

Folgende Punkte der Vorlage müssen korrigiert werden:

- Das Mapping bestehender Decorations erkennt keine neu geschriebenen Namen.
  Geänderte Textbereiche müssen zusätzlich neu geprüft werden.
- Eine Prüfung pro Textknoten übersieht Namen, die durch Fett- oder Kursivformatierung getrennt sind.
- Doppelte Namen und Aliase dürfen sich nicht stillschweigend gegenseitig überschreiben.
- Die pauschale Erweiterung um ein angehängtes `s` erzeugt unerwünschte Treffer.
- Das Abschalten der Funktion muss auch bereits offene Karten und Markierungen entfernen.
- Der globale Scroll-Listener schließt auch beim Scrollen innerhalb der Karte.
- Die Vorlage beschreibt eine zentrale Entitätenliste, reicht später aber `codexEntries` weiter.
  Welche Liste tatsächlich vollständig und maßgeblich ist, muss im Projekt geprüft werden.
- Eine Einstellungsoption im Typ allein ist keine bedienbare, gespeicherte Einstellung.

## Arbeitsauftrag für OpenCode

Implementiere die folgende Funktion im bestehenden MiraNovel-Projekt.
Setze die Änderung vollständig um und prüfe sie mit den vorhandenen Projektwerkzeugen.
Nutze die Vorlage als Konzept. Übernimm ihren Beispielcode nicht ungeprüft.

### 1. Gewünschtes Verhalten

- Der Benutzer schreibt wie gewohnt im Manuskript-Editor.
- Er bewegt die Maus über den Namen einer bereits angelegten Figur.
- Nach 250 Millisekunden erscheint eine kompakte Vorschau.
- Die Vorschau zeigt den Namen und die vorhandenen Eigenschaften dieser Figur.
- Bei einem bereits angelegten Ort funktioniert es genauso.
- Gespeicherte alternative Namen dürfen ebenfalls erkannt werden.
- Unbekannte Namen öffnen keine Karte.
- Für die erste Umsetzung werden ausschließlich Figuren und Orte berücksichtigt.
- Die Vorschau öffnet sich ohne Klick und übernimmt nicht den Tastaturfokus.
- Textauswahl, Cursorposition und normale Editorbedienung bleiben erhalten.
- Die Funktion arbeitet lokal mit den vorhandenen Projektdaten.

### 2. Vor der Änderung den Bestand prüfen

Lies die geltenden AGENTS.md-Dateien im Repository.
Prüfe package.json, Lockdatei, Editor-Komponenten und die vorhandene Datenverwaltung.
Ermittle die echten Modelle für Figuren, Orte und alternative Namen.
Prüfe, wie die Eigenschaften gespeichert und im jeweiligen Profil angezeigt werden.
Prüfe die tatsächlichen Kategoriebezeichnungen.
Ermittle die gemeinsame, aktuelle Datenquelle für Binder und Codex.
Nutze diese Datenquelle auch für die Hover-Vorschau.

Die Vorlage nennt folgende mögliche Einstiegspunkte:

- `src/utils/entityCentralStore.ts`
- `src/components/TipTapEditor.tsx`
- `src/components/EditorPane.tsx`
- `src/components/SplitEditorContainer.tsx`
- `src/components/MainContentView.tsx`
- `src/components/CompositionModeOverlay.tsx`
- `src/types/settings.ts`
- `src/editor/extensions/`
- `src-tauri/src/core/models/codex.rs`

Prüfe diese Pfade. Passe die Umsetzung an den tatsächlichen Bestand an.
Verwende bestehende Datenzugriffe. Erzeuge keine zusätzliche Datenbank für die Vorschau.
Lade die Profildaten nicht erneut bei jeder Mausbewegung.
Installiere keine Paket-Upgrades nebenbei.
Nutze den vorhandenen Paketmanager und aktualisiere bei Bedarf seine Lockdatei.

### 3. Figuren und Orte erkennen

Baue aus den aktiven Projektdaten einen Namensindex.
Berücksichtige Hauptnamen und gespeicherte Aliase.
Ignoriere leere und doppelte Namen innerhalb derselben Entität.
Verwende stabile Entitäts-IDs für die Zuordnung zum Profil.

Erkenne vollständige Namen mit Wortgrenzen.
Ein Name darf nicht innerhalb eines anderen Wortes anschlagen.
Behandle Umlaute, Unicode-Buchstaben und kombinierende Zeichen korrekt.
Erkenne auch mehrteilige Namen wie „Anna Berg“ und „Alte Burg“.
Bevorzuge bei überlappenden Treffern den längsten vollständigen Namen.
Vergleiche ohne Beachtung der Großschreibung nach einer einheitlichen Unicode-Normalisierung.
Erhalte dabei eine korrekte Zuordnung zu den Originalpositionen im Dokument.
Wende keine ungesicherte türkische oder deutsche Sondernormalisierung global an.
Ergänze keine automatische Genitivregel. Solche Formen können zunächst als Alias hinterlegt werden.

Wenn ein Name mehreren Profilen zugeordnet ist, zeige keine zufällig ausgewählte Figur.
Zeige stattdessen eine kleine Liste mit Name und Kategorie der möglichen Treffer.
Nach Auswahl erscheint das passende Profil in derselben Karte.
Eine vorhandene explizite Entitätsverknüpfung im Text hat Vorrang vor der Namenserkennung.

### 4. Integration in den Editor

Nutze bei bestätigtem TipTap-/ProseMirror-Bestand eine eigene Erweiterung mit Inline-Decorations.
Speichere die Vorschau-Markierungen nicht im Manuskript.
Sie dürfen weder Export noch Druck verändern.
Die reine Vorschau darf keinen Undo-Schritt und keinen inhaltlichen Änderungsstatus erzeugen.
Füge keine Entitäts-Tags durch Umschreiben des HTML-Texts ein.

Scanne zusammenhängenden Text innerhalb eines Textblocks.
Ein Name muss auch erkannt werden, wenn ein Teil davon fett oder kursiv geschrieben ist.
Führe Treffer nicht über Absatzgrenzen oder nichttextuelle Inline-Objekte hinweg zusammen.
Erhalte die korrekten ProseMirror-Positionen.

Beim Öffnen eines Dokuments wird dessen Text geprüft.
Bei Textänderungen werden bestehende Positionen gemappt und betroffene Textblöcke neu geprüft.
Damit erscheinen neue Namen und ungültig gewordene Treffer verschwinden wieder.
Berücksichtige Einfügen, Löschen, Absatzteilung, Zusammenführen, Undo und Redo.
Falls eine Entprellung nötig ist, begrenze sie auf ungefähr 150 bis 250 Millisekunden.
Verwirf veraltete Ergebnisse nach weiteren Änderungen oder Dokumentwechseln.
Ein vollständiger Scan bei jeder Mausbewegung ist unzulässig.

Aktualisiere den Index bei Änderungen an Namen, Aliasen oder Entitätsbestand.
Profiländerungen müssen auch in einer bereits geöffneten Karte erscheinen.
Erzeuge den Editor bei solchen Datenänderungen nicht neu.
Halte Plugin-State-Updates frei von Seiteneffekten.
Räume geplante Arbeiten beim Zerstören des Editors auf.

### 5. Hover-Verhalten

Öffne die Karte nach 250 Millisekunden auf demselben Treffer.
Verlässt die Maus den Treffer vorher, brich den Öffnungstimer ab.
Beim Wechsel von einer geöffneten Karte zu einem anderen Treffer aktualisiere sie unmittelbar.
Beim Verlassen des Treffers gilt eine Schließfrist von 150 Millisekunden.
Der Benutzer darf innerhalb dieser Frist zur Karte wechseln.
Solange die Maus auf der Karte bleibt, bleibt sie geöffnet.
Lange Inhalte dürfen innerhalb der Karte gescrollt werden.

Schließe die Karte sofort bei:

- Texteingabe, Einfügen oder beginnender IME-Komposition im Editor.
- Escape.
- Scrollen des Manuskripts oder eines Containers, der den Anker verschiebt.
- Wechsel des Dokuments oder Projekts.
- Deaktivierung der Funktion.
- Löschen der angezeigten Entität.
- Verlust des Ankerelements oder Zerstören des Editors.

Scrollen innerhalb der Karte darf sie nicht schließen.
Berücksichtige Textauswahl und Ziehen mit gedrückter Maustaste.
Unterdrücke dabei unbeabsichtigte Vorschauen.
Räume Timer und Event-Listener auch unter React Strict Mode zuverlässig auf.
Jede Editorinstanz erhält ihren eigenen Hover-Zustand.

### 6. Karteninhalt und Gestaltung

Zeige oben Name und Kategorie: „Figur“ oder „Ort“.
Zeige darunter die wichtigsten tatsächlich vorhandenen Profileigenschaften.
Verwende dieselben Feldbezeichnungen und Übersetzungen wie im bestehenden Profil.
Zeige keine leeren Felder, technischen IDs oder unformatierten Objektwerte.

Mögliche Figurenfelder sind Rolle, Alter, Aussehen, Ziel und Motivation.
Mögliche Ortsfelder sind Ortstyp, Region, Atmosphäre und Beschreibung.
Diese Beispiele sind keine neuen Pflichtfelder.
Leite die tatsächliche Auswahl aus dem vorhandenen Profilschema ab.
Berücksichtige dynamische Felder, wenn sie im Profil verwendet werden.
Ordne wichtige Felder bewusst. Verwende nicht einfach die ersten sechs Map-Einträge.
Zeige Beschreibungen als lesbaren Text über vorhandene sichere Renderer.
Vermeide sichtbare Markdown-Steuerzeichen und ungeprüftes HTML.

Nutze das bestehende Theme und seine Farben für Hell- und Dunkelmodus.
Plane ungefähr 300 bis 360 Pixel Breite mit Begrenzung auf die verfügbare Fensterbreite.
Begrenze die Höhe und erlaube internes Scrollen.
Lange Namen und Werte dürfen das Fenster nicht sprengen.
Die Karte bleibt an allen Fensterrändern sichtbar.
Verwende vorhandene Positionierungswerkzeuge oder bei Bedarf Floating UI.
Prüfe beim Portal die Verfügbarkeit von Theme-Variablen und passenden Ebenen.
Ändere die Textformatierung des Manuskripts nicht.
Eine dezente Unterstreichung darf vorhandene Rechtschreibmarkierungen nicht verdecken.

Bei rein informativem Inhalt ist eine Tooltip-Semantik möglich.
Enthält die Karte eine Trefferauswahl, nutze eine passende zugängliche Popover-Semantik.
Verwende dann nicht einfach `role="tooltip"` für interaktive Elemente.
Ermögliche die Auswahl auch mit der Tastatur und stehle beim Hover keinen Fokus.

### 7. Einstellungen und Editorvarianten

Ergänze eine gespeicherte Einstellung: „Figuren- und Ortsvorschau im Editor“.
Die Funktion ist standardmäßig aktiviert.
Verwende vorhandene Einstellungs-, Übersetzungs- und Persistenzmechanismen.
Aktiviere und deaktiviere die Funktion ohne Neustart.
Beim Abschalten verschwinden Karte, Timer und Markierungen sofort.
Beim Einschalten werden vorhandene Namen erneut erkannt.

Unterstütze den normalen Editor, beide Bereiche des geteilten Editors und den Fokusmodus.
Reiche überall dieselben maßgeblichen Projektdaten weiter.
Füge die Erweiterung pro Editor nur einmal hinzu.

### 8. Gezielte Prüfung und Abnahme

Nutze die vorhandene Testumgebung für Matcher, Plugin-Aktualisierung und Hover-Timer.
Prüfe Hauptnamen, Aliase, Umlaute, formatierte Namen und mehrteilige Ortsnamen.
Prüfe Wortgrenzen, Sonderzeichen, längere Namen und mehrdeutige Aliase.
Prüfe neue sowie nachträglich veränderte Namen einschließlich Undo und Redo.
Prüfe Ein-/Ausschalten, Profiländerungen und Dokumentwechsel bei geöffnetem Fenster.
Prüfe den Wechsel zwischen Name und Karte sowie internes Scrollen.
Prüfe beide Themes, Fensterränder, geteilten Editor und Fokusmodus.
Vergleiche gespeicherten Inhalt und Export: Hover-Markierungen dürfen darin nicht vorkommen.
Prüfe das Tippverhalten mit einem langen Kapitel und vielen Figuren und Orten.
Führe die im Repository vorgesehenen Typprüfungen, Lint- und Build-Befehle aus.
Dokumentiere nicht ausführbare Prüfungen ehrlich.

Die Aufgabe ist fertig, wenn Figuren- und Ortsnamen ihre aktuellen Eigenschaften per Hover zeigen.
Der Benutzer kann dabei ohne Fokusverlust weiterschreiben.
Neue Texteingaben und Profiländerungen werden korrekt berücksichtigt.

### 9. Abschlussbericht von OpenCode

Nenne die geänderten Dateien und beschreibe die umgesetzte Funktion kurz.
Berichte die tatsächlich ausgeführten Prüfungen und ihre Ergebnisse.
Nenne verbleibende Einschränkungen konkret.
