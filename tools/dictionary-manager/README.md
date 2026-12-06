# MiraNovel Dictionary Manager (Windows)

## Start

Python 3 mit Tkinter installieren. Den Ordner entpacken und `Start-Dictionary-Manager.cmd` doppelklicken. Alternative: `py -3 dictionary_manager.py`.

Die Oberfläche schreibt SQLite-Datenbanken im selben Schema wie das zuvor gelieferte Dictionary Toolkit: `metadata`, `synsets`, `terms`.

## Formate

- CSV: Kopfzeile `word,synonym,group_id` (group_id optional).
- TSV: identisch mit Tabulator als Trenner.
- JSON: Array von Objekten, z. B. `[{"word":"güzel","synonyms":["hoş","alımlı"],"group_id":"1"}]`, oder `{"entries":[...]}`.
- TXT: `wort;synonym1,synonym2` je Zeile.
- HTML-Tabelle: **eine einzelne** HTML-Seite mit einer Tabelle, deren erste Spalte das Wort und zweite Spalte kommaseparierte Synonyme enthält. Kein Crawling, keine Pagination, keine Site-spezifischen Extraktionsregeln.
- HTTPS-URL: lädt **nur die angegebene URL** bis max. 8 MB; Format manuell auswählen.

Nicht unterstützt: MySQL-SQL-Dumps in dieser Oberfläche (für OpenThesaurus den bisherigen `import_dictionary.py` mit `--format openthesaurus` nutzen), PDF-Extraktion, Browser-JavaScript, Login-geschützte Daten, Website-Crawling.

## Rechtliches und Sicherheit

Nur eigene, frei lizenzierte oder explizit genehmigte Datenquellen verwenden. Die Bestätigung in der Oberfläche ersetzt keine Rechteklärung. Die Funktion umgeht keine technischen Schutzmaßnahmen. URLs nur aus vertrauenswürdigen Quellen laden. Keine vorhandene `dilek_*.db` ohne Backup überschreiben.

## Integration

Speichere z. B. nach `D:\MiraSystems\MiraNovel\src-tauri\resources\dict\tr\dilek_tr.db`.

Für produktive Nutzung muss MiraNovel die Datenbank per Rust öffnen; das reine Kopieren aktiviert noch keine UI-Synonymsuche. `languages.json` entsprechend ergänzen.
