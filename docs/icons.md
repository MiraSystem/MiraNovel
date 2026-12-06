# MiraNovel – Dynamisches Icon-System mit vier Icon-Bibliotheken

## 1. Projekt und Zielsetzung

**Projekt:** MiraNovel  
**Backend:** Rust  
**Framework:** Tauri 2  
**Frontend:** React / TypeScript  
**Betriebssysteme:** Windows, Linux, später macOS

Implementiere ein vollständig integriertes, global auswählbares Icon-System.

MiraNovel soll vier professionelle Icon-Bibliotheken unterstützen:

1. **Phosphor Icons** – modern, elegant, verschiedene Strichstärken, Duotone
2. **Lucide Icons** – minimalistisch, klare Outline-Symbole
3. **Tabler Icons** – technisch, präzise, Outline und Filled
4. **Microsoft Fluent UI System Icons** – modernes Windows-Design, Regular und Filled

Zusätzlich muss das bereits vorhandene **MiraNovel Classic** als unveränderte Standardoption bestehen bleiben.

Damit stehen dem Benutzer insgesamt fünf Auswahlmöglichkeiten zur Verfügung: vier externe Icon-Bibliotheken und das bestehende Classic-Design.

## 2. Grundlegende Anforderungen

Das Icon-System muss:

- Global für die gesamte Anwendung funktionieren.
- In den Einstellungen auswählbar sein.
- Icons ohne Neustart austauschen.
- Mit sämtlichen MiraNovel-Themes kompatibel sein.
- Offline funktionieren.
- Die bestehende Benutzeroberfläche erhalten.
- Keine vorhandenen Funktionen entfernen.
- Keine Projektdateien verändern.
- Keine unnötigen Performanceverluste verursachen.

**Wichtig: Der vorhandene Binder gefällt mir. Seine Darstellung darf im Classic-Modus nicht verändert werden.**

## 3. Bestehende Architektur analysieren

Bevor du Änderungen durchführst:

1. Analysiere alle vorhandenen Icon-Imports.
2. Identifiziere bisher verwendete Icon-Bibliotheken.
3. Prüfe die bestehende Theme-Verwaltung.
4. Prüfe das globale Einstellungssystem.
5. Ermittle, welche Komponenten bereits gemeinsame Icon-Wrapper verwenden.
6. Untersuche die Icon-Farben und -Größen im Binder.
7. Erstelle eine vollständige Liste aller derzeit verwendeten Icons.

Keine zweite parallele Einstellungsverwaltung einführen.

Verwende vorhandene Komponenten und Stores, sofern sinnvoll.

## 4. Benötigte Bibliotheken

Prüfe zunächst `package.json`.

Installiere ausschließlich noch fehlende Pakete:

```bash
pnpm add @phosphor-icons/react lucide-react @tabler/icons-react @fluentui/react-icons
```

Prüfe die tatsächlichen Exportnamen der jeweiligen Bibliothek anhand der installierten Version.

Alle vier Bibliotheken sind unter der MIT-Lizenz verfügbar. Erhalte die vorgeschriebenen Lizenz- und Copyright-Hinweise im Projekt.

## 5. Zentrale Architektur

Entwickle ein einheitliches Icon-Abstraktionssystem.

Vorgeschlagene Struktur:

```text
src/
├── components/
│   └── icons/
│       ├── AppIcon.tsx
│       ├── iconRegistry.ts
│       ├── iconTypes.ts
│       ├── iconPresets.ts
│       ├── IconPreview.tsx
│       └── mappings/
│           ├── classic.ts
│           ├── phosphor.ts
│           ├── lucide.ts
│           ├── tabler.ts
│           └── fluent.ts
│
├── settings/
│   └── iconSettings.ts
│
└── styles/
    └── icons.css
```

Passe diese Struktur an die vorhandene MiraNovel-Architektur an.

Keine Module doppelt implementieren.

### 5.1 Zentrale AppIcon-Komponente

Alle austauschbaren Icons müssen über eine zentrale React-Komponente dargestellt werden.

Beispiel:

```tsx
<AppIcon name="manuscript" size={20} />
<AppIcon name="chapter" size={18} />
<AppIcon name="scene" size={18} />
<AppIcon name="character" size={20} />
<AppIcon name="location" size={20} />
<AppIcon name="timeline" size={20} />
<AppIcon name="settings" size={18} />
```

`AppIcon` muss automatisch erkennen, welches Icon-Set aktuell ausgewählt wurde.

Die einzelnen UI-Komponenten dürfen keine Kenntnis über das aktive Icon-Set benötigen.

### 5.2 TypeScript-Typen

Verwende eine typsichere Definition:

```typescript
export type IconSet =
  | "classic"
  | "phosphor"
  | "lucide"
  | "tabler"
  | "fluent";

export type IconName =
  | "manuscript"
  | "chapter"
  | "scene"
  | "character"
  | "location"
  | "research"
  | "timeline"
  | "relationships"
  | "corkboard"
  | "outline"
  | "editor"
  | "inspector"
  | "settings"
  | "export"
  | "backup"
  | "search";
```

Erweitere `IconName` anhand der tatsächlichen Anwendung.

Vermeide beliebige Strings als Icon-Namen.

## 6. Semantische Icon-Registry

Erstelle eine zentrale Zuordnung aller Icon-Sets.

Beispiel:

```typescript
const iconRegistry = {
  manuscript: {
    classic: ClassicManuscript,
    phosphor: PhosphorBookOpen,
    lucide: LucideBookOpen,
    tabler: TablerBook,
    fluent: FluentBookOpen,
  },

  character: {
    classic: ClassicCharacter,
    phosphor: PhosphorUsers,
    lucide: LucideUsers,
    tabler: TablerUsers,
    fluent: FluentPeople,
  },
};
```

Das Beispiel beschreibt nur die Struktur. Verwende für die tatsächliche Implementierung gültige Imports und eine gemeinsame Icon-Komponentenschnittstelle.

### Wichtige Regeln

- Jedes Icon besitzt einen eindeutigen semantischen Namen.
- Jedes Icon-Set liefert eine passende Zuordnung.
- Fehlende Icons erhalten einen definierten Fallback.
- Keine dynamischen Icon-Namen aus unkontrollierten Strings importieren.
- Keine dynamischen Paket-Imports pro Icon.
- Keine vollständigen Icon-Bibliotheken unnötig in den Haupt-Bundle laden.
- Größen und Farben müssen zentral steuerbar sein.

## 7. Einstellungen erweitern

Erweitere **Einstellungen → Darstellung** um einen neuen Bereich:

### Icon-Design

Auswahlmöglichkeiten:

- MiraNovel Classic
- Phosphor Icons
- Lucide Icons
- Tabler Icons
- Microsoft Fluent Icons

Zeige zu jedem Icon-Set eine kleine Live-Vorschau mit typischen MiraNovel-Symbolen:

- Manuskript
- Kapitel
- Szene
- Figuren
- Schauplatz
- Recherche
- Timeline

Der Benutzer muss erkennen können, wie das jeweilige Set aussieht, bevor er es auswählt.

### Icon-Stil

Unterstütze nur die Varianten, die eine Bibliothek tatsächlich anbietet:

| Icon-Set | Verfügbare Stile |
|---|---|
| Classic | Bisheriger Stil |
| Phosphor | Thin, Light, Regular, Bold, Fill, Duotone |
| Lucide | Outline, konfigurierbare Strichstärke |
| Tabler | Outline, Filled soweit verfügbar |
| Microsoft Fluent | Regular, Filled |

Die Auswahl nicht unterstützter Varianten muss verhindert werden.

Bei einem Bibliothekswechsel soll ein geeigneter Standardstil gewählt werden, sofern die bisherige Variante nicht unterstützt wird.

## 8. Globale Speicherung

Speichere die Icon-Einstellungen im bereits vorhandenen globalen Settings-System.

Beispiel:

```json
{
  "appearance": {
    "iconSet": "fluent",
    "iconStyle": "regular",
    "iconSize": "normal"
  }
}
```

Anforderungen:

- Auswahl bleibt nach Neustart erhalten.
- Einstellungen gelten für alle Projekte.
- Ein neues Projekt übernimmt die vorhandenen Einstellungen.
- Bei fehlender Konfiguration wird Classic verwendet.
- Bei ungültigen Einstellungen erfolgt ein sicherer Fallback.
- Icon-Einstellungen werden nicht in der `.miranovel`-Projektdatei gespeichert.

## 9. Sofortige Aktualisierung

Der Wechsel muss ohne Neustart funktionieren.

Ablauf:

1. Benutzer öffnet Einstellungen.
2. Benutzer wählt „Microsoft Fluent“.
3. Das globale Setting wird aktualisiert.
4. Alle betroffenen Icons wechseln sofort.
5. Die Auswahl wird gespeichert.
6. Nach einem Neustart ist Fluent weiterhin aktiv.

Dabei dürfen Editor-Inhalte, offene Dokumente und aktuelle Auswahlzustände nicht verändert werden.

## 10. MiraNovel-Bereiche integrieren

### A. Hauptnavigation

- Editor
- Verbund
- Corkboard
- Outline
- Codex
- Timeline
- Scene Intelligence

Aktive Bereiche müssen visuell eindeutig erkennbar bleiben.

Bei Fluent beispielsweise:

- Inaktiver Tab: Regular
- Aktiver Tab: Filled

Bei Phosphor:

- Inaktiver Tab: Regular
- Aktiver Tab: Fill oder Duotone, je nach gewähltem Stil

### B. Editor-Werkzeugleiste

Integriere:

- Fett
- Kursiv
- Unterstrichen
- Durchgestrichen
- Überschrift
- Listen
- Ausrichtung
- Schriftoptionen
- Seitenansicht
- Doppelseite
- Fokusmodus
- Drucken
- Suchen
- Lektorat

Erhalte alle bisherigen Funktionen, Tastaturkürzel und Tooltips.

### C. Inspector

Integriere Icons für:

- Status
- Labels
- Synopsis
- Notizen
- Figuren
- Schauplätze
- Beziehungen
- Szenen-Intelligenz
- Metadaten

Es dürfen keine bestehenden Eingabefelder oder Funktionen entfernt werden.

### D. Binder

Integriere die auswählbaren Icons für:

- Manuskript
- Kapitel
- Szene
- Figuren
- Weltenbau
- Recherche
- Papierkorb

**Besonders wichtig:**

Im Classic-Modus muss der Binder exakt wie bisher aussehen.

Das betrifft:

- Farben
- Icon-Größen
- Positionen
- Abstände
- Hierarchie
- Einrückungen
- Aktive Elemente

Bei anderen Icon-Sets dürfen sich die Symbole ändern, aber nicht die grundlegende Binder-Struktur.

### E. Weitere Bereiche

Prüfe und integriere:

- Dashboard / Manuskriptübersicht
- Figuren-Atlas
- Orts-Atlas
- Bewegungs- und Zeit-Atlas
- Beziehungen
- Exportdialog
- Backupverwaltung
- Projektverwaltung
- Einstellungen
- Dialogfenster

Alle Funktionen müssen weiterhin zugänglich sein.

## 11. Einheitliche Darstellung

Implementiere ein zentrales Größensystem.

Empfohlene Werte:

| Bereich | Icon-Größe |
|---|---|
| Kleine Schaltflächen | 14–16 px |
| Toolbar | 18 px |
| Binder | 18 px |
| Navigation | 18–20 px |
| Inspector | 18–20 px |
| Exportkarten | 28 px |
| Große Projektkarten | 32 px |

Die vorhandenen Classic-Größen haben Vorrang, sofern Abweichungen erforderlich sind, um das bestehende Layout zu erhalten.

Alle Icon-Sets sollen optisch vergleichbar groß wirken.

## 12. Integration mit MiraNovel-Themes

Alle Bibliotheken müssen mit den vorhandenen MiraNovel-Themes funktionieren, einschließlich:

- Neutral
- Luft
- Wasser
- Feuer
- Erde
- Nebel
- Schatten

Sowohl helle als auch dunkle Varianten unterstützen.

Regeln:

- Keine fest codierten Hintergrundfarben.
- Icon-Farben grundsätzlich aus Theme-Variablen übernehmen.
- Aktive Icons verwenden den Akzent des Themes.
- Deaktivierte Icons erhalten eine gedämpfte Darstellung.
- Figuren-, Orts- und andere semantische Farben bleiben konsistent.
- Ausreichenden Kontrast sicherstellen.

Icon-Sets und Farb-Themes müssen unabhängig voneinander auswählbar bleiben.

## 13. Barrierefreiheit

Alle Icon-Schaltflächen müssen:

- Einen zugänglichen Namen besitzen.
- Per Tastatur erreichbar sein.
- Einen sichtbaren Fokuszustand besitzen.
- Bei Bedarf einen Tooltip anzeigen.
- Eindeutige Disabled-Zustände unterstützen.

Rein dekorative Icons müssen korrekt für Screenreader ausgeblendet werden.

## 14. Performance

MiraNovel muss vollständig offline funktionieren.

Achte besonders auf:

- Tree-Shaking
- Kleine Bundles
- Gezielte Imports
- Keine unnötigen Re-Renders
- Keine externen Icon-CDNs
- Keine zusätzlichen Netzwerkzugriffe

Untersuche die Bundle-Größe vor und nach der Integration.

Nutze Code-Splitting für nicht aktive Icon-Sets, sofern es technisch sinnvoll ist und keinen sichtbaren Wechselverzug verursacht.

## 15. Tests

Erstelle beziehungsweise erweitere Tests für:

1. Classic ist der Standard.
2. Phosphor lässt sich auswählen.
3. Lucide lässt sich auswählen.
4. Tabler lässt sich auswählen.
5. Fluent lässt sich auswählen.
6. Alle Icon-Sets wechseln ohne Neustart.
7. Einstellungen bleiben dauerhaft gespeichert.
8. Fehlende Icon-Zuordnungen verwenden den Fallback.
9. Ungültige Stile werden sicher behandelt.
10. Der Binder bleibt im Classic-Modus unverändert.
11. Editor, Toolbar und Inspector funktionieren weiterhin.
12. Alle Themes funktionieren mit allen Icon-Sets.
13. Die Anwendung bleibt vollständig offline nutzbar.
14. Keine bestehenden Tastaturkürzel funktionieren schlechter oder fallen aus.
15. Keine Projektdaten werden verändert.

## 16. Technische Abschlussprüfung

Führe sämtliche verfügbaren Prüfungen aus:

```bash
pnpm exec tsc --noEmit
pnpm build
```

Führe zusätzlich die im Projekt vorhandenen Lint- und Testbefehle aus.

Falls Rust-Dateien geändert wurden:

```bash
cd src-tauri
cargo fmt --check
cargo check
cargo test
```

Behebe alle durch die Änderungen entstandenen Fehler.

## 17. Ergebnisbericht

Erstelle nach Abschluss einen Bericht mit:

- Installierten Icon-Bibliotheken
- Angelegten Dateien
- Geänderten Komponenten
- Anzahl der integrierten Icons
- Icon-Zuordnungen pro Bibliothek
- Neue Einstellungsmöglichkeiten
- Testergebnissen
- Auswirkungen auf die Bundle-Größe
- Noch nicht umgestellten Bereichen

## Verbindliche Vorgaben

- Keine vollständige Neugestaltung von MiraNovel.
- Keine Änderungen an der Projektdateistruktur.
- Keine bestehenden Funktionen entfernen.
- Keine Änderungen an gespeicherten Romaninhalten.
- Keine neuen Beispieldaten.
- Den Binder im Classic-Modus unverändert lassen.
- Die bestehende Theme-Verwaltung weiterverwenden.
- Keine unnötigen Änderungen am Rust-Backend.

## Endziel

MiraNovel besitzt ein professionelles, zentral verwaltetes Icon-System mit fünf auswählbaren Darstellungen:

**Classic, Phosphor, Lucide, Tabler und Microsoft Fluent.**

Die Auswahl erfolgt unter Einstellungen → Darstellung und wird sofort sowie dauerhaft in der gesamten Anwendung angewendet.

Alle vorhandenen Funktionen und UI-Strukturen bleiben erhalten.