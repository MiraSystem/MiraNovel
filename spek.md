Du bist ein erfahrener Rust- und Tauri-2-Entwickler. Ich habe eine bestehende Tauri-2-App namens "MiraNovel". Dort soll Offline-Text-to-Speech als eigenständiges, sauber gekapseltes Modul eingebaut werden.

## Wichtig: Vorgehen
1. Analysiere zuerst die bestehende Projektstruktur von MiraNovel (ich gebe dir den Code oder die Ordnerstruktur). Schreib noch keinen Code, bevor du sie verstanden hast.
2. Schlag dann vor, wo das Modul hingehört und wie es sich an die vorhandene Architektur anpasst (Benennung, Fehlerbehandlung, State-Management, Frontend-Framework).
3. Das Modul soll möglichst wenig bestehenden Code anfassen. Ideal ist ein eigener Rust-Ordner `src-tauri/src/tts/` plus ein eigener Frontend-Ordner, verbunden über ein, zwei Zeilen in `lib.rs`.
4. Wenn eine meiner Annahmen falsch oder veraltet ist, sag es direkt und schlag eine bessere Lösung vor.

## Ziel
- Vollständig offline vorlesen, in Deutsch, Englisch und Türkisch.
- Menschliche, neutrale Stimme, nicht roboterhaft.
- Plattformen: Windows, macOS, Linux.

## Technischer Ansatz
1. Primäre Engine: Piper-TTS-Modelle (ONNX) im Rust-Backend, z. B. über `piper-rs`. Prüf die aktuelle Version und API auf crates.io/docs.rs und schlag eine bessere Alternative vor, falls es eine gibt.
2. Stimmen (Hugging Face, rhasspy/piper-voices, jeweils .onnx + .onnx.json):
   - Deutsch: de_DE-thorsten-high
   - Englisch: en_US-lessac-high
   - Türkisch: tr_TR-fettah-medium
3. Fallback für Türkisch: Ist eine gute Systemstimme installiert (macOS "Yelda", Windows "Tolga"), wird `tauri-plugin-tts` verwendet, sonst Piper. Das soll pro Sprache in den Einstellungen wählbar sein.

## Modul-Anforderungen (Backend)
- Ein klares öffentliches Interface des Moduls, z. B. `tts::init()` als Tauri-Plugin oder als Setup-Funktion. Erklär, was hier sinnvoller ist: ein eigenes Tauri-Plugin oder ein internes Modul.
- Commands: `tts_speak(text, lang)`, `tts_pause()`, `tts_resume()`, `tts_stop()`, `tts_set_rate(rate)`, `tts_get_voices()`, `tts_download_voice(lang)`.
- Modelle werden erst beim ersten Gebrauch geladen und im `tauri::State` gecacht.
- Nur das deutsche Modell wird über `bundle.resources` mitgeliefert. Englisch und Türkisch werden beim ersten Gebrauch einmal in den App-Data-Ordner heruntergeladen, mit Fortschritts-Events. Danach läuft alles offline.
- Die Synthese läuft nicht auf dem Main-Thread. Wiedergabe mit `rodio`. Ein neuer Aufruf bricht die laufende Ausgabe ab.
- Fehlerbehandlung mit thiserror, keine `unwrap()`s. Tauri-2-Capabilities korrekt setzen.

## Vorlese-Funktionen für MiraNovel
- Ein ganzes Kapitel vorlesen: Text in Sätze aufteilen, satzweise synthetisieren und streamen, den nächsten Satz schon vorberechnen, damit es keine Pausen gibt.
- Events ans Frontend (`tts://sentence-start` mit Satzindex/Textposition, `tts://finished`, `tts://error`), damit der aktuelle Satz im Text hervorgehoben und mitgescrollt werden kann.
- Pause/Fortsetzen, Geschwindigkeit, Springen zum vorherigen/nächsten Satz.
- Vorleseposition pro Buch/Kapitel merken und wieder aufnehmen.
- Die Sprache wird automatisch aus den Buch-Metadaten erkannt, kann aber manuell überschrieben werden.

## Was ich von dir haben will
1. Die Analyse der MiraNovel-Struktur und einen Integrationsplan (erst den Plan, dann den Code).
2. Die Änderungen an `Cargo.toml` und `tauri.conf.json`.
3. Den kompletten Rust-Code des Moduls plus die minimale Einbindung in `lib.rs`.
4. Einen Frontend-Wrapper im Stil des bestehenden Frontends (Typen, Commands, Event-Listener) und eine einfache Player-Leiste als Komponente.
5. Build-Hinweise pro Plattform (ONNX Runtime, espeak-ng: wird es gebraucht und wie wird es gebündelt?).
6. Einen Abschnitt zu Lizenzen (espeak-ng, Piper, die einzelnen Stimmmodelle) und was das für eine kommerzielle Closed-Source-App bedeutet, mit Alternativen ohne GPL.
7. Eine ehrliche Einschätzung der Grenzen: Qualität der türkischen Stimme, zusätzliche App-Größe, Performance auf schwachen Rechnern.

Hier ist die aktuelle Projektstruktur / der relevante Code von MiraNovel:
[HIER EINFÜGEN: Ordnerstruktur (z. B. Ausgabe von `tree -L 3 -I node_modules`), Cargo.toml, tauri.conf.json, src-tauri/src/lib.rs und ggf. die Komponente, die den Kapiteltext anzeigt]