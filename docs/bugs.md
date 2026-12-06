Du arbeitest an "MiraNovel", einer Schreib-App für Romanautor:innen (Aufbau ähnlich Scrivener: Binder links, Editor mittig, Inspector rechts). Unten steht eine Liste von Fehlern und Verbesserungen aus einem UI-Review.

## Arbeitsweise (wichtig)

1. Verschaffe dir zuerst einen Überblick über die Codebasis (Framework, Komponentenstruktur, State-Management, Styling).
2. Prüfe für JEDEN Punkt zuerst, ob er bereits umgesetzt oder behoben ist. Wenn ja: nichts ändern, nur im Bericht als "bereits erledigt" vermerken, mit Fundstelle (Datei/Komponente).
3. Nur wenn ein Punkt nicht oder nur teilweise umgesetzt ist, änderst du den Code.
4. Halte dich an die bestehenden Konventionen (Code-Stil, Komponenten, Icons, Design-Tokens). Keine neuen Abhängigkeiten ohne Begründung.
5. Keine Änderungen am Manuskripttext oder an Nutzerdaten. Bestehende Projektdateien müssen weiterhin ladbar sein (Migration, falls du das Datenmodell erweiterst).
6. Arbeite die Punkte in der angegebenen Reihenfolge ab (Bugs zuerst).

## A. Bugs

A1. Schriftart-Dropdown
Das Dropdown in der Editor-Toolbar zeigt "Gill Sans MT", der Text wird aber in einer Serifenschrift gerendert.
- Ermittle, ob die Schrift nicht angewendet wird oder ob das Dropdown den falschen Wert anzeigt.
- Soll: Das Dropdown zeigt immer die tatsächlich gerenderte Schrift an der Cursorposition bzw. Auswahl. Eine Auswahl im Dropdown wird sofort sichtbar angewendet. Ist eine Schrift nicht installiert, Fallback anzeigen und im Dropdown kennzeichnen.

A2. Normseiten-Berechnung in der Statusleiste
Aktuell: "162 Zeichen (ca. 1 Normseiten)". Das ist falsch.
- Normseite = 1.800 Zeichen inkl. Leerzeichen.
- Anzeige mit einer Nachkommastelle, deutsches Zahlenformat ("0,1 Normseiten"). Unter 0,1 → "< 0,1 Normseiten".
- Singular/Plural korrekt: genau 1,0 → "1 Normseite", sonst "Normseiten".
- Prüfe, ob der Szenentitel in Wörter/Zeichen mitgezählt wird. Er soll NICHT mitgezählt werden.

A3. Layout-Toggle im Editor
Die drei Ansichts-Buttons (Einzel/Split vertikal/Split horizontal) schweben oben rechts über dem Textbereich, daneben ragt ein abgeschnittenes Zeichen heraus.
- Überlappung und Overflow beheben.
- Toggle in die Editor-Toolbar-Zeile verschieben (rechtsbündig).

## B. UX-Verbesserungen

B1. Speicher-Status entdoppeln
Der Status wird dreifach angezeigt: grüner "Gespeichert"-Button oben rechts, "Auto-Save aktiv (1.5s)" und "Gespeichert (11:46)" in der Statusleiste.
- Grünen Button als Primäraktion entfernen. Der Speicherstatus lebt nur noch in der Statusleiste (zusammengefasst, z. B. "Gespeichert 11:46 · Auto-Save").
- Zustände: "Speichert…", "Gespeichert HH:MM", "Fehler beim Speichern" (rot, klickbar für erneuten Versuch).
- "Compile" wird die visuell hervorgehobene Primäraktion.
- Manuelles Speichern bleibt per Strg+S möglich.

B2. Obere Leiste entschlacken
- Icon-Buttons ohne Label (Theme, Palette, Einstellungen, Statistik/Trend, Snapshot/Kamera, Link, Lesezeichen) in ein Überlaufmenü ("⋯") oder in sinnvolle Gruppen auslagern. Sichtbar bleiben nur häufig genutzte Aktionen.
- Alle verbleibenden Icon-Buttons bekommen einen Tooltip mit Namen und Tastenkürzel sowie ein aria-label.
- "Strg+K"-Button und Lupe zusammenführen (ein Such-/Befehlspaletten-Einstieg).
- Corkboard und Dashboard brauchen klar unterscheidbare Icons.

B3. Binder (linke Sidebar)
- Sidebar per Drag in der Breite anpassbar machen, Breite pro Projekt merken.
- Abgeschnittene Titel zeigen beim Hover den vollen Titel als Tooltip.
- Projektname ohne Dateiendung (".mirano…" weg).
- Blaue Punkte: Bedeutung klären. Wenn sie den Status darstellen, Farbe an den Inspector-Status koppeln (z. B. Idee = grau, Erster Entwurf = gelb, Überarbeitet = blau, Final = grün) und eine Legende/Tooltip ergänzen. Wenn sie etwas anderes bedeuten, Tooltip ergänzen.

B4. Szenentitel vom Fließtext trennen
- Der Titel steht aktuell als H1 im Editor. Prüfe, ob er Teil des Manuskripttexts ist (und damit beim Compile ins Buch wandert).
- Soll: separates Titelfeld oberhalb des Textes, das nicht zum Fließtext gehört und nicht in Wort-/Zeichenzählung eingeht. Bearbeitung synchron mit dem Binder.

B5. Automatische Nummerierung
- Nummern wie "Szene 1:" / "Kapitel 2:" sollen nicht manuell im Titel stehen müssen.
- Option im Compile (und optional in der Binder-Anzeige), Kapitel/Szenen automatisch zu nummerieren, mit konfigurierbarem Format.
- Bestehende Titel NICHT automatisch umbenennen. Höchstens einen optionalen Hinweis/Button anbieten ("Nummern aus Titeln entfernen").

B6. Typografie vereinheitlichen
- Statusleiste von Monospace auf die UI-Schrift umstellen (Zahlen mit tabular-nums, damit nichts springt).
- UI-Schrift und Editor-Schrift sauber über Design-Tokens trennen.
- Kontrast der grauen Statusleisten-Texte auf mindestens WCAG AA prüfen und anheben.

## C. Inspector erweitern

C1. Feld "Label": Der Wert "Hauptkapitel" passt nicht auf Szenen. Labels je nach Elementtyp (Kapitel/Szene) anbieten oder neutral benennen.

C2. Neue Felder für Szenen (Datenmodell erweitern, mit Migration):
- POV-Figur: Auswahl aus "Figuren & Charaktere" (Verknüpfung, kein Freitext).
- Schauplatz: Auswahl aus "Weltenbau & Schauplätze" (Verknüpfung).
- Zeitpunkt in der Story: Datum/Uhrzeit oder freier Story-Tag, nutzbar für die Timeline-Ansicht.
- Wortziel: Zahl, mit Fortschrittsbalken (aktuelle Wörter / Ziel).
Diese Verknüpfungen sollen in Timeline, Verbund und Codex auswertbar sein (mindestens: Codex-Eintrag einer Figur zeigt die Szenen, in denen sie POV ist).

## D. Abschlussbericht

Gib am Ende eine Tabelle aus mit: Punkt-ID | Status (bereits erledigt / umgesetzt / teilweise / nicht umgesetzt) | betroffene Dateien | kurze Begründung oder offene Fragen.
Wenn du bei einem Punkt eine Annahme treffen musstest, nenne sie explizit.