# Gemini-Anweisung: MiraNovel – Mehrsprachige Vorlesefunktion mit Figuren-Stimmenzuordnung

## Ziel

Integriere eine vollständige **Text-to-Speech-Funktion (TTS)** in MiraNovel mit automatischer und manueller Stimmenzuordnung für Charaktere (Hörspiel-Modus).

**Technologie:**
- Backend: Rust (Tauri 2 Commands, Events & Channels)
- Framework: Tauri 2
- Frontend: React / TypeScript (Tiptap v2, zentraler Store)
- TTS-Engine: `sherpa-onnx` (100 % offline, keine Cloud, kein Python)
- Audio-Backend: `rodio` / `cpal` (Cross-Platform Audio-Queue)
- Betriebssysteme: Windows, Linux und macOS (inkl. Native-Library-Bundling)
- Offline-Betrieb ohne Python oder Cloud-Dienste
- Sprachen (Initial): Deutsch, Englisch, Türkisch

---

## 1. Vorlesefunktion im Editor

Erweitere die Editor-Toolbar und den Editor um folgende Funktionen:

- **Steuerung:** Play, Pause, Fortsetzen, Stop, Satz vor/zurück, globale Vorlesegeschwindigkeit einstellen.
- **Wiedergabemodi:**
  - Markierten Text vorlesen
  - Ab aktueller Cursorposition vorlesen
  - Aktuelle Szene vorlesen
  - Gesamtes Kapitel vorlesen
- **Synchronisation:**
  - Während der Wiedergabe den aktuellen Satz über Tiptap/ProseMirror-Decorations visuell hervorheben
  - Automatisches, sanftes Scrollen zum aktuell vorgelesenen Satz
- **Asynchronität & Pre-Buffering:**
  - Die Audio-Erzeugung und Wiedergabe darf den Editor keinesfalls blockieren (vollständige Bearbeitbarkeit bleibt erhalten).
  - Pre-Buffering: Satz $N+1$ wird im Hintergrund im Voraus synthetisiert, während Satz $N$ wiedergegeben wird (unterbrechungsfreie, flüssige Hörspiel-Wiedergabe).

---

## 2. Mehrsprachige TTS-Engine & Modellverwaltung (`VoiceManager`)

Integriere `sherpa-onnx` über das Rust-Backend.

Unterstütze zunächst:
- Deutsch
- Englisch
- Türkisch

Weitere Sprachen sollen später modular ergänzt werden können.

### 2.1 Modellverwaltung & Stimm-Metadaten
- Sprachmodelle werden lokal im AppData-Verzeichnis gespeichert und dürfen optional heruntergeladen werden.
- Download-Fortschrittsanzeige (Tauri Events), Integritätsprüfung (Checksummen) und Löschfunktion.
- Anzeige installierter und verfügbarer Stimmen in den Einstellungen (Sprache, Qualität, Modellgröße).
- **Stimm-Geschlecht im Manifest:** Jedes Stimmmodell enthält Metadaten zu Sprache und Stimmgeschlecht (`female`, `male`, `neutral`).
```typescript
export interface VoiceModelInfo {
  id: string;                            // z. B. "de_DE-thorsten-high" oder "de_DE-kerstin-low"
  name: string;                          // "Thorsten" / "Kerstin"
  language: 'de' | 'en' | 'tr';
  gender: 'female' | 'male' | 'neutral'; // Für automatisches Matching
  speakerId?: number;                    // Bei Multi-Speaker-Modellen
}
```

### 2.2 Globale Fallback-Konfiguration pro Sprache
In den globalen Einstellungen definiert MiraNovel (oder der Nutzer) pro unterstützter Sprache Standardstimmen:
- **Erzählerstimme** (`defaultNarratorVoice`)
- **Standard-Männerstimme** (`defaultMaleVoice`)
- **Standard-Frauenstimme** (`defaultFemaleVoice`)

---

## 3. Figuren-Stimmenzuordnung (`CharacterVoiceManager`)

**Jede Figur aus dem zentralen MiraNovel-Codex kann eine eigene Stimme erhalten.**

Beispiel:

| Figur | Geschlecht | Stimme | Modus |
|---|---|---|---|
| Ben | Männlich | Männliche Stimme 1 | Fest zugewiesen |
| Anna | Weiblich | Weibliche Stimme 1 | Fest zugewiesen |
| Markus | Männlich | *(Automatisch)* | Fallback: Standard-Männerstimme |
| Erzähler | Neutral | Standardstimme | Erzähler |

### 3.1 Datenmodell & Geschlechts-Integration (`gender`)
Das Figuren-Geschlecht (`gender`) ist ein unverzichtbares Kernattribut für die Sprachausgabe und wird im Steckbrief gepflegt:
```typescript
export type CharacterGender = 'female' | 'male' | 'diverse' | 'unknown';

export interface CharacterProfile {
  // Grunddaten
  avatarUrl?: string;
  role?: string;
  age?: string;
  occupation?: string;
  gender: CharacterGender;     // <-- Festes Auswahlfeld (Pflicht für TTS-Fallback & Pronomen)
  
  // TTS-Einstellungen
  ttsVoiceId?: string | null;  // null = Automatisch nach Geschlecht wählen
  ttsLanguage?: 'de' | 'en' | 'tr';
  ttsSpeed?: number;           // z. B. 1.0 (Standard)

  // Psychologie & Bio
  want?: string;
  need?: string;
  flaw?: string;
  fear?: string;
  mark?: string;
  traits?: string[];
  relationships?: CharacterRelationship[];
}
```

### 3.2 Intelligenter Stimmen-Fallback (Zero-Config Hörspiel)
- Hat der Autor für Nebenfiguren keine individuelle Stimme manuell hinterlegt (`ttsVoiceId = null`), greift MiraNovel nicht auf eine monotone Einheitsstimme zurück.
- Es wird automatisch die zum Geschlecht der Figur passende Standardstimme gewählt (weiblich $\to$ `defaultFemaleVoice`, männlich $\to$ `defaultMaleVoice`, diverse/unbekannt $\to$ `defaultNarratorVoice` oder modulierter Pitch).
- Optional: Leichte Variation der Vorlesegeschwindigkeit oder Tonhöhe bei Nebenfiguren für lebendigere Dialoge.

### 3.3 UI-Filter im Figuren-Steckbrief
- Die Stimmenauswahl im Figuren-Steckbrief filtert und priorisiert Stimmen passend zum ausgewählten Geschlecht der Figur (mit Umschalter „Alle Stimmen anzeigen“).
- Stimmvorschau (Test-Satz abspielen) direkt im Steckbrief.

Speichere alle Zuordnungen zentral anhand der eindeutigen Figuren-ID im zentralen Store und im Codex.

---

## 4. Automatische Dialogerkennung (`DialogueAnalyzer`)

MiraNovel analysiert Textabschnitte und ordnet Dialoge automatisch den richtigen Figuren zu.

Beispiel:
> „Wo warst du?“, fragte Anna.  
> „Ich war in Hamburg“, antwortete Ben.

Die TTS-Engine verwendet automatisch Annas Stimme für den ersten Dialog und Bens Stimme für den zweiten.

### 4.1 Regelbasierte Sprechererkennung
- **Anführungszeichen-Erkennung:** Unterstützung gängiger Formate (`„…“`, `»…«`, `“…”`, `"..."`).
- **Inquit-Formeln:** Analyse von Redebegleitsätzen (*fragte Anna*, *erwiderte Ben*, *rief sie*).
- **Codex-Abgleich:** Erkennung über Vornamen, Nachnamen und definierte Aliase aus dem Codex.
- **Pronomen-Auflösung (DE/EN):**
  - Bei Redebegleitsätzen mit Pronomen (z. B. *„Kommst du?“, fragte er.* oder *said she*) gleicht der Analyzer das Pronomen (*er / sie / he / she*) mit dem `gender`-Feld der zuvor erwähnten Figuren im Absatz ab.
  - Hinweis: Im Türkischen ist *„o“* geschlechtsneutral; hier greift der Sprecherwechsel-Kontext.
- **Kontext-Heuristik:** Bei schnellen Frage-Antwort-Schlagabtauschen ohne Redebegleitsatz wird anhand der zuvor aktiven Dialogpartner alterniert.
- **Erzähler-Trennung:** Trennung von gesprochenem Dialog und neutralem Erzähltext; nicht zugeordnete Abschnitte erhalten die Erzählerstimme.
- **Keine Willkür:** Bei unauflösbaren Mehrdeutigkeiten greift die neutrale Erzählerstimme.

### 4.2 Manuelle Überschreibung im Editor
- Autoren können Sprecher manuell per Rechtsklick / Inline-Tag zuweisen.
- Manuelle Zuweisungen haben strikten Vorrang vor allen automatischen Heuristiken.

---

## 5. Zentrale Datenverwaltung (Single Source of Truth)

**ALLE DATEN MÜSSEN ZENTRAL VERWALTET WERDEN!**

Verknüpfe die Vorlesefunktion nahtlos mit:
- Binder
- Figuren und Charakteren (`CharacterProfile`)
- Codex (`CodexEntry`)
- Inspector
- Szenen-Intelligenz
- Editor

Keine separaten Figurenlisten oder doppelten Datenspeicher erstellen. Änderungen an Figuren, Namen, Aliasen, Geschlecht oder Stimmzuordnungen müssen unmittelbar in allen relevanten Ansichten wirksam sein.

---

## 6. Technische Umsetzung & Architektur

Modulare Struktur über Rust-Backend und React-Frontend:

- **Rust-Backend (`src-tauri/`):**
  - `TtsEngine`: Asynchrone Sprachsynthese via `sherpa-onnx` mit Modell-Caching für aktive Stimmen im Hörspiel-Modus.
  - `VoiceManager`: Registry, Manifest, Download, Integritätsprüfung und Dateiverwaltung im AppData-Verzeichnis.
  - `PlaybackController`: Thread-sichere Audio-Wiedergabe (`rodio`/`cpal`), Pre-Buffering-Queue, Events für Satz-Start, Satz-Ende, Fehler und Pause.
- **Frontend (`src/`):**
  - `DialogueAnalyzer`: Segmentierung des Editorinhalts in `{ text, speakerId, range }`-Chunks inklusive Pronomen-Auflösung.
  - UI-Toolbar: Vorleseleiste mit Play/Pause/Stop, Geschwindigkeitsregler und Statusanzeige.
  - Tiptap-Erweiterung: Satzweises Highlighting über ProseMirror-Decorations und Auto-Scroll.
  - Codex & Steckbrief: Geschlechts-Auswahl (`female | male | diverse | unknown`), Stimmenauswahl, Stimmtest-Button.

Die TTS-Berechnung muss asynchron und speicherschonend erfolgen. Ein Abbruch laufender Synthesen beim Szenenwechsel oder Stop-Befehl muss sofort greifen.

---

## 7. Qualitätssicherung & Testfälle

- **Mehrsprachigkeit:** Korrekte Aussprache und Phonetik für Deutsch, Englisch und Türkisch.
- **Geschlechter-Fallback & Pronomen:** Korrekte Erkennung von *er/sie* und korrekte Fallback-Stimmenwahl bei nicht manuell konfigurierten Figuren.
- **Hörspiel-Modus:** Reibungsloser Stimmwechsel zwischen Erzähler und mehreren Figuren ohne Pausen oder Knacken.
- **Steuerung & Reaktivität:** Play, Pause, Fortsetzen, Stop und Satzsprünge reagieren verzögerungsfrei.
- **Szenenwechsel während Wiedergabe:** Sofortiger, sauberer Abbruch ohne Audioreste im Puffer.
- **Robustheit:** Saubere Fehlerbehandlung bei fehlenden oder beschädigten ONNX-Modellen.
- **Offline-Betrieb:** Vollständige Funktion ohne Internetverbindung (nach Download der Modelle).
- **Projektsicherheit:** Bestehende Projekte, Editor-Funktionen und zentrale Metadaten bleiben 100 % intakt und kompatibel.

---

## Wichtige Entwicklungsanweisung

1. Analysiere zuerst die vorhandene MiraNovel-Architektur.
2. Integriere das feste Feld `gender` (`female | male | diverse | unknown`) im `CharacterProfile`, im Codex und im Steckbrief-UI.
3. Prüfe die `sherpa-onnx`-Rust-API und verfügbare ONNX-Sprachmodelle (z. B. Piper/VITS für DE/EN/TR).
4. Implementiere die `TtsEngine`, `VoiceManager` und `PlaybackController` im Rust-Backend mit Tauri 2 Commands & Events.
5. Implementiere die Frontend-Vorleseleiste und das Tiptap-Satz-Highlighting.
6. Ergänze die Stimmenzuordnung im Figuren-Steckbrief (mit Geschlechterfilter und Stimmvorschau).
7. Implementiere den `DialogueAnalyzer` mit Pronomen- und Inquit-Auflösung.
8. Führe automatisierte Tests (Vitest & Cargo) für alle Komponenten durch.

**Endziel:** MiraNovel liest Romane offline in unterschiedlichen Sprachen vor. Der Erzähler und die einzelnen Charaktere besitzen individuelle Stimmen, sodass Dialoge automatisch wie ein professionelles Hörspiel wiedergegeben werden.
