# MiraNovel – GitHub Dictionary Distribution System

Implementiere eine native, plattformübergreifende Wörterbuch-Paketverwaltung für MiraNovel mit Rust, Tauri 2 und Svelte.

**Anforderungen:**

1. Integration unter **Werkzeuge → Wörterbuchverwaltung**, vollständig innerhalb des MiraNovel-Hauptfensters.
2. Ein konfigurierbares GitHub-Repository als Quelle für einen öffentlichen `catalog.json`-Sprachkatalog.
3. Wörterbuchpakete werden als ZIP-Dateien über GitHub Releases bereitgestellt.
4. Benutzer können verfügbare Sprachen mit einem Klick installieren, aktualisieren oder entfernen.
5. Rust lädt die Pakete herunter, kontrolliert SHA-256, prüft die SQLite-Datenbank und installiert sie sicher im plattformspezifischen AppData-Verzeichnis.
6. Unterstützte Ausgangssprachen: `de`, `en`, `tr`. Weitere Sprachen müssen ohne Codeänderungen im Katalog ergänzt werden können.
7. Sprachpakete enthalten optional SQLite-Synonymdatenbanken und Hunspell-Dateien (`.dic`, `.aff`).
8. Bereits installierte Wörterbücher funktionieren vollständig offline.
9. Benutzerdefinierte Wörter und Synonyme werden getrennt von den heruntergeladenen Daten gespeichert und bei Updates erhalten.
10. Der Dictionary Manager zeigt Installationsstatus, Downloadfortschritt, Version, Dateigröße und Lizenzinformationen.
11. Fehlerhafte Downloads dürfen funktionierende bestehende Datenbanken nicht beschädigen. Sichere temporäre Installation mit Rollback implementieren.
12. Ausschließlich vertrauenswürdige, konfigurierte Downloadquellen zulassen. ZIP-Path-Traversal verhindern.
13. Keine Python-Abhängigkeiten.
14. Bereits vorhandene Rust-Wörterbuchmodule und das `dilek_*.db`-Schema wiederverwenden, soweit kompatibel.
15. Bestehende MiraNovel-Funktionen nicht verändern oder beschädigen.

**Technologie:** Rust + Tauri 2 + Svelte + SQLite + reqwest.

**Ziel:** Eine vollständig integrierte und erweiterbare Online-Wörterbuchverwaltung für MiraNovel unter Windows, Linux und macOS.