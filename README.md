# MiraNovel

**Deutsch** | [English](README.en.md) | [Türkçe](README.tr.md)

MiraNovel ist eine Desktop-App zum Schreiben, Planen und Überarbeiten von Romanen und anderen langen Manuskripten. Manuskripte, Figuren und Recherche bleiben in einem lokalen Projekt zusammen. Für optionale KI-Funktionen kannst du einen lokalen oder einen externen Anbieter konfigurieren.

## Was du mit MiraNovel machen kannst

- **Manuskript organisieren.** Ordne Kapitel, Szenen und Notizen per Drag-and-drop im Binder. Wechsle zwischen Editor, Korkwand und Gliederung oder durchsuche das gesamte Projekt.
- **Konzentriert schreiben.** Nutze Schreibmaschinenmodus, Fokusansicht und geteilten Editor. Mit Schreibzielen und Statistiken behältst du deinen Fortschritt im Blick.
- **Figuren und Handlung planen.** Pflege Profile für Figuren und Schauplätze, erfasse Beziehungen und Ereignisse im Atlas und halte Quellen im Recherchebereich fest.
- **Texte überarbeiten.** Nutze die lokale Rechtschreib- und Stilprüfung, das Autorenwörterbuch und die Vorlesefunktion. Vergleiche frühere Fassungen einer Szene mit Snapshots.
- **Projekte sichern und übernehmen.** Speichere Projekte als `.miranovel`-Dateien, richte automatische Sicherungen ein oder importiere ein bestehendes Scrivener-Projekt.
- **Manuskripte weitergeben.** Exportiere als DOCX, EPUB 3, Markdown oder RTF. Für den Buchsatz stehen eine Druckvorschau und PDF-Ausgabe mit Typst zur Verfügung. Für Testleser gibt es einen eigenen Export.

## Erste Schritte

Starte MiraNovel und lege ein neues Projekt an, öffne eine vorhandene `.miranovel`-Datei oder importiere ein Scrivener-Projekt. Lege im Binder deine ersten Kapitel und Szenen an. Über die Exportvorschau kannst du auswählen, welche Teile des Manuskripts ausgegeben werden.

## Aus dem Quellcode starten

Du brauchst Git, Node.js (20.19+ innerhalb der 20er-Reihe oder ab 22.12), Rust mit Cargo und die [Tauri-Systemabhängigkeiten für dein Betriebssystem](https://v2.tauri.app/start/prerequisites/).

```bash
git clone https://github.com/MiraSystem/MiraNovel.git
cd MiraNovel
npm ci
npm run tauri dev
```

Für PDF-Exporte muss die Typst-Kommandozeile verfügbar sein. Falls sie im Paket fehlt, installiere Typst und stelle sicher, dass `typst` im `PATH` liegt.

Der Desktop-Build wird mit `npm run tauri build` erstellt. Für ein signiertes Windows-Paket muss in der [Tauri-Konfiguration](src-tauri/tauri.conf.json) ein eigenes Codesignaturzertifikat hinterlegt werden.

## Entwicklung

Die Oberfläche liegt in [`src/`](src/) und nutzt React, TypeScript, Vite, Tailwind CSS und Tiptap. Die Desktop-Anbindung und die lokale Verarbeitung liegen in [`src-tauri/`](src-tauri/) und nutzen Tauri 2, Rust und SQLite.

```bash
npm test
npm run build
cd src-tauri
cargo fmt --check
cargo clippy -- -D warnings
cargo test
```

Fehlerberichte und Vorschläge kannst du über die [GitHub-Issues](https://github.com/MiraSystem/MiraNovel/issues) einreichen.

## Lizenz und geschäftliche Nutzung

- **Kostenlos** ist die private, nichtkommerzielle Nutzung. Wenn du eigene literarische Werke in eigener Verantwortung schreibst, kannst du sie auch veröffentlichen und verkaufen, ohne eine Geschäftslizenz zu erwerben.
- **Eine einmalige Lizenzgebühr** gilt für den geschäftlichen Einsatz, etwa im Unternehmen, im Verlag oder für Kundenaufträge. Die Lizenzbedingungen erläutern die Ausnahmen für bestimmte Einrichtungen. Die Geschäftslizenz gilt pro Unternehmen oder selbstständiger Person. Bei Unternehmen deckt sie die Mitarbeitenden für ihre Arbeit für dieses Unternehmen ab. Es gibt keine laufenden Abonnementgebühren.
- **Preis auf Anfrage.** Frag über [GitHub Issues](https://github.com/MiraSystem/MiraNovel/issues) nach einem Angebot für die Geschäftslizenz.

Die [Lizenzbedingungen](LICENSE) gelten für neue MiraNovel-eigene Änderungen. Bereits unter der [MIT-Lizenz](licenses/MIT.txt) veröffentlichter Code darf weiterhin unter der MIT-Lizenz genutzt werden, auch geschäftlich. Für mitgelieferte Wörterbücher und andere Drittkomponenten gelten deren jeweilige Lizenzen.
