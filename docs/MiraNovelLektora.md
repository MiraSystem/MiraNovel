# MiraNovel – Gemini-Masterplan: Lektorat 2.0 (Rust + Tauri 2 + zspell)

**Stand:** 26. Oktober 2026  
**Ziel:** Vollständige, lokale Lektoratsintegration ohne KI  
**Referenz:** Hochgeladenes Modulgerüst „Rust-Dateien für MiraNovel Lektorat (Phase 1 – Modulgerüst und Lizenz)“; vollständiger Ursprungstext im Anhang A.  
**Zielumgebung:** MiraNovel, Rust, Tauri 2, React/TypeScript, TipTap/ProseMirror, Windows/Linux/macOS.  
**Status dieses Dokuments:** Implementierungsauftrag, **nicht** Nachweis einer bereits ausgeführten Implementierung.

---

## 0. Arbeitsauftrag an Gemini – verbindlich

Du bist Senior Rust/Tauri-/Frontend-Entwickler für MiraNovel. Setze das vorliegende Lektorat 2.0 tatsächlich im bestehenden Repository um. Prüfe **vor** Änderungen die reale Dateistruktur, Cargo-Workspaces, vorhandene Commands, Lizenzverwaltung, Codecs, Projekt-I/O, TipTap-Extensions und Tests. Der Code im Anhang A ist ein **historischer Entwurf mit Stubs und teils beim Export beschädigter Markdown-Darstellung** – niemals ungeprüft als compilierbaren Quellcode kopieren. Migrations- und Integrationsentscheidungen anhand des aktuellen Repositories treffen und begründen. Keine Parallelstruktur, keine Duplikatdatenbank, keine Funktionsregression, keine Datenlöschung.

Wenn der bestehende Lektorat-Code bereits teilweise produktiv arbeitet, erhalte funktionierendes Verhalten. Implementiere kleine überprüfbare Schritte mit Tests nach jeder Phase. Dokumentiere die Änderungen, die Testergebnisse und nicht implementierte Teile ehrlich. Stoppe vor destruktiven Datenmigrationen oder Lizenz-/Protokolländerungen, die nicht rückwärtskompatibel sind, und lege dafür eine konkrete Freigabevorlage vor; normale reversible Änderungen sollen nach der Repository-Analyse ausgeführt werden.

**Unverrückbare Entscheidungen**

- Kein KI-Dienst, keine Cloud-Prüfung und kein Upload von Manuskripttext.
- **zspell** ist die primäre Rust-Rechtschreib-Engine; ihre API und Wörterbuchunterstützung müssen anhand der tatsächlich aufgelösten Version geprüft werden.
- Eigene **deterministische** Grammatik-, Zeichensetzungs-, Stil- und Wiederholungsregeln in Rust. Komplexe Grammatik nicht als gelöst ausgeben, wenn nur einfache Regeln vorliegen.
- Atlas-/Codex-Namen über zentrale Referenzen abfragen, nicht kopieren.
- Ein vollständiges `.miranovel`-Projekt einschließlich privater Lektorat-Einstellungen und projektbezogener Ausnahmen muss verlustfrei speicher- und lesbar bleiben.
- Vorhandene `lektorat_*`-Commands und ihre JSON-Verträge rückwärtskompatibel erhalten, soweit möglich.
- `cargo check`, Rust-Tests, Frontend-Tests und echte Integrationstests müssen den Implementierungsfortschritt belegen.
- Keine Test-Platzhalter, die fälschlich `Ok`, `success` oder `EngineState::Ok` melden.

## 1. Ist-Zustand aus dem hochgeladenen Rust-Gerüst

Der beigefügte Quelltext definiert eine mögliche Crate `src-tauri/crates/miranovel-lektorat`, Cargo-Feature `lektorat`, `LektoratState`, `FeatureRegistry`, Lizenz-/Feature-Guards, Fehlercodes, `AnalyzeRequest`, `AnalyzeResponse`, `Issue`, Wörterbuch-, Ignorier-, Engine-, Sprachpaket-, Einstellungs- und Analyse-Commands.

**Im Anhang tatsächlich nur vorgesehen oder als Stub ausgeführt:**

- `lektorat_analyze` liefert eine leere Issue-Liste und behauptet `spell: Ok`, ohne zspell auszuführen.
- `lektorat_cancel` quittiert ohne tatsächliche Auftragsverwaltung.
- `lektorat_dict_add/remove/list` und `lektorat_ignore_add/remove/list` persistieren nichts.
- `lektorat_packs_list` gibt eine leere Liste zurück.
- `lektorat_settings_get/set` verwenden leere JSON-Daten und speichern nichts.
- `lektorat_activate_license` weist alles als ungültig ab; `deactivate` meldet Erfolg ohne tatsächliche Deaktivierung.
- `lektorat_engine_install/remove/status` modellieren eine noch nicht implementierte Grammatikengine.
- Der vorgeschlagene Guard-Test prüft lediglich die Feature-Namen, nicht die tatsächliche Zugriffssperre.
- `FeatureRegistry` wird als Trait lokal definiert, aber eine echte Brücke zum Kern fehlt.
- In der dargestellten Vorlage sind einzelne Rust-Typen durch Markdown-/HTML-Entitäten beschädigt; das ist kein zuverlässig compilierbarer Quelltext.

### Pflichtkorrekturen am Entwurf

1. **Tauri:** Die `invoke_handler(tauri::generate_handler![...])`-Aufrufe der App dürfen nicht durch einen zweiten Registrierer überschrieben werden. Exponiere die Command-Funktionen der Crate und registriere **einen einzigen** gemeinsamen Handler im zentralen Tauri-App-Builder; untersuche das vorhandene Register-Schema. Ein generisches `register(builder)` ist nur zulässig, wenn es mit diesem Schema kompatibel ist.
2. **Abhängigkeitsrichtung:** Eine Unter-Crate darf nicht direkt von der Haupt-App-Crate abhängen, während die App die Unter-Crate importiert. Stelle eine reine `FeatureAuthorizer`- oder `FeatureRegistry`-Schnittstelle bereit; Implementierung wird durch App beim Start injiziert.
3. **Status:** `EngineState::Ok` nur nach realem erfolgreichen Laden/Prüfen des Sprachpakets. Nicht installierte Regeln melden `not_installed` bzw. `disabled`.
4. **Lizenz:** `lektorat.pro` ist ein Bündel, keine Ersatzprüfung für `lektorat.spellcheck`, `lektorat.grammar`, `lektorat.style`. Status muss die **effektiven Einzelrechte** melden, keine pauschalen Werte.
5. **Fehler:** Keine `expect()` auf vergifteten Locks im Command-Request-Pfad; Fehler deterministisch serialisieren und protokollieren, ohne Manuskripttext zu loggen.
6. **Tests:** `protected_commands()` für Integrationstests tatsächlich exportieren (`pub` oder geeigneter Testzugriff), oder Tests als Unit-Tests am passenden Ort anlegen. Prüfe wirkliche Command-Antworten.
7. **Locking:** Lese-/Schreibsperren über Traits und State minimieren, keine `RwLock`-Guards über `await` halten. CPU-lastige Prüfung in geeigneten Blocking-Workern ausführen.
8. **API-Positionen:** `Issue.start/end` haben im alten Entwurf keine definierte Einheit. Stelle eindeutig spezifizierte ProseMirror-/UTF-16-konforme Positionen und/oder Byteoffsets bereit; niemals implizit mischen.
9. **Lizenz-Commands:** Nicht „Erfolg“ melden, falls gar nichts geändert wurde; vorhandene sichere Lizenzimplementierung verbinden.
10. **Cargo:** Bestehende Workspace-/Feature-Konfiguration nicht blind ersetzen; `default = ["lektorat"]` nur setzen, wenn es zum Produktkonzept passt.

## 2. Architekturentscheidung und Modulstruktur

Untersuche, ob `src-tauri/src/core/lektorat/` bereits reale Funktionen hat. Wähle **eine** der Varianten:

- **Variante A:** Bestehende `core/lektorat`-Implementierung bleibt der eine Service; zspell-Module werden dort ergänzt.
- **Variante B:** Vorhandenes Lektorat wird kontrolliert in `crates/miranovel-lektorat/` migriert; zentraler App-Adapter behält die Command- und State-Verträge.

Bevorzuge eine unabhängige Crate bei klarer Abhängigkeitsrichtung und ohne große API-Brüche. Das folgende Soll-Modell ist flexibel, **nicht** zusätzlich zum vorhandenen Code zu duplizieren:

```text
src-tauri/
├── Cargo.toml                         # Workspace, Feature, Abhängigkeitsintegration
├── src/lib.rs                         # einziger Tauri invoke_handler, AppState-Brücke
└── crates/miranovel-lektorat/
    ├── Cargo.toml
    ├── src/
    │   ├── lib.rs
    │   ├── api_types.rs               # Versionierte Request-/Response-Verträge
    │   ├── error.rs
    │   ├── state.rs
    │   ├── features.rs                 # abstrakte Authorizer-Schnittstelle
    │   ├── commands/                  # bestehende lektorat_*-Kommandos
    │   ├── engine/
    │   │   ├── analyzer.rs            # Orchestrierung, Budget, Aggregation
    │   │   ├── spelling.rs            # zspell-Aufruf und Provider
    │   │   ├── grammar.rs             # einfache nachweisbare Regeln
    │   │   ├── punctuation.rs
    │   │   ├── repetition.rs
    │   │   ├── style.rs
    │   │   ├── tokenizer.rs
    │   │   └── cancellation.rs
    │   ├── dictionary/
    │   │   ├── zspell_provider.rs
    │   │   ├── pack_loader.rs
    │   │   ├── personal.rs
    │   │   ├── ignores.rs
    │   │   └── manifest.rs
    │   ├── offsets/
    │   │   ├── mapping.rs
    │   │   └── unicode.rs
    │   ├── atlas/
    │   │   └── lexicon_adapter.rs     # lesende Kern-Schnittstelle
    │   ├── licensing/
    │   │   └── authorizer.rs
    │   └── persistence/
    │       └── settings_repository.rs
    └── tests/                         # fixture-basierte E2E/Integrationstests
```

Die zentrale Datenquelle für Personen und Orte bleibt Atlas/Codex. Der Lektorat-Service erhält nur einen `LexiconProvider` bzw. vorab gebildeten Snapshot der zulässigen Eigennamen, ohne diese eigenständig dauerhaft abzuspeichern.

## 3. API-Vertrag und Datenmodelle

Aus `api_types.rs` beibehalten: `AnalyzeRequest {request_id, document_id, blocks, language, checks}`, `AnalyzeBlock {block_id, version, text}`, `AnalyzeResponse {request_id, issues, engines}`, `Issue`, `Suggestion`, `EngineStates`, `EngineState`, `IssueCategory`, `Severity`, `IssueSource`.

Verfeinere rückwärtskompatibel:

```rust
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeBlock {
    pub block_id: String,
    pub version: u64,
    pub text: String, // nur sichtbarer Text eines konkreten Editorblocks
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TextRange {
    pub start_utf16: u32, // innerhalb genau dieses Blocks
    pub end_utf16: u32,   // exklusives Ende
}
```

`Issue.start`/`end` aus Altverträgen nicht stillschweigend uminterpretieren. Falls bestehende Clients ProseMirror-Offsets erwarten, Adapter + `offset_unit` oder neue `range`-Felder einführen. JSON-Namen über TS-Typen automatisch prüfen; neue Felder mit `serde(default)` migrationssicher gestalten. Ein Tiptap-Editor mit Marks, Inline-Nodes, Emojis und Zeilenumbrüchen muss korrekte Offsets erhalten. Issue-ID stabil, `fingerprint` aus Regel-ID, Dokument-ID, Block und Kontext, ohne private Volltexte in Logs oder persistentem Fingerprint abzulegen.

`IssueSource` erweitern um `Zspell`, `RuleEngine`, `Atlas` und `LegacyLanguageTool` nur für Rückwärtskompatibilität; nicht vorgeben, LanguageTool zu nutzen, solange keine aktive Integration existiert.

Fehlerantwort: `{ code: "PACK_INCOMPLETE", message: "..." }`; fehlende Wörterbücher, falsche Signaturen, Zugriffsfehler, Stale-Resultate, Cancellation und fehlende Lizenzen unterscheiden.

## 4. zspell-Rechtschreibengine

1. `zspell` in Cargo integrieren; offizielle API der aufgelösten Version (`DictBuilder`, `check_word`, `check_indices`) in der lokalen Cargo-Dokumentation und Compiler prüfen.
2. `.aff`/`.dic` paarweise und typgerecht lesen; nicht voraussetzen, dass jede Hunspell-Erweiterung unterstützt wird.
3. Load-on-demand + Cache je `language + pack_version`; notwendige Parallelitäts- und Send/Sync-Eigenschaften messen und an Crate-API anpassen.
4. Bei unbekanntem Wort vollständige Fundstelle, Sprache, Regel-ID `spelling.unknown_word` und optional verfügbare verlässliche Vorschläge ausgeben; keine experimentelle Vorschlags-API ohne Tests verwenden.
5. Eigene Namen / Projektlexikon / Benutzerwörterbuch vor Ausgabe eines Fehlers berücksichtigen.
6. Tokenizer: typografische Apostrophe, Bindestriche, deutsche Komposita, türkisches `ı`/`İ`, Zahlen, URLs, E-Mail, Markdown-/Codeblöcke, bewusste Sprachwechsel testen.
7. Schriftsprachvariante `de-DE`, `de-AT`, `de-CH`, `en-US`, `en-GB`, `tr-TR` im Modell nicht auf willkürliche Pakete zusammenlegen; zunächst de-DE/en-US/tr-TR liefern.
8. Erwartete Grenzen dokumentieren: zspell ist primär Rechtschreibung, keine vollständige Grammatik-/Stilanalyse.

## 5. Wörterbuchpakete und Installation

Manifestschema mit `pack_id`, `language`, `version`, `aff_path`, `dic_path`, `sha256`, `source`, `license`, `status`, `installed_at`, optional `signature`. Dateipfade aus Manifest nach Canonicalization auf zulässigen Installationsbereich einschränken; gegen Traversal, Symlinks und übergroße Pakete schützen. Den Nutzer über Quelle/Lizenz informieren. SHA-256 ist Integrität, **keine** Authentifizierung; kryptografische Paket-Signatur nur prüfen, falls vertrauenswürdige Schlüssel/Payload vorhanden sind. Fehlende Signatur nicht als „geprüft“ darstellen.

`lektorat_packs_list`: echte installierte/verfügbare Packs und Fehlerzustände; `engine_install/remove/status` bestehenden Vertrags analysieren: diese Commands waren für Grammatik-Engine reserviert. Sprachpaketinstallation über kompatible vorhandene Pack-Commands oder neue explizite Pack-Commands; keinesfalls Grammatik-Engine-Installation stillschweigend in zspell-Pack-Installation umdeuten. Keine stillen Netzwerkdownloads, keine Installation in Benutzerprojekte.

## 6. Persönliches Wörterbuch & Ignorierlisten

Scopes: global, projektbezogen, optional dokumentbezogen. Benutzerwörter (`word`, `language`, `scope`, `created_at`) normalisiert, aber ursprüngliche Schreibweise und Sprache erhalten; Unicode-Normalisierung konsistent. Projektbezogene Wörter und ignorierte Issue-Fingerprints über ProjectIo im `.miranovel`-Arbeitszustand versioniert speichern. Globale Benutzereinträge in App-Data, nicht im Programmordner. Atomare Schreibvorgänge mit Backup und Tests für Wiederöffnen; bei aktivem Containerformat die vorhandene Persistenzschicht verwenden.

Alle `lektorat_dict_*`- und `lektorat_ignore_*`-Commands müssen **tatsächliche** Datenänderungen ausführen, mit Fehlern statt Fake-Ok und Invalidierungs-Events für laufende Analysen. Ignore-Once bleibt in der Sitzung; Ignore-Permanent persistiert nur im gewählten Scope.

## 7. Lizenzierung und FeatureRegistry

Bestehende Offline-Lizenzprüfung verwenden; keine zweite Hardware-ID- oder Lizenzdatenbank. Berechtigungen `lektorat.spellcheck`, `lektorat.grammar`, `lektorat.style` einzeln aus realer Registry auswerten. Bundle `lektorat.pro` kann abgeleitet sein, ersetzt aber nicht die Einzelprüfung. `lektorat_analyze` guardet **jede angeforderte** aktivierte Prüfung; ohne Lizenz weder stille leere Issues noch fälschlicher `ok`-Status. Nicht angeforderte Checks dürfen unter passenden Bedingungen `disabled` melden. Fehlercode `FEATURE_NOT_LICENSED` in Rust und TS sicher abbilden. Statusmeldungen zur Lizenz nur aus der echten Quelle ableiten. Guard-Test umfasst alle Befehle und Tauri-Aufrufe, nicht nur die statische Liste.

## 8. Regelbasierte Grammatik und Zeichensetzung ohne KI

Regelengine mit `Rule`-ID, Sprache, Scope, Schweregrad, Detektor, Begründung, ggf. Ersatzvorschlag. Implementiere anfangs nachweisbare Regeln:

- Mehrfach-Leerzeichen und unerwünschte Leerzeichen vor Satzzeichen;
- Wiederholte Satzzeichen in normalem Fließtext unter Berücksichtigung von Ausnahmen;
- Unmittelbar doppelte Wörter (Unicode-/Großschreibungs-tauglich);
- Satzbeginn nach eindeutigem Satzende klein geschrieben (nur vorsichtige Warnung, wegen Eigennamen und Dialog);
- Einfache typografische Dialog-/Anführungszeichen-Prüfung je Sprache;
- Häufige `das/dass`-Kandidaten nur mit zuverlässiger Kontextregel; ansonsten als unsichere Hinweise markieren oder Regel deaktivieren.

**Nicht behaupten**, komplexe Kasus-, Kongruenz- oder türkische Morphologie seien damit generell gelöst. Jede Regel benötigt positive/negative Fixtures, konfigurierbare Schwelle, Abschaltmöglichkeit und geringe False-Positive-Quote. `grammar` und `punctuation` kategorisch unterscheiden, aber Feature-Gates kompatibel halten.

## 9. Stil, Wiederholung und Roman-Lektorat

Stilregeln: Satzlängen, absatz- und fensterbezogene Wiederholung, wiederholte Satzanfänge, konfigurierbare Füllwortlisten, häufige Adverbien, Passiv-Kandidaten (nur wenn regelbasiert belegbar), statistische Wortverteilung, Dialoganteil, Lesbarkeitsmaße mit methodischer Einschränkung. Stilhinweise dürfen literarische Stilmittel nicht als objektive Fehler kennzeichnen; getrennte Schwellen je Sprache, Genre und Benutzerprofil.

Atlas: Figuren-/Ortsnamen und Aliase als gültige Eigennamen; Namensvarianten als Vorschlag; Szenen-IDs/POV/Schauplatz/Timeline nur über zentrale Metadaten. Kontinuitätsprüfung nur für explizite Fakten, keine semantische AI-Inferenz. Weitere Kontinuitäts-Engine außerhalb der Rechtschreibung klar separieren und nicht in `spelling` einmischen.

## 10. Frontend / TipTap / Inspector

- Eine TipTap-/ProseMirror-Decoration-Extension; keine HTML-Veränderung der gespeicherten Manuskriptinhalte.
- Debounce etwa 300–500 ms, keine erneute Vollprojektanalyse je Tastendruck.
- `requestId`, `documentId`, `blockId`, `blockVersion` sowie Editor-Revision bis zur Anzeige validieren; alte Antworten ignorieren.
- Überlappende Issues priorisieren oder in einer konsistenten UI stapeln; Markierungen dürfen Cursor, Undo/Redo, IME und Composition Events nicht stören.
- Rechtschreibung rote Wellenlinie, Grammatik z. B. blau, Stil dezenter Hinweis, barrierefreie alternative Liste im Inspector; Themes und Icon-Sets respektieren.
- Kontextmenü: Wort akzeptieren, global/projektbezogen hinzufügen, einmal/dauerhaft ignorieren, optional verifizierten Vorschlag übernehmen. Korrekturen nur nach Benutzeraktion und mit Undo-Unterstützung.
- Checks konfigurierbar: Szene, Kapitel, gesamtes Projekt; Fortschritt, Cancel, Offline-Anzeige, aktive Sprache und Wörterbuchstatus.
- UTF-8-Byteoffsets von Rust auf UTF-16-Zeichenpositionen und ProseMirror-Dokumentpositionen **mit Test-Fixtures** mappen; niemals Byteoffset als `from/to` benutzen.

## 11. Leistungsfähigkeit, Datenschutz, Sicherheit

- Keine UI-Blockierung: Worker/`spawn_blocking` nach Bedarf; begrenzte Parallelität; Dictionary-Cache; Reanalyse nur geänderter Blocks.
- CancellationToken oder äquivalentes echtes Cancellation-Verhalten; alte Versionen invalidieren, sobald Änderung eintrifft.
- Fehlerbehandlung für leere Texte, große Dateien, außergewöhnlich lange Tokens und defekte Wörterbücher.
- Kein Logging von Manuskripttext; Debug-Ausgaben anonymisieren, keine Cloud-Telemetrie.
- Offlinebetrieb muss ohne Netzwerk und ohne Java funktionieren.
- Sprachpakete vor Distribution auf Quell-/Wörterbuchlizenzen prüfen; Code- und Datenlizenz getrennt dokumentieren.
- CI für Linux, Windows und macOS, soweit vorhandene Infrastruktur reicht; keine unbelegten Cross-Plattform-Erfolgsmeldungen.

## 12. Implementierungsphasen mit messbaren Abnahmen

### Phase 0 – Repository-Audit und Baseline
**Arbeiten:** Versionen, Projektstruktur, Commands, Lizenzen, bestehende Frontend-Calls, Speicherformat, Workspace, Tests erfassen; aktueller Status als Baseline.  
**Abnahme:** Architekturkarte, Command-Matrix (Ist/Soll), betroffene Dateien und Datenmigrationsrisiken dokumentiert; bestehende Tests protokolliert.

### Phase 1 – Architektur, Build und Tauri-Registrierung
**Arbeiten:** vorhandene Module konsolidieren, Crate nur falls sinnvoll, einmaliger `invoke_handler`, `FeatureAuthorizer` ohne Zyklen, Fehler- und API-Typen, Feature-Flags; Stub-Erfolgsmeldungen verhindern.  
**Abnahme:** App kompiliert mit aktivem/deaktiviertem Feature; alte Commands funktionieren; unlizenzierter Aufruf liefert korrekten Fehler.

### Phase 2 – zspell und Deutsch
**Arbeiten:** Wörterbuch laden, de-DE Paket, echte Wort- und Blockprüfung, Tokenisierung, Cache, Fehlerpositionen.  
**Abnahme:** echte Fehlwörter erkannt; korrekte Wörter akzeptiert; deutsche Umlaute, `ß`, zusammengesetzte Wörter durch Fixture-Tests; fehlendes Paket meldet nicht `Ok`.

### Phase 3 – Sprachpakete und persönliche Daten
**Arbeiten:** en-US und tr-TR, Manifest-/Integritätsprüfung, globales/projektbezogenes Wörterbuch, Ignorierliste, Speicherung/Roundtrip.  
**Abnahme:** `.miranovel` schließen und erneut öffnen, alle projektspezifischen Einträge unverändert; Diktionsfehler nicht stillschweigend verschluckt.

### Phase 4 – Editorintegration
**Arbeiten:** Tiptap-Decoration, revisionssichere asynchrone Analyse, Unicode-Ranges, Inspector-Liste, Kontextmenü, Accessibility.  
**Abnahme:** `Ä`, `İ`, `ı`, Emoji, Inline-Marks, Zeilenumbrüche; Cursor- und Undo-Verhalten unverändert; falsche Versionen nicht dargestellt.

### Phase 5 – Grammatik, Interpunktion, Stil
**Arbeiten:** deterministische Regeln, positive und negative Tests, Schweregrade, Regel-/Feature-Verwaltung, UI-Filter.  
**Abnahme:** mindestens je ein funktionierender Test pro implementierter Regel mit Gegenbeispiel; keine pauschalen Qualitätsversprechen.

### Phase 6 – Atlas und Projektanalyse
**Arbeiten:** Eigennamens-Lexikon aus Atlas/Orten, Alias-Invalidierung, projektweite Prüfung und Kontinuitätsadapter.  
**Abnahme:** Umbenennung einer Figur propagiert ohne Duplikatspeicher; komplette Projektanalyse ist abbrechbar.

### Phase 7 – Hardening / Release-Gates
**Arbeiten:** Performance-Benchmark mit langem Manuskript, Fehler-/Crash-/Lizenz-/Migrationstests, Paketlizenzen, installerbezogene Prüfungen.  
**Abnahme:** definiertes Performancebudget bei Referenzhardware, dokumentierte Einschränkungen und grüne verfügbare CI-Checks.

## 13. Testmatrix und konkrete Befehle

**Rust:**

```bash
cd src-tauri
cargo fmt --all --check
cargo check --workspace
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo check --no-default-features
```

`cargo check --no-default-features` gilt für die tatsächlich relevante App-/Crate-Konfiguration; falls andere bestehende Features nötig sind, dokumentiere die passende Featurekombination statt Tests blind zu verändern. Für UI `pnpm install --frozen-lockfile`, `pnpm test` (falls vorhanden), `pnpm exec tsc --noEmit` und `pnpm build`; tatsächliche Paket-Skripte im Repository prüfen.

**Testszenarien:**

1. Lizenz gültig / ungültig / abgelaufen / Geräteabweichung / Feature entzogen.
2. Reale Command-Dispatch-Abfrage je geschütztem Command (nicht nur statischer Name).
3. Datenverlustfreiheit nach Projekt-Roundtrip, Crash und abgebrochener Migration.
4. Wörterbücher DE/EN/TR, fehlende `.aff`, defekte `.dic`, unpassende Version.
5. Unicode und korrekte TipTap-Marks/Offsets, Überschriften und Inline-Formatierungen.
6. Globale/projektbezogene/temporäre akzeptierte Wörter und Ignore-Fingerprints.
7. Gleichzeitige Requests, Cancel, stale response, Revisionswechsel, große Texte.
8. False-Positive-Gegenbeispiele: Eigennamen, Dialog, Zitat, Abkürzungen, literarische Wiederholungen.
9. Linux/Windows/macOS-Pfade, Datenspeicher, Pack-Installation und App-Signierung, falls verfügbar.
10. Keine Netzwerkverbindung beim Prüfen erforderlich; kein Manuskriptinhalt im Log.

## 14. Definition of Done

- Bestehende Commands vollständig registriert; kein zweiter Handler überschreibt den ersten.
- `lektorat_analyze` liefert **echte** zspell-Fundstellen statt unveränderter leerer Liste.
- Wörterbuch-, Ignore- und Settings-Commands haben echte persistente Wirkung.
- Revisions- und Unicode-sichere Anzeige im TipTap-Editor.
- Einzelne Lizenz-Features werden korrekt geprüft.
- Kein Verlust von Figuren-/Ortsreferenzen oder Projekttext.
- Funktionsfähige Offline-Prüfung bei installiertem Wörterbuchpaket.
- Grammatik- und Stilregeln nur als implementiert markieren, wenn Tests und UI-Integration existieren.
- Alle ausgeführten Tests mit Befehl/Ergebnis dokumentiert, fehlende Tools explizit nennen.

## 15. Verlangtes Gemini-Ausgabeformat

Nach der Implementierung liefere in dieser Reihenfolge:

1. Kurzbericht des Repository-Audits: vorhandene Architektur, Konflikte und gewählte Integrationsvariante.
2. Tabelle mit geänderten/erstellten Dateien und Begründung.
3. Kompatibilitätsbericht der alten `lektorat_*`-API; falls neue Felder/Commands, genau dokumentieren.
4. Implementierte Features **getrennt** von geplanten/nicht umgesetzten Funktionen.
5. Testergebnisse mit tatsächlich gelaufenen Befehlen, Fehlermeldungen und Regressionen.
6. Manuelle Prüfschritte für MiraNovel/Tauri 2 unter `pnpm tauri dev`.
7. Lizenz-/Wörterbuchquellen und Distributionseinschränkungen.
8. Offene technische Risiken, nächste konkrete Aufgaben.

**Nicht erneut nur um Bestätigung allgemeiner Annahmen bitten**, wenn Repository-Dateien die Antwort liefern. Keine pauschalen „alles fertig“-Meldungen ohne lauffähigen Code und Tests. Bei fehlendem Workspace/Dateizugriff ehrlich berichten, was nicht geändert werden konnte.

---

# Anhang A – Hochgeladener Rust-Entwurf (unverändert als Referenz)

Dieser Originaltext ist als **Quellmaterial** enthalten. Er besteht aus beschriebenen Einzeldateien, Rust-Snippets und Markdown-/HTML-Escapes, **nicht** aus einer direkt lauffähigen Crate. Er ist für Abgleich und Migration gedacht; Gemini soll die korrigierten, tatsächlichen Dateien im Repository erzeugen und testen.

````text
Rust-Dateien für MiraNovel Lektorat (Phase 1 – Modulgerüst und Lizenz)

Ich erstelle hier das Grundgerüst der Rust-Crate miranovel-lektorat gemäß Plan. Wichtig: Der Plan verlangt, dass OpenCode vor jeder Änderung die betroffenen Dateien und geplanten Eingriffe auflistet und auf Freigabe wartet (Abschnitt 13). Ich liefere hier den Vorschlag für die Dateien der Phase 1 — noch ohne sie in ein bestehendes Projekt zu schreiben.



Vorab-Annahmen, die ich treffen musste (bitte bestätigen, bevor ich weitermache):



Workspace-Root liegt in src-tauri/ — die Crate kommt nach src-tauri/crates/miranovel-lektorat/.



Es existiert bereits ein AppState im Kern, an den die FeatureRegistry andockt. Ich definiere hier nur die Schnittstelle, die der Kern bereitstellen muss.



Das Cargo-Feature heißt lektorat (Default an), wie im Plan gefordert.



Jede Datei bleibt unter 250 Zeilen (MANDATORY CODE RULES) — deshalb splitte ich konsequent.



ts-rs wird noch nicht eingebunden (Phase-0-Entscheidung offen: ts-rs vs. specta).



Dateiübersicht (Phase 1, Vorschlag)

text

src-tauri/

├── Cargo.toml                                  # Workspace-Erweiterung

└── crates/

&#x20;   └── miranovel-lektorat/

&#x20;       ├── Cargo.toml

&#x20;       ├── src/

&#x20;       │   ├── lib.rs                          # register()

&#x20;       │   ├── error.rs                        # LektoratError + Codes

&#x20;       │   ├── state.rs                        # LektoratState (Engine-Handles etc.)

&#x20;       │   ├── guard.rs                        # require_feature()

&#x20;       │   ├── commands/

&#x20;       │   │   ├── mod.rs                      # Command-Registrierung

&#x20;       │   │   ├── status.rs                   # lektorat_get_status

&#x20;       │   │   ├── license.rs                  # activate/deactivate

&#x20;       │   │   ├── analyze.rs                  # lektorat_analyze (Stub)

&#x20;       │   │   ├── cancel.rs                   # lektorat_cancel (Stub)

&#x20;       │   │   ├── dict.rs                     # dict_add/remove/list (Stub)

&#x20;       │   │   ├── ignore.rs                   # ignore_add/remove/list (Stub)

&#x20;       │   │   ├── engine.rs                   # engine_install/remove/status (Stub)

&#x20;       │   │   ├── packs.rs                    # packs_list (Stub)

&#x20;       │   │   └── settings.rs                 # settings_get/set (Stub)

&#x20;       │   ├── api_types.rs                    # Request/Response/Issue/EngineState

&#x20;       │   └── features.rs                     # Hilfsfunktionen um FeatureRegistry

&#x20;       └── tests/

&#x20;           └── guard_commands.rs               # Test: alle Commands ohne Lizenz → FEATURE_NOT_LICENSED

src-tauri/Cargo.toml (Ausschnitt — Erweiterung)

toml

[workspace]

members = [

&#x20;   ".",

&#x20;   "crates/miranovel-lektorat",

]



[features]

default = ["lektorat"]

lektorat = ["dep:miranovel-lektorat"]



[dependencies]

miranovel-lektorat = { path = "crates/miranovel-lektorat", optional = true }

crates/miranovel-lektorat/Cargo.toml

toml

[package]

name = "miranovel-lektorat"

version = "0.1.0"

edition = "2021"

license = "proprietary"



[features]

default = []



[dependencies]

tauri = { version = "2", features = [] }

serde = { version = "1", features = ["derive"] }

serde_json = "1"

thiserror = "1"

src/lib.rs

rust

//! Einstiegspunkt der Lektorat-Crate.

//! Der Kern ruft ausschließlich \`register()\` auf.



mod api_types;

mod commands;

mod error;

mod features;

mod guard;

mod state;



pub use error::{LektoratError, LektoratErrorCode};

pub use state::LektoratState;



use tauri::Builder;



/// Registriert Commands, State und Events beim Tauri-Builder.

/// Ohne diesen Aufruf baut und läuft MiraNovel unverändert.

pub fn register\<R: tauri::Runtime>(builder: Builder\<R>) -> Builder\<R> {

&#x20;   let builder = builder

&#x20;       .manage(LektoratState::default())

&#x20;       .invoke_handler(tauri::generate_handler![

&#x20;           commands::status::lektorat_get_status,

&#x20;           commands::license::lektorat_activate_license,

&#x20;           commands::license::lektorat_deactivate_license,

&#x20;           commands::analyze::lektorat_analyze,

&#x20;           commands::cancel::lektorat_cancel,

&#x20;           commands::dict::lektorat_dict_add,

&#x20;           commands::dict::lektorat_dict_remove,

&#x20;           commands::dict::lektorat_dict_list,

&#x20;           commands::ignore::lektorat_ignore_add,

&#x20;           commands::ignore::lektorat_ignore_remove,

&#x20;           commands::ignore::lektorat_ignore_list,

&#x20;           commands::engine::lektorat_engine_install,

&#x20;           commands::engine::lektorat_engine_remove,

&#x20;           commands::engine::lektorat_engine_status,

&#x20;           commands::packs::lektorat_packs_list,

&#x20;           commands::settings::lektorat_settings_get,

&#x20;           commands::settings::lektorat_settings_set,

&#x20;       ]);



&#x20;   builder

}



/// Alle geschützten Commands mit ihrem benötigten Feature.

/// Wird vom Guard-Test in \`tests/guard_commands.rs\` benutzt.

pub(crate) fn protected_commands() -> &'static [(&'static str, &'static str)] {

&#x20;   &[

&#x20;       ("lektorat_analyze", "lektorat.spellcheck"), // Auflösung je nach \`checks\` erfolgt im Command

&#x20;       ("lektorat_dict_add", "lektorat.spellcheck"),

&#x20;       ("lektorat_dict_remove", "lektorat.spellcheck"),

&#x20;       ("lektorat_dict_list", "lektorat.spellcheck"),

&#x20;       ("lektorat_ignore_add", "lektorat.spellcheck"),

&#x20;       ("lektorat_ignore_remove", "lektorat.spellcheck"),

&#x20;       ("lektorat_ignore_list", "lektorat.spellcheck"),

&#x20;       ("lektorat_engine_install", "lektorat.grammar"),

&#x20;       ("lektorat_engine_remove", "lektorat.grammar"),

&#x20;       ("lektorat_engine_status", "lektorat.grammar"),

&#x20;   ]

}

src/error.rs

rust

use serde::Serialize;

use thiserror::Error;



\#[derive(Debug, Clone, Copy, Serialize)]

\#[serde(rename_all = "SCREAMING_SNAKE_CASE")]

pub enum LektoratErrorCode {

&#x20;   FeatureNotLicensed,

&#x20;   LicenseInvalid,

&#x20;   LicenseExpired,

&#x20;   LicenseDeviceMismatch,

&#x20;   EngineNotInstalled,

&#x20;   EngineUnavailable,

&#x20;   EngineTimeout,

&#x20;   LanguageNotSupported,

&#x20;   PackIncomplete,

&#x20;   PackageSignatureInvalid,

&#x20;   RequestCancelled,

&#x20;   Internal,

}



\#[derive(Debug, Error)]

pub enum LektoratError {

&#x20;   \#[error("feature not licensed: {0}")]

&#x20;   FeatureNotLicensed(String),

&#x20;   \#[error("license invalid")]

&#x20;   LicenseInvalid,

&#x20;   \#[error("license expired")]

&#x20;   LicenseExpired,

&#x20;   \#[error("license device mismatch")]

&#x20;   LicenseDeviceMismatch,

&#x20;   \#[error("engine not installed")]

&#x20;   EngineNotInstalled,

&#x20;   \#[error("engine unavailable")]

&#x20;   EngineUnavailable,

&#x20;   \#[error("engine timeout")]

&#x20;   EngineTimeout,

&#x20;   \#[error("language not supported: {0}")]

&#x20;   LanguageNotSupported(String),

&#x20;   \#[error("pack incomplete: {0}")]

&#x20;   PackIncomplete(String),

&#x20;   \#[error("package signature invalid")]

&#x20;   PackageSignatureInvalid,

&#x20;   \#[error("request cancelled")]

&#x20;   RequestCancelled,

&#x20;   \#[error("internal error: {0}")]

&#x20;   Internal(String),

}



impl LektoratError {

&#x20;   pub fn code(&self) -> LektoratErrorCode {

&#x20;       match self {

&#x20;           Self::FeatureNotLicensed(\_) => LektoratErrorCode::FeatureNotLicensed,

&#x20;           Self::LicenseInvalid => LektoratErrorCode::LicenseInvalid,

&#x20;           Self::LicenseExpired => LektoratErrorCode::LicenseExpired,

&#x20;           Self::LicenseDeviceMismatch => LektoratErrorCode::LicenseDeviceMismatch,

&#x20;           Self::EngineNotInstalled => LektoratErrorCode::EngineNotInstalled,

&#x20;           Self::EngineUnavailable => LektoratErrorCode::EngineUnavailable,

&#x20;           Self::EngineTimeout => LektoratErrorCode::EngineTimeout,

&#x20;           Self::LanguageNotSupported(\_) => LektoratErrorCode::LanguageNotSupported,

&#x20;           Self::PackIncomplete(\_) => LektoratErrorCode::PackIncomplete,

&#x20;           Self::PackageSignatureInvalid => LektoratErrorCode::PackageSignatureInvalid,

&#x20;           Self::RequestCancelled => LektoratErrorCode::RequestCancelled,

&#x20;           Self::Internal(\_) => LektoratErrorCode::Internal,

&#x20;       }

&#x20;   }

}



// Serialisierung als \`{ code, message }\` gemäß API-Vertrag.

impl Serialize for LektoratError {

&#x20;   fn serialize\<S: serde::Serializer>(&self, s: S) -> Result\<S::Ok, S::Error> {

&#x20;       use serde::ser::SerializeStruct;

&#x20;       let mut st = s.serialize_struct("LektoratError", 2)?;

&#x20;       st.serialize_field("code", &self.code())?;

&#x20;       st.serialize_field("message", &self.to_string())?;

&#x20;       st.end()

&#x20;   }

}

src/state.rs

rust

use std::sync::RwLock;



use crate::features::FeatureRegistryHandle;



/// Modul-eigener Zustand. Der Kern reicht beim ersten Zugriff

/// den \`FeatureRegistryHandle\` hinein.

\#[derive(Default)]

pub struct LektoratState {

&#x20;   pub features: RwLock\<Optio&#x6E;*\<FeatureRegistryHandle*>>,

}

src/features.rs

rust

//! Schmale Brücke zum Kern-Lizenzmodul.

//! Die echte \`FeatureRegistry\` lebt im Kern (src/licensing/).

//! Hier nur die Form, die der Kern bereitstellen muss.



use std::sync::Arc;



use crate::error::LektoratError;



pub trait FeatureRegistry: Send + Sync {

&#x20;   /// Expandiert \`lektorat.pro\` in seine Kinder und prüft \`id\`.

&#x20;   fn is_enabled(&self, id: &str) -> bool;

}



pub type FeatureRegistryHandle = Arc\<dyn FeatureRegistry>;



/// Vom Kern bereitgestellter Guard. \`None\` → nicht initialisiert (sollte

/// in Phase 1 nicht vorkommen; dann gilt "nicht lizenziert").

pub(crate) fn require(

&#x20;   features: &Option\<FeatureRegistryHandle>,

&#x20;   id: &str,

) -> Result<(), LektoratError> {

&#x20;   match features {

&#x20;       Some(reg) if reg.is_enabled(id) => Ok(()),

&#x20;       \_ => Err(LektoratError::FeatureNotLicensed(id.to_string())),

&#x20;   }

}

src/guard.rs

rust

//! Guard gemäß Plan Abschnitt 3.

//! Jeder geschützte Command ruft diese Funktion als erste Zeile.



use tauri::State;



use crate::error::LektoratError;

use crate::features::require;

use crate::state::LektoratState;



pub fn require_feature(state: &State<'\_, LektoratState>, id: &str) -> Result<(), LektoratError> {

&#x20;   let guard = state.features.read().expect("features lock poisoned");

&#x20;   require(&guard, id)

}

src/api_types.rs

rust

use serde::{Deserialize, Serialize};



\#[derive(Debug, Clone, Serialize, Deserialize)]

\#[serde(rename_all = "camelCase")]

pub struct AnalyzeRequest {

&#x20;   pub request_id: String,

&#x20;   pub document_id: String,

&#x20;   pub blocks: Vec\<AnalyzeBlock>,

&#x20;   pub language: String,

&#x20;   pub checks: Checks,

}



\#[derive(Debug, Clone, Serialize, Deserialize)]

\#[serde(rename_all = "camelCase")]

pub struct AnalyzeBlock {

&#x20;   pub block_id: String,

&#x20;   pub version: u64,

&#x20;   pub text: String,

}



\#[derive(Debug, Clone, Copy, Serialize, Deserialize)]

pub struct Checks {

&#x20;   pub spelling: bool,

&#x20;   pub grammar: bool,

&#x20;   pub style: bool,

}



\#[derive(Debug, Clone, Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct AnalyzeResponse {

&#x20;   pub request_id: String,

&#x20;   pub issues: Vec\<Issue>,

&#x20;   pub engines: EngineStates,

}



\#[derive(Debug, Clone, Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct EngineStates {

&#x20;   pub spell: EngineState,

&#x20;   pub grammar: EngineState,

&#x20;   pub style: EngineState,

}



\#[derive(Debug, Clone, Copy, Serialize)]

\#[serde(rename_all = "camelCase")]

pub enum EngineState {

&#x20;   Ok,

&#x20;   Disabled,

&#x20;   NotInstalled,

&#x20;   Starting,

&#x20;   Unavailable,

&#x20;   NotLicensed,

}



\#[derive(Debug, Clone, Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct Issue {

&#x20;   pub id: String,

&#x20;   pub fingerprint: String,

&#x20;   pub category: IssueCategory,

&#x20;   pub severity: Severity,

&#x20;   pub source: IssueSource,

&#x20;   pub rule_id: Option\<String>,

&#x20;   pub message: String,

&#x20;   pub block_id: String,

&#x20;   pub block_version: u64,

&#x20;   pub start: u32,

&#x20;   pub end: u32,

&#x20;   pub suggestions: Vec\<Suggestion>,

}



\#[derive(Debug, Clone, Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct Suggestion {

&#x20;   pub replacement: String,

&#x20;   pub explanation: Option\<String>,

}



\#[derive(Debug, Clone, Copy, Serialize)]

\#[serde(rename_all = "lowercase")]

pub enum IssueCategory {

&#x20;   Spelling,

&#x20;   Grammar,

&#x20;   Punctuation,

&#x20;   Style,

&#x20;   Repetition,

}



\#[derive(Debug, Clone, Copy, Serialize)]

\#[serde(rename_all = "lowercase")]

pub enum Severity {

&#x20;   Error,

&#x20;   Warning,

&#x20;   Hint,

}



\#[derive(Debug, Clone, Copy, Serialize)]

\#[serde(rename_all = "lowercase")]

pub enum IssueSource {

&#x20;   Spell,

&#x20;   Languagetool,

&#x20;   Style,

}

src/commands/mod.rs

rust

pub mod analyze;

pub mod cancel;

pub mod dict;

pub mod engine;

pub mod ignore;

pub mod license;

pub mod packs;

pub mod settings;

pub mod status;

src/commands/status.rs

rust

use tauri::State;



use crate::state::LektoratState;



\#[derive(serde::Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct StatusResponse {

&#x20;   pub licensed: bool,

&#x20;   pub features: Vec<&'static str>,

}



\#[tauri::command]

pub fn lektorat_get_status(state: State<'\_, LektoratState>) -> StatusResponse {

&#x20;   let guard = state.features.read().expect("features lock poisoned");

&#x20;   let licensed = guard

&#x20;       .as_ref()

&#x20;       .map(|r| r.is_enabled("lektorat.pro"))

&#x20;       .unwrap_or(false);

&#x20;   StatusResponse {

&#x20;       licensed,

&#x20;       features: if licensed {

&#x20;           vec!["lektorat.spellcheck", "lektorat.grammar", "lektorat.style"]

&#x20;       } else {

&#x20;           vec![]

&#x20;       },

&#x20;   }

}

src/commands/license.rs

rust

use tauri::State;



use crate::error::LektoratError;

use crate::state::LektoratState;



/// Nimmt die **\*\*Rohdatei\*\*** als Text entgegen. Parsing, Signatur und

/// Gerätebindung passieren später hier in Rust (Phase 1: Stub, gibt

/// immer \`LICENSE_INVALID\` zurück, damit kein Command stillschweigend

/// "Erfolg" meldet, bevor der Parser existiert).

\#[tauri::command]

pub fn lektorat_activate_license(

&#x20;   \_state: State<'\_, LektoratState>,

&#x20;   \_license_raw: String,

) -> Result<(), LektoratError> {

&#x20;   Err(LektoratError::LicenseInvalid)

}



\#[tauri::command]

pub fn lektorat_deactivate_license(

&#x20;   \_state: State<'\_, LektoratState>,

) -> Result<(), LektoratError> {

&#x20;   Ok(())

}

src/commands/analyze.rs

rust

use tauri::{AppHandle, Runtime, State};



use crate::api_types::{

&#x20;   AnalyzeRequest, AnalyzeResponse, Checks, EngineState, EngineStates,

};

use crate::error::LektoratError;

use crate::features::require;

use crate::guard::require_feature;

use crate::state::LektoratState;



\#[tauri::command]

pub fn lektorat_analyze\<R: Runtime>(

&#x20;   app: AppHandle\<R>,

&#x20;   state: State<'\_, LektoratState>,

&#x20;   request: AnalyzeRequest,

) -> Result\<AnalyzeResponse, LektoratError> {

&#x20;   // Für jeden angeforderten Check das passende Kind-Feature prüfen.

&#x20;   let features = state.features.read().expect("features lock poisoned");

&#x20;   let checks: &Checks = &request.checks;

&#x20;   if checks.spelling {

&#x20;       require(&features, "lektorat.spellcheck")?;

&#x20;   }

&#x20;   if checks.grammar {

&#x20;       require(&features, "lektorat.grammar")?;

&#x20;   }

&#x20;   if checks.style {

&#x20;       require(&features, "lektorat.style")?;

&#x20;   }

&#x20;   drop(features);



&#x20;   // Phase 1: leere Antwort mit korrekten Engine-Zuständen.

&#x20;   let \_ = app;

&#x20;   let \_ = require_feature; // bleibt referenziert für spätere Verwendung

&#x20;   Ok(AnalyzeResponse {

&#x20;       request_id: request.request_id,

&#x20;       issues: Vec::new(),

&#x20;       engines: EngineStates {

&#x20;           spell: EngineState::Ok,

&#x20;           grammar: EngineState::NotInstalled,

&#x20;           style: EngineState::Ok,

&#x20;       },

&#x20;   })

}

src/commands/cancel.rs

rust

use crate::error::LektoratError;



\#[tauri::command]

pub fn lektorat_cancel(\_request_id: String) -> Result<(), LektoratError> {

&#x20;   // Phase 1: kein laufender Auftrag möglich (analyze ist Stub).

&#x20;   Ok(())

}

src/commands/dict.rs

rust

use tauri::State;



use crate::error::LektoratError;

use crate::guard::require_feature;

use crate::state::LektoratState;



\#[tauri::command]

pub fn lektorat_dict_add(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: Option\<String>,

&#x20;   \_word: String,

) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(())

}



\#[tauri::command]

pub fn lektorat_dict_remove(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: Option\<String>,

&#x20;   \_word: String,

) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(())

}



\#[tauri::command]

pub fn lektorat_dict_list(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: Option\<String>,

) -> Result\<Ve&#x63;*\<String*>, LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(Vec::new())

}

src/commands/ignore.rs

rust

use tauri::State;



use crate::error::LektoratError;

use crate::guard::require_feature;

use crate::state::LektoratState;



\#[tauri::command]

pub fn lektorat_ignore_add(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: String,

&#x20;   \_fingerprint: String,

) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(())

}



\#[tauri::command]

pub fn lektorat_ignore_remove(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: String,

&#x20;   \_fingerprint: String,

) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(())

}



\#[tauri::command]

pub fn lektorat_ignore_list(

&#x20;   state: State<'\_, LektoratState>,

&#x20;   \_project_id: String,

) -> Result\<Ve&#x63;*\<String*>, LektoratError> {

&#x20;   require_feature(&state, "lektorat.spellcheck")?;

&#x20;   Ok(Vec::new())

}

src/commands/engine.rs

rust

use tauri::State;



use crate::api_types::EngineState;

use crate::error::LektoratError;

use crate::guard::require_feature;

use crate::state::LektoratState;



\#[tauri::command]

pub fn lektorat_engine_install(state: State<'\_, LektoratState>) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.grammar")?;

&#x20;   Err(LektoratError::EngineNotInstalled) // Phase 3

}



\#[tauri::command]

pub fn lektorat_engine_remove(state: State<'\_, LektoratState>) -> Result<(), LektoratError> {

&#x20;   require_feature(&state, "lektorat.grammar")?;

&#x20;   Ok(())

}



\#[tauri::command]

pub fn lektorat_engine_status(

&#x20;   state: State<'\_, LektoratState>,

) -> Result\<EngineState, LektoratError> {

&#x20;   require_feature(&state, "lektorat.grammar")?;

&#x20;   Ok(EngineState::NotInstalled)

}

src/commands/packs.rs

rust

use serde::Serialize;

use tauri::State;



use crate::state::LektoratState;



\#[derive(Serialize)]

\#[serde(rename_all = "camelCase")]

pub struct PackInfo {

&#x20;   pub id: String,

&#x20;   pub version: String,

&#x20;   pub complete: bool,

}



\#[tauri::command]

pub fn lektorat_packs_list(\_state: State<'\_, LektoratState>) -> Vec\<PackInfo> {

&#x20;   // Phase 2 füllt das mit echten Manifesten.

&#x20;   Vec::new()

}

src/commands/settings.rs

rust

use serde_json::Value;

use tauri::State;



use crate::error::LektoratError;

use crate::state::LektoratState;



\#[tauri::command]

pub fn lektorat_settings_get(\_state: State<'\_, LektoratState>) -> Value {

&#x20;   serde_json::json!({})

}



\#[tauri::command]

pub fn lektorat_settings_set(

&#x20;   \_state: State<'\_, LektoratState>,

&#x20;   \_settings: Value,

) -> Result<(), LektoratError> {

&#x20;   Ok(())

}

tests/guard_commands.rs

rust

//! Prüft Plan-Abnahme Phase 1: „Ohne Lizenz liefern alle geschützten

//! Commands FEATURE_NOT_LICENSED."



use miranovel_lektorat::protected_commands;



\#[test]

fn every_protected_command_lists_a_child_feature() {

&#x20;   // Sanity: keine der geschützten Commands darf direkt \`lektorat.pro\` prüfen.

&#x20;   for (cmd, feature) in protected_commands() {

&#x20;       assert_ne!(

&#x20;           \*feature, "lektorat.pro",

&#x20;           "Command {cmd} prüft direkt lektorat.pro — verboten laut Plan Abschnitt 3"

&#x20;       );

&#x20;       assert!(

&#x20;           feature.starts_with("lektorat."),

&#x20;           "Command {cmd} hat ungültige Feature-ID {feature}"

&#x20;       );

&#x20;   }

}

Der eigentliche „alle Commands ohne Lizenz → FEATURE_NOT_LICENSED"-Test braucht eine Tauri-Test-App mit tauri::test. Das lege ich als Folgedatei in tests/guard_commands.rs an, sobald die Test-Konfiguration steht — im Moment fehlt mir die Info, ob im Projekt schon tauri::test genutzt wird.



Was ich brauche, bevor ich diese Dateien tatsächlich anlege

Gemäß Plan Abschnitt 13 („Vor jeder Änderung … auf Freigabe warten") und Abschnitt 12:



Bestätigung der Annahmen oben (Workspace-Pfad, AppState-Schnittstelle, tauri-Version).



Antwort auf die offene Entscheidung: Wo lebt FeatureRegistry im Kern? Ich habe hier ein trait FeatureRegistry definiert, das der Kern implementieren muss — alternativ verweist die Crate direkt auf crate::licensing::FeatureRegistry des Kerns. Das ist ein Architekturpunkt, kein Detail.



Antwort auf: ts-rs vs. specta (betrifft api_types.rs in Phase 1).



Antwort auf: Soll lektorat_activate_license in Phase 1 wirklich hart LICENSE_INVALID zurückgeben (mein Vorschlag), oder soll der Command bis zum echten Parser als „nicht implementiert" gelten?



Sobald das geklärt ist, lege ich die Dateien an, prüfe cargo check --features lektorat und cargo check --no-default-features, und liefere den Phasenbericht.



````
