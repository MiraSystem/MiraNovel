# OpenCode – Implementierungsanweisung
# MiraNovel: Globales Tooltip-System

**Projekt:** MiraNovel  
**Technologie:** Tauri 2 + Rust + bestehendes Frontend  
**Zielplattformen:** Windows, Linux und macOS  
**Funktion:** Einheitliches Tooltip-System für die gesamte Benutzeroberfläche  
**Lizenzierung:** Bestandteil der Standardversion, keine zusätzliche Lizenz erforderlich

---

## 1. Zielsetzung

Implementiere ein einheitliches, wiederverwendbares Tooltip-System für die gesamte MiraNovel-Benutzeroberfläche.

Beim Überfahren eines Bedienelements mit der Maus soll nach einer kurzen Verzögerung eine kleine Information mit Funktionsname und optionaler Beschreibung erscheinen.

Die Tooltips sollen dem Benutzer helfen, Funktionen schneller zu verstehen, ohne die Oberfläche mit zusätzlichen Beschriftungen zu überladen.

**Wichtige Vorgaben:**

- Keine großen Hover-Fenster.
- Keine automatischen Inhaltsvorschauen.
- Keine Veränderungen am bestehenden Editorlayout.
- Keine Beeinträchtigung der vorhandenen Funktionen.
- Keine zusätzlichen Rust-Prozesse oder Backend-Dienste.
- Einheitliches Verhalten auf allen unterstützten Betriebssystemen.

Das Tooltip-System muss zentral verwaltet werden und darf nicht aus vielen voneinander unabhängigen Implementierungen bestehen.

---

## 2. Bestehende Architektur analysieren

Untersuche vor der Implementierung:

1. Die vorhandenen UI-Komponenten.
2. Die verwendete Frontend-Technologie.
3. Die bestehenden Button- und Icon-Komponenten.
4. Vorhandene Tooltip-Implementierungen.
5. Die Theme-Verwaltung.
6. Die Mehrsprachigkeitsstruktur.
7. Die Fenster- und Dialogverwaltung.
8. Bestehende CSS-Konventionen und Design-Tokens.

Prüfe, ob bereits eine geeignete Tooltip-Komponente oder UI-Bibliothek vorhanden ist.

**Wichtig:** Falls eine geeignete Tooltip-Lösung existiert, diese erweitern und vereinheitlichen, statt eine zweite Tooltip-Infrastruktur einzuführen.

Keine neue Bibliothek installieren, bevor die bestehende Architektur geprüft wurde.

---

## 3. Zentrale Tooltip-Komponente

Entwickle eine global wiederverwendbare Komponente.

Beispielname:

`MiraTooltip`

Die Komponente muss folgende Eigenschaften unterstützen:

| Eigenschaft | Funktion |
|---|---|
| `title` | Funktionsname |
| `description` | Optionale Kurzbeschreibung |
| `shortcut` | Optionales Tastenkürzel |
| `placement` | Bevorzugte Position |
| `delay` | Anzeigeverzögerung |
| `disabled` | Tooltip deaktivieren |
| `maxWidth` | Maximale Tooltip-Breite |

Die tatsächlichen Properties an die vorhandene Frontend-Technologie anpassen.

Beispiel einer gewünschten Verwendung:

```tsx
<MiraTooltip
  title={t("tooltip.snapshot.title")}
  description={t("tooltip.snapshot.description")}
  placement="bottom"
  delay={500}
>
  <SnapshotButton />
</MiraTooltip>
```

Die Syntax ist beispielhaft. Die Implementierung muss zur bestehenden Komponentenarchitektur passen.

Das System soll sowohl einfache Icons als auch komplexere Bedienelemente unterstützen.

---

## 4. Anzeigeverhalten

### 4.1 Maus-Hover

Standardverhalten:

- Maus betritt Bedienelement.
- Wartezeit von 500 ms.
- Tooltip wird eingeblendet.
- Beim Verlassen wird der Tooltip geschlossen.

Die Anzeige soll mit einer dezenten Animation erfolgen.

Empfohlene Werte:

- Standardverzögerung: 500 ms
- Einblendanimation: 120–150 ms
- Ausblendanimation: 100 ms

Die Werte sollen zentral konfigurierbar sein.

### 4.2 Tastaturbedienung

Tooltips müssen auch bei Tastaturfokus erreichbar sein.

- Tooltip bei Fokus auf dem Bedienelement anzeigen.
- Keine verpflichtende Mausbedienung.
- Escape schließt den Tooltip.
- Beim Fokuswechsel verschwindet der vorherige Tooltip.
- Vorhandene Tastaturnavigation nicht verändern.

Die Tooltip-Komponente muss die notwendigen Accessibility-Attribute unterstützen.

### 4.3 Touch-Geräte

Auch wenn MiraNovel primär eine Desktop-Anwendung ist, darf die Tooltip-Implementierung keine Probleme mit Touch-Eingaben verursachen.

Tooltips sollen auf Geräten ohne Hover-Unterstützung nicht automatisch durch einfache Berührung ausgelöst werden.

Die normale Bedienung der Elemente muss erhalten bleiben.

---

## 5. Automatische Positionierung

Das Tooltip-System muss erkennen, wie viel Platz um das jeweilige Element verfügbar ist.

Unterstützte Positionen:

- Oben
- Unten
- Links
- Rechts

Die Position soll automatisch angepasst werden, wenn der verfügbare Platz nicht ausreicht.

Beispiel:

Wenn ein Icon am rechten Fensterrand liegt, darf der Tooltip nicht außerhalb des Fensters erscheinen.

Stattdessen wird er automatisch nach links verschoben oder auf einer anderen Seite angezeigt.

**Verpflichtend:**

- Kein Abschneiden am Fensterrand.
- Keine unkontrollierten Überlagerungen.
- Keine horizontalen Scrollbalken durch Tooltips.
- Keine Verschiebung vorhandener UI-Elemente.
- Korrekte Positionierung bei veränderter Fenstergröße.

Tooltips sollen als Overlay gerendert werden, ohne am normalen Layoutfluss teilzunehmen.

Falls erforderlich, eine Portal-basierte Lösung verwenden.

Bestehende Dialoge, Popovers und Menüs müssen bei der Ebenenverwaltung berücksichtigt werden.

**Wichtig:** Keine pauschalen extrem hohen `z-index`-Werte einsetzen. Stattdessen die bestehende Layer-Hierarchie der Anwendung berücksichtigen.

---

## 6. Visuelles Design

Das Tooltip-Design muss zur vorhandenen MiraNovel-Oberfläche passen.

### Gestaltung

- Dezenter Hintergrund.
- Gut lesbarer Text.
- Leicht abgerundete Ecken.
- Optional ein sehr dezenter Schatten.
- Konsistente Innenabstände.
- Keine unnötigen Animationen.
- Keine auffälligen Farben.

Empfohlene Darstellung:

**Titel:** Etwas stärker hervorgehoben.

**Beschreibung:** Kleinere, gut lesbare Schrift.

**Tastenkürzel:** Dezent und visuell getrennt.

### Größen

Empfohlene Standardwerte:

- Maximale Breite: 280 px
- Innenabstand: 8–12 px
- Titel: 12–13 px
- Beschreibung: 11–12 px
- Eckenradius: 6–8 px

Die konkreten Werte an das bestehende Designsystem anpassen.

Längere Texte müssen automatisch umbrechen.

Tooltips dürfen nicht unnötig breit oder hoch werden.

---

## 7. Theme-Unterstützung

Das Tooltip-System muss sämtliche vorhandenen MiraNovel-Themes unterstützen.

Die Farben dürfen nicht fest auf Schwarz oder Weiß eingestellt werden.

Verwende bestehende Theme-Variablen beziehungsweise Design-Tokens.

Unterstützen:

- Helle Themes
- Dunkle Themes
- Unterschiedliche Akzentfarben
- Hohe Kontraste
- Unterschiedliche UI-Skalierungen

Bei einem Theme-Wechsel müssen bereits sichtbare Tooltips korrekt aktualisiert werden.

Keine individuellen Tooltip-Farben in einzelnen Komponenten definieren, sofern diese nicht ausdrücklich erforderlich sind.

---

## 8. Mehrsprachigkeit

Die Tooltip-Texte müssen vollständig über die vorhandene Internationalisierung verwaltet werden.

Unterstützte Sprachen:

- Deutsch (`de`)
- Englisch (`en`)
- Türkisch (`tr`)

Die Texte dürfen nicht direkt innerhalb der Tooltip-Komponenten fest codiert werden.

Beispiel für Übersetzungsschlüssel:

```json
{
  "tooltip": {
    "snapshot": {
      "title": "Snapshot erstellen",
      "description": "Speichert den aktuellen Textstand."
    },
    "binder": {
      "title": "Binder",
      "description": "Zeigt Kapitel und Szenen."
    },
    "inspector": {
      "title": "Inspektor",
      "description": "Zeigt Informationen zur aktuellen Szene."
    }
  }
}
```

Die Übersetzungen entsprechend in die bestehenden Sprachdateien integrieren.

Keine zweite unabhängige Übersetzungsverwaltung aufbauen.

Wenn ein Text in der gewählten Sprache fehlt, das vorhandene Fallback-Verhalten der Anwendung verwenden.

### Dynamischer Sprachwechsel

Beim Ändern der UI-Sprache müssen sich die Tooltip-Texte automatisch aktualisieren.

Ein Neustart der Anwendung darf dafür nicht erforderlich sein.

---

## 9. Integration in MiraNovel

Das Tooltip-System schrittweise in folgende Bereiche integrieren.

### A. Hauptwerkzeugleiste

Tooltips für:

- Neues Projekt
- Projekt öffnen
- Speichern
- Rückgängig
- Wiederholen
- Suchen
- Einstellungen
- Hilfe

### B. Editor

Tooltips für:

- Schriftart
- Schriftgröße
- Fett
- Kursiv
- Unterstrichen
- Textausrichtung
- Listen
- Einrückung
- Drucken
- Fokusmodus

Vorhandene Formatierungsfunktionen dürfen nicht verändert werden.

### C. Binder

Tooltips für:

- Kapitel hinzufügen
- Szene hinzufügen
- Ordner hinzufügen
- Umbenennen
- Verschieben
- Löschen
- Ein- und Ausklappen

Keine automatische Szenenvorschau implementieren.

### D. Snapshots

Tooltips für:

- Snapshot erstellen
- Snapshot auswählen
- Snapshot vergleichen
- Snapshot wiederherstellen
- Snapshot löschen

Bereits vorhandene Snapshot-Dialoge müssen uneingeschränkt funktionieren.

### E. Inspektor

Tooltips für relevante Icon-Schaltflächen und nicht selbsterklärende Funktionen.

### F. Compile und Export

Tooltips für:

- Exportformat
- Exportoptionen
- Dokumentauswahl
- Vorschau
- Export starten

### G. Lektorat Pro

Die Tooltip-Infrastruktur auch für das geplante Lektoratsmodul vorbereiten.

Beispiele:

- Rechtschreibprüfung
- Grammatikprüfung
- Stilprüfung
- Prüfung starten
- Vorschlag übernehmen
- Hinweis ignorieren

Die Tooltip-Funktion selbst darf nicht von der Lektorat-Pro-Lizenz abhängig sein.

---

## 10. Tooltips bei deaktivierten Funktionen

Auch deaktivierte Schaltflächen sollen ihre Funktion erklären können.

Beispiel:

**Lektorat Pro**

„Diese Funktion benötigt eine Lektorat-Pro-Lizenz.“

Die Tooltip-Komponente muss deshalb auch für deaktivierte Bedienelemente funktionieren.

Dafür bei Bedarf einen fokussierbaren beziehungsweise hoverfähigen Wrapper verwenden, ohne die eigentliche Aktion freizuschalten.

Der Tooltip darf keine Lizenzprüfung umgehen.

---

## 11. Barrierefreiheit

Folgende Anforderungen berücksichtigen:

- `role="tooltip"` für geeignete Tooltip-Inhalte.
- Verbindung mit dem auslösenden Element über `aria-describedby`.
- Tastaturfokus-Unterstützung.
- Escape zum Schließen.
- Ausreichender Farbkontrast.
- Reduzierte Animationen bei `prefers-reduced-motion`.
- Keine wichtigen Informationen ausschließlich über Hover vermitteln.

Für dekorative oder selbsterklärende Elemente keine unnötigen Tooltips erzeugen.

Tooltips sollen die Bedienung ergänzen, nicht ersetzen.

---

## 12. Performance

Das Tooltip-System muss sehr ressourcenschonend sein.

Anforderungen:

- Keine permanenten Hintergrundprozesse.
- Kein Rust-Backend-Aufruf für die Anzeige.
- Keine unnötigen globalen Event-Listener.
- Saubere Entfernung von Timern und Listenern.
- Keine mehrfachen Tooltips für dasselbe Element.
- Keine unnötigen Re-Renders.
- Kein spürbarer Einfluss auf Editor-Performance.

Bei vielen Bedienelementen muss das System effizient funktionieren.

---

## 13. Fehlervermeidung

Besonders auf folgende Probleme achten:

### Überlagerungen

Tooltips dürfen nicht:

- Hinter Dialogfenstern verschwinden.
- Durch Container abgeschnitten werden.
- Außerhalb des sichtbaren Fensters liegen.
- Andere Bedienelemente dauerhaft verdecken.
- Scrollbereiche vergrößern.
- Den Editor verschieben.

### Fokusprobleme

Beim Schließen eines Tooltips darf die aktuelle Editorposition nicht verändert werden.

Die Cursorposition im Manuskript muss erhalten bleiben.

### Scrollen

Bei Scrollbewegungen Tooltips korrekt neu positionieren oder schließen.

### Fensterwechsel

Beim Minimieren, Deaktivieren oder Schließen des Anwendungsfensters dürfen keine verwaisten Tooltips sichtbar bleiben.

---

## 14. Tests

Folgende Tests durchführen:

1. Maus-Hover auf verschiedenen Icons.
2. Tooltip-Anzeige nach 500 ms.
3. Tooltip schließt beim Verlassen.
4. Keyboard-Fokus.
5. Escape-Taste.
6. Tooltip an allen vier Fensterrändern.
7. Schmale Fenster.
8. Maximiertes Fenster.
9. Mehrere Monitore mit unterschiedlichen Skalierungen, soweit Testumgebung verfügbar.
10. Helle und dunkle Themes.
11. Deutsch, Englisch und Türkisch.
12. Sprachwechsel während der Laufzeit.
13. Tooltips innerhalb von Dialogfenstern.
14. Tooltips bei deaktivierten Funktionen.
15. Tooltip-Verhalten beim Scrollen.
16. Wechsel zwischen Editor und Binder.
17. Snapshot-Ansicht.
18. Compile- und Exportdialoge.
19. Kein Verlust des Editorfokus.
20. Keine Beeinträchtigung der bestehenden Tastenkürzel.

Plattformtests unter Windows, Linux und macOS durchführen.

---

## 15. Implementierungsreihenfolge

### Phase 1 – Analyse

Bestehende UI-Struktur, Themes und Übersetzungssystem prüfen.

### Phase 2 – Zentrale Komponente

Eine globale Tooltip-Komponente mit automatischer Positionierung entwickeln.

### Phase 3 – Designintegration

Themes, Animationen, Skalierung und Barrierefreiheit implementieren.

### Phase 4 – Mehrsprachigkeit

Deutsche, englische und türkische Tooltip-Texte ergänzen.

### Phase 5 – Integration

Tooltips in bestehende Werkzeugleisten, Navigation und Dialoge integrieren.

### Phase 6 – Qualitätssicherung

Überlagerungsprobleme, Fokusverhalten, Performance und Cross-Platform-Kompatibilität testen.

---

## 16. Verbindliche Einschränkungen

- Keine Änderungen an der Editor-Datenstruktur.
- Keine Änderungen an der Lizenzverwaltung.
- Keine Änderungen an der Snapshot-Speicherlogik.
- Keine unnötigen neuen Abhängigkeiten.
- Keine zweite Tooltip-Bibliothek parallel zur vorhandenen Lösung.
- Keine festen Texte in Komponenten, wenn bereits Übersetzungen verwendet werden.
- Keine ausschließlich Windows-spezifischen Implementierungen.
- Keine großen Popup-Vorschauen.
- Keine sichtbaren Layoutverschiebungen durch Tooltips.

---

## 17. Abschlussbericht

Nach der Implementierung dokumentieren:

- Welche Tooltip-Komponente verwendet wurde.
- Welche Dateien geändert wurden.
- Welche UI-Bereiche Tooltips erhalten haben.
- Welche neuen Übersetzungsschlüssel hinzugefügt wurden.
- Wie die automatische Positionierung umgesetzt wurde.
- Wie das Tooltip-System mit Dialogen und Themes zusammenarbeitet.
- Welche Plattformtests durchgeführt wurden.
- Welche Probleme behoben wurden.
- Welche Einschränkungen noch bestehen.

**Ziel:** MiraNovel erhält ein konsistentes, dezentes, mehrsprachiges und plattformübergreifendes Tooltip-System, das die Bedienbarkeit verbessert, ohne den Schreibfluss zu stören.