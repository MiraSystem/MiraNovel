# MiraNovel — Funktionsübersicht

> Analyse des Codesstands: **2026.1.0** · TypeScript/React (Vite) + Electron + Zustand + TipTap
> Erstellt: 15.10.2026 · Quelle: vollständige Codeanalyse des Repos

**Statistik:** 151 TS/TSX-Dateien in `src/` (118 produktiv, 33 Test), ~31.600 Zeilen produktiver Code, 32 Testdateien / 311 Tests.

---

## Inhaltsverzeichnis

1. [Architektur-Überblick](#1-architektur-überblick)
2. [Einstiegspunkte & Skripte](#2-einstiegspunkte--skripte)
3. [Electron-Prozess](#3-electron-prozess)
4. [React-Hooks](#4-react-hooks)
5. [Zustand-Stores](#5-zustand-stores)
6. [UI-Komponenten](#6-ui-komponenten)
7. [Views (Arbeitsbereiche)](#7-views-arbeitsbereiche)
8. [Modals](#8-modals)
9. [Editor & Spellcheck](#9-editor--spellcheck)
10. [Print-/Publishing-Engine](#10-printpublishing-engine)
11. [Services (KI, LanguageTool)](#11-services-ki-languagetool)
12. [Utils (reine Logik)](#12-utils-reine-logik)
13. [Theme-System](#13-theme-system)
14. [Typen & Datenmodell](#14-typen--datenmodell)
15. [i18n (Internationalisierung)](#15-i18n-internationalisierung)
16. [Tests](#16-tests)

---

## 1. Architektur-Überblick

```
D:\MiraNovel
├── index.html                 Vite-HTML-Entry (lädt /src/main.tsx)
├── package.json               npm-Scripts, Deps, electron-builder-Config
├── electron/                  Electron-Main-Prozess (CJS-Runtime + TS-Quellen)
├── scripts/                   2 Node-CJS-i18n-Helfer
├── docs/                      18 deutsche Design-/Aufgaben-/Ergebnisdokumente
└── src/                       React-Renderer-Anwendung
    ├── assets/dictionaries/   Hunspell-Wörterbücher de/en/tr (Offline-Spellcheck)
    ├── components/            React-UI-Komponenten
    ├── hooks/                 6 eigene React-Hooks
    ├── i18n/                  i18n-Kern + 9 Sprachen
    ├── presets/               Druck-/Publishing-Presets (KDP, KDY) + Layout-Engine
    ├── services/              KI-, LanguageTool-, Kapitelanalyse-Services
    ├── spellcheck/            Offline-Spellcheck (nspell) + TipTap-Integration
    ├── store/                 Zustand-Stores, Factories, Templates, Seed-Daten
    ├── theme/                 19-Themes (5 klassisch + 7 Familien × 2 Modi)
    ├── types/                 TypeScript-Domänentypen
    └── utils/                 ~30 reine Utility-Module
```

**Zentrale Architekturprinzipien:**

1. **Kein URL-Router** — View-Wechsel store-gesteuert (`uiStore.viewMode`), Modal-Wechsel über `uiStore.modal`.
2. **Duale Persistenz** — LocalStorage-Cache + IndexedDB (`current_project`), debounce-ter Autosave mit Electron-Close-Handshake (`app:before-close` → `app:ready-to-close`).
3. **Offline-first-Spellcheck** — gebündelte Hunspell-Wörterbücher via `nspell` mit eigenem TipTap-ProseMirror-Plugin.
4. **Print-Pipeline** — `presets/` (Einheiten → Layout → Waisen/Runsen → Paginierung → HTML) unabhängig vom Compiler-Snapshot-System.
5. **i18n** — 9 UI-Sprachen via `t()`, plus 5-sprachiger In-App-Hilfe (`helpContent.ts`).

---

## 2. Einstiegspunkte & Skripte

| Einstieg | Datei | Funktion |
|---|---|---|
| Web-Renderer | `src/main.tsx` | `ReactDOM.createRoot(...).render(<App/>)` |
| Root-Komponente | `src/App.tsx` | Orchestriert Toolbar, Binder, CenterWorkspace, Inspector, StatusBar, ModalHost |
| Electron Main | `electron/main.cjs` | Erstellt BrowserWindow, Menüs, IPC-Handler |
| Preload | `electron/preload.cjs` | `contextBridge.exposeInMainWorld('electronAPI', ...)` |
| HTML | `index.html` | Lädt Fonts + `/src/main.tsx` |

> **Hinweis:** `electron/main.ts`, `menu.ts`, `preload.ts` sind die TS-Quellvarianten; der eigentliche Runtime ist `.cjs` (aufgewertet um Hardware-/Geräte-/Druck-Handler).

### npm-Skripte

| Skript | Command |
|---|---|
| `dev` | `vite` |
| `build` | `tsc && vite build` |
| `test` / `test:watch` | `vitest run` / `vitest` |
| `electron:dev` | vite + electron parallel |
| `electron:pack` / `electron:dist` | Paketierung |
| `electron:dist:nsis` / `:portable` / `:linux` | Plattform-Builds |

### Konfigurationsdateien

| Datei | Zweck |
|---|---|
| `package.json` | Metadaten, Deps, Scripts, electron-builder (`com.miranovel.app`, `.miranovel` Dateizuordnung) |
| `tsconfig.json` | ES2022, `react-jsx`, strict, `noEmit` |
| `vite.config.ts` | Vite base `./`, React + Tailwind, Vitest (`jsdom`) |
| `src/types/electron.d.ts` | Ambient-Typen für `window.electronAPI` |
| `src/i18n/locales/*.json` | 9 Locale-Wörterbücher (de, en, tr, fr, es, it, pt-BR, nl, pl) |

---

## 3. Electron-Prozess

### IPC-API (Renderer-sichtbar: `window.electronAPI`)

`isDesktop`, `platform`, `onMenuAction(cb)`, `openHamburgerMenu(x,y,lang)`, `setLanguage(lang)`, `setTitlebarTheme(theme)`, `suppressNativeContextMenu(ms)`, `setSpellcheckLanguages(langs)`, `showOpenDialog`, `showSaveDialog`, `showMessageBox`, `savePdf`, `toggleFullScreen`, `isFullScreen`, `getVersion`, `collectHardwareInfo()`, `exportDeviceInfo(payload)`, `printToPdf(options)`, `print(options)`, `onBeforeClose(cb)`, `confirmClose()`

### IPC-Handler (Main-Prozess)

`dialog:openFile`, `dialog:saveFile`, `dialog:showMessage`, `context-menu:suppress`, `spellcheck:setLanguages`, `app:toggleFullScreen`, `app:isFullScreen`, `app:getVersion`, `hardware:collect`, `device:exportJson`, `dialog:savePdf`, `print:toPdf`, `print:print`, `app:ready-to-close`, `set-app-language`, `open-main-menu`, `set-titlebar-theme`, `menu:action`

### `electron/main.cjs` (540 Zeilen)

| Funktion | Beschreibung |
|---|---|
| `sendToRenderer(channel, ...args)` | Push-Nachricht an Renderer (falls Fenster lebt) |
| `buildMenu()` | Baut natives App-Menü |
| `createMainWindow()` | 1440×920 Fenster (min 1080×720), Dev-URL oder `dist/index.html`, Close-Handshake, External-Link-Handler |

### `electron/menu.cjs` / `menu.ts`

| Funktion | Beschreibung |
|---|---|
| `getStrings(lang)` | Menü-Strings für de/en/tr |
| `send(action)` | Sendet `MenuAction` an Renderer |
| `item(label, action, accelerator)` | Menü-Item-Builder |
| `getFileItems/getViewItems/getHelpItems/getDevItems(s)` | Menügruppen |
| `buildAppMenu(lang)` | Vollständiges App-Menü |
| `buildHamburgerMenu(lang)` | Kontextmenü für Hamburger-Button |
| `installMenus()` | Installiert Menü + IPC-Listener |

**`MenuAction` (20 Aktionen):** `newProject, importProject, saveProject, backup, importDocs, compile, targets, closeProject, settings, viewEditor, viewCorkboard, viewOutliner, toggleSplit, toggleBinder, toggleInspector, toggleFocus, toggleTheme, shortcuts, help, about`

Konstanten: `TOOLBAR_HEIGHT = 52`

### `electron/hardware.cjs` (~287 Zeilen)

| Funktion | Beschreibung |
|---|---|
| `safe(label, fn, fallback, errors, timeoutMs)` | Timeout-/Fehler-isolierter async Collector |
| `asString(value)`, `mapDisks(disks)` | Helfer |
| `collectHardwareFacts(forceRefresh)` | OS/Mainboard/BIOS/CPU/RAM/Festplatten via `systeminformation` + `os`; gecacht |
| `clearHardwareCache()` | Setzt Cache zurück |

---

## 4. React-Hooks

| Hook | Signatur | Beschreibung |
|---|---|---|
| `useApplyPreferences` | `(): void` | Synchronisiert Theme-Klassen, Typewriter-/Focus-Body-Klassen, UI-Sprache und native Spellcheck-Sprachen zu Electron; injiziert Theme-Stylesheet einmalig |
| `useAutosave` | `({hasProject, setHasProject, setIsStartupModalOpen, totalProjectWords, onRecentProjectsChange}): void` | Startup-Load aus IndexedDB, debounce-ter Dual-Persistenz (LocalStorage + IndexedDB), Save-Status, Close-Handshake-Flush |
| `useMenuActions` | `(options): void` | Binded Electron-Menü-Aktionen + Ctrl/Cmd+F an Stores |
| `useProjectLifecycle` | `({totalProjectWords}): ProjectLifecycle` | Projekt-Lebenszyklus: `restoreProject`, `createNewProject`, `loadDemoProject`, `closeProject`, `openRecentProject`, `removeRecent`, `openProjectArchive`, `saveProjectArchive`, `handleFileSelected`, Backup-Verzeichnis `connect/disconnect`, `backupCompleted` |
| `useProjectStats` | `(nodes): ProjectStats` | Memoisierte Hülle um `computeProjectStats` |
| `useTodayKey` | `(): string` | Heutiges lokales Datum; aktualisiert um Mitternacht |

---

## 5. Zustand-Stores

### `projectStore.ts` (587 Z.) — `useProjectStore`

Kern-Projektzustand (Nodes, Settings, Labels, Autorenwörterbuch, Export-Snapshots).

**Aktionen:**
- **Projekt:** `replaceProjectData`, `updateSettings`, `setDictionary`
- **Knoten:** `ensureTrashNode`, `updateNode`, `toggleFolder`, `addNode`, `addScene`, `addFolder`, `addCharacter`, `addWorld`, `addResearch`, `deleteNode`, `restoreNode`, `emptyTrash`, `moveNode`, `dropNode`, `dropCard`, `insertNodes`
- **Beziehungen:** `addRelationship`, `updateRelationship`, `deleteRelationship`, `setGraphPositions`
- **Snapshots:** `createSnapshot`, `restoreSnapshot`, `loadExportSnapshots`, `createExportSnapshot`, `restoreExportSnapshot`, `deleteExportSnapshot`
- **Import:** `importDocuments`

Interne Helfer: `stripRelationshipsTo`, `readNodes`, `readSettings`, `readLabels`, `readDictionary`. Abonniert `uiStore` zur Persistenz des zuletzt gewählten Knotens.

### `uiStore.ts` (157 Z.) — `useUiStore`

UI-Zustand: `selectedId`, `secondarySelectedId`, `activePane`, `viewMode`, Focus/Binder/Inspector/Split-Flags, `searchQuery`, `modal`, `saveStatus`, Margin-Notes.

**Typen:** `ModalName` (17 Modals: `compile, target, import, new-project, settings, search-replace, language-tool, backup, stats, character-network, help, about, cover, book-parts, typography, royalty, print`), `ActivePane`, `SaveStatus`

**View-Modi:** `editor | corkboard | outliner | timeline | dashboard`

### `preferencesStore.ts` (277 Z.) — `usePreferencesStore`

Persistierte Präferenzen (Theme, Sprache, Typewriter, Focus-Dimming, Wiederholungen-/Füllwort-Highlight, Smart Quotes, Spellcheck, Manuskript-Sprache, ignorierte Wörter, Binder-/Inspector-Breiten, Inspector-Sektions-Zustand, Font-Scaling, Margin-Notes, Druck-Einstellungen).

- `nextQuickTheme(theme)` — Schnell-Umschalter
- Persistiert via `createJSONStorage(localStorage)` mit `migrate`/`partialize`

### `sprintStore.ts` (93 Z.) — `useSprintStore`

Schreibsprint-Timer: `startSprint(currentTotalWords)`, `pauseSprint()`, `resetSprint(currentTotalWords?)`, `setSprintMinutes(mins, currentTotalWords?)`, `tick()`

### `nodeFactory.ts` (254 Z.)

Root-Konstanten `MANUSCRIPT_ROOT`, `CHARACTERS_ROOT`, `WORLD_ROOT`, `RESEARCH_ROOT`, `TRASH_ROOT`

Funktionen: `getActiveLanguage`, `createTrashNode`, `sanitizeLegacyPlaceholders`, `createScene(parentId, lang?)`, `createFolder`, `createCharacter`, `createWorld`, `createResearch`, `createNodeForDomain(parentId, requestedType, domain, lang?)`

### `initialData.ts` (415 Z.)

`INITIAL_LABELS`, `INITIAL_SETTINGS`, `createBlankProjectNodes(title, targetWords)`, `INITIAL_NODES` (Demo-Projekt)

### `templates.ts` (1271 Z.)

`PROJECT_TEMPLATES`: `empty`, `thriller`, `fantasy`, `nonfiction`, `three-act`, `heros-journey`, `save-the-cat` — jedes mit `generate(title, author)` → Nodes/Settings/Labels.

---

## 6. UI-Komponenten

### `Binder.tsx` (908 Z.)

Dokumenten-Baum mit Drag-and-drop, Kontextmenü, Suche.

Typen/Props: `DropPosition = 'before'|'inside'|'after'`, `BinderProps`

Funktionen: `startRenaming`, `finishRenaming`, `cancelRenaming`, `handleKeyDown` (F2), `handleOutsideClick`, `getNodeTitle`, `getNodeDomain`, `getNodeWords`, `getSubtreeWords`, `renderIcon`, `getSelectedStyles`, `renderStatusDot`, `matchesSearch`, `handleDragStart/Over/Leave/Drop/End`, `renderTree(parentId, depth)`

### `CommandCenter.tsx` (702 Z.)

Globaler Ctrl/Cmd+K-Palette: Dokumentensuche, Volltext-Schnipsel, Befehlsliste, Ersetzen/Aktionen.

Funktionen: `toDigraph`, `toPlain` (Umlaut-tolerante Normalisierung), **`matchesUmlautTolerant(target, query)`** (exportiert, getestet), `extractSnippet(htmlOrText, query)`, `getNodeIcon(node)`

### `DeviceInfoPanel.tsx` (329 Z.)

Lizenz-/Geräte-Info-UI: `copyCode`, `handleExport` (JSON via `exportDeviceInfo`), `handleCopy`, OS-Label. Nutzt `deviceIdentity.ts`.

### `HamburgerMenu.tsx` (482 Z.)

- `HamburgerButton` — öffnet Electron-natives oder In-App-Menü; `handleClick`, `handleClickOutside`, `handleKeyDown`, `handleAction`, `toggleFullscreen`
- `usePlatformClass()` — setzt Platform-Klasse

### `HeaderToolbar.tsx` (328 Z.)

Top-Toolbar: View-Modus, Hinzufügen (Szene/Ordner/Charakter/Welt/Recherche), Öffnen (Kompilieren/Drucken/Ziele/Suche/LanguageTool/Statistik/Netzwerk/Backup), Theme-Toggle, Focus-Modus.

`handleViewModeChange`, `handleClickOutside`

### `Inspector.tsx` (1289 Z.)

Rechte Seitenleiste: Metadaten, Labels, Status, Ziele, Wortzahlen, Synopsis, Notizen, Margin-Notes, Szenenkontext/Links, Kontinuitätsprobleme, Referenz-Bereinigung, Story-Zeit, Charaktere, Kommentare, Fußnoten, Snapshots, Charakter-/Welt-/Recherche-Profile.

`handleTakeSnapshot`, `handleToggleCharacter`, `navigateToNode`, `handleCleanupReferences`, `handleUpdateStoryTime`, `handleAddComment`, `handleToggleCommentResolved`, `handleDeleteComment`, `handleAddFootnote`, `handleDeleteFootnote`

### `ModalHost.tsx` (428 Z.)

`ModalHostContent` rendert jedes Modal via `uiStore.modal`; `ModalHost` gibt `null` zurück wenn offen. Rendert auch `StartupProjectModal`.

### `SaveStatusIndicator.tsx` (62 Z.)

Live-Status-Pille (`SaveStatusIndicator({className})`).

### `StatusBar.tsx` (359 Z.)

Wort-/Zeichen-/Normseiten-Zahlen, Lesezeit (~220 wpm), Session-Fortschritt, Backup-Status, Live-Stilanalyse + Synonyme, integrierter Sprint-Timer, `formatTimer`.

### `WelcomeScreen.tsx` (55 Z.)

Startbildschirm ohne Projekt: `WelcomeScreen({language, onCreateProject, onOpenProject})`

### `layout/ResizePane.tsx` (132 Z.)

`ResizeHandle` — ziehbare Panel-Trennlinie (Pointer + Tastatur); `handlePointerDown/Move/Up`, `handleDoubleClick`, `handleKeyDown`

---

## 7. Views (Arbeitsbereiche)

### `CenterWorkspace.tsx` (208 Z.)

Zentraler Bereich; schaltet EditorView/Corkboard/Outliner/Timeline/Dashboard, Fallback-Auswahl via `resolveInitialSelectedNode`, schwebende Suchleiste.

### `EditorView.tsx` (541 Z.)

Editor-Panes (Split-Screen), Scrivenings für Ordner, Charakter-/Welt-/Recherche-Sheets, Dokument-Auswahl. `getFontClass`, `getLineHeightClass`, `renderStatusBadge`, `renderDocumentSelect`, `renderPane`, `collect`

### `CharacterSheetView.tsx` (673 Z.)

Charakter-Profil-Editor (Merkmale, Beziehungen, Szenen-Auftritte, Arc).
`handleTogglePresetTrait`, `handleAddCustomTrait`, `handleUpdateTraitValue`, `handleDeleteTrait`, `handleAddRelationship`, `handleUpdateRel`, `handleDeleteRel`

### `WorldSheetView.tsx` (415 Z.)

Orts-/Welt-Profil (Merkmale, Gefahrenlevel). `handleAddCustomTrait`, `handleDeleteCustomTrait`, `getDangerLabel`

### `ResearchSheetView.tsx` (176 Z.)

Recherche-/Quellen-Profil.

### `CorkboardView.tsx` (317 Z.)

Karteikarten-Grid: `matchesFilters`, `getStatusBadge`, `handleCardDragStart/Over/Drop`

### `CorkboardConnections.tsx` (126 Z.)

SVG-Reihenfolge-Pfeile zwischen Karten; misst Grid-/Scroll-Container.

### `OutlinerView.tsx` (243 Z.)

Tabellarische Gliederung (Titel, Label, Status, Wörter, Synopsis). `getNodeWords`

### `TimelineView.tsx` (266 Z.)

Story-Zeit-Timeline: `getStatusBadge`, `getLocationName`, `getCharacterNames`

### `DashboardView.tsx` (341 Z.)

Dashboard mit Fortschritt, Aktivität, letzten Edits, Insights: `clampPercent`, `ProgressBar`, `openDocument`, `openNetwork`

---

## 8. Modals

| Modal | Zeilen | Funktion / Haupt-Handler |
|---|---|---|
| `AboutModal` | 97 | Version/Über |
| `BackupModal` | 483 | ZIP/JSON-Export, Backup-Ordner verbinden (File System Access API), Restore. `getPackage`, `showFeedback`, `handleExportZip/Json`, `handleSelectFolder`, `handleSaveToFolderNow`, `handleDisconnectFolder`, `handleFileRestore` |
| `BookPartsModal` | 330 | Front-/Back-Matter einfügen. `togglePart`, `handleInsert` |
| `CharacterNetworkModal` | 33 | Wrapper für `RelationshipNetwork` |
| `CompileModal` | 1263 | Kompilieren/Export zu Markdown/DOCX/EPUB/PDF/Druck mit Snapshots. `createSnapshotBeforeExport`, `generateManuscriptText`, `generateNormHtml`, `handleCopy`, `handleDownloadMarkdown/Docx/Epub`, `handlePrintPdf`, interne `walk`-Traversals |
| `CoverGeneratorModal` | 515 | KDP-Cover-Generator. `handlePrintCoverPdf`, `handleDownloadSpecs` |
| `HelpModal` | 514 | Hilfe-Browser (Suche, Kategorien) via `helpContent.ts` |
| `ImportModal` | 329 | Scrivener-Stil Dokumentimport/-aufteilung. `handleFiles`, `handleDrop`, `handleRemoveFile`, `handleExecuteImport`, `getFormatBadge` |
| `NewProjectModal` | 214 | Neues Projekt aus Template. `handleSubmit`, `getTemplateIcon`, `handleSelectTemplate` |
| `PrintPreviewModal` | 623 | Paginierte Druckvorschau. Typen `PrintRange`, `PrintLayout`, `PaperFormat`, `Orientation`; `handlePrint`, `handleSavePdf` |
| `RoyaltyCalculatorModal` | 411 | KDP/KDY-Tantiemen-Projektionen |
| `SettingsModal` | 1185 | Tab-Settings (Appearance, Editor, Spellcheck, KI, Lizenz, Wörterbuch, Druck). `FamilyPreview`, `handleUpdateAISettings`, `handleTestConnection`, `handleAddDictWord`, `handleRemoveDictWord`, `handleExportBackup`, `handleFileRestore` |
| `StartupProjectModal` | 282 | Startbildschirm (Neu/Öffnen/Rezent/Demo/Sprache) |
| `StatsModal` | 314 | Statistik, 70-Tage-Heatmap, Sprint-Timer. `handleStartSprint`, `handlePauseSprint`, `handleResetSprint`, `handleSelectMinutes`, `formatTimer` |
| `TargetModal` | 151 | Session-/Projekt-Schreibziele. `handleSave` |
| `TypographyModal` | 403 | Finden/Anwenden von Typografie-Fixes (Anführungszeichen, Bindestriche, Auslassungspunkte) projektweit |
| `editor/AIAssistantModal` | 406 | KI-Aktionen (Weiterschreiben/Umschreiben/Zusammenfassen). `handleRun`, `handleCancel`, `handleCopy` |
| `editor/LanguageToolModal` | 257 | Grammatik-/Stilprüfung. `handleRunCheck`, `applyMatch`, `renderSnippet` |
| `editor/BookSpreadViewer` | 402 | Doppelseiten-Vorschau mit Zoom, Kapitel-Sprung, Tastatur-Navigation |

---

## 9. Editor & Spellcheck

### TipTap-Editor

**`WysiwygEditor.tsx` (659 Z.)** — Haupteditor (StarterKit + Underline, TextAlign, Highlight, TextStyle, Color, Placeholder, Sub/Superscript, `MiraNovelSpellcheck`).
Helfer: `formatInitialContent`, `escapeHtml`, `textToParagraphHtml`
Handler: `register`, `handleMouseDown`, `handleContextMenu`, `handleApplySuggestion`, `handleSpellIgnore`, `handleSpellAddToDictionary`, `handleSpellDisable`, `getFontFamilyStyle`, `handleKeyDown`, `openAIAssistant`, `getSelectionInfo`, `handleInsertAIText`, `handleReplaceAIText`, `getStatusDotColor`

**`activeEditor.ts` (33 Z.)** — Shared Registry des fokussierten Editors: `setActiveEditor`, `getActiveEditorEntry`, `getActiveEditor`, `clearActiveEditor`

**`SearchReplaceBar.tsx` (327 Z.)** — Suche/Ersetzen (Szene oder Projekt): `handleKeyDown`, `getRegex`, `handleNextMatch`, `handlePrevMatch`, `flash`, `replaceAllHtml`, `handleReplaceOne`, `handleReplaceAll`

**`PagesToolbar.tsx` (782 Z.)** — Pages-Stil Formatierungsleiste: Styles, Fonts, Farben, Ausrichtung, Listen. `handleClickOutside`, `getCurrentStyleLabel`

### Spellcheck (`src/spellcheck/`)

| Modul | Zeilen | Funktionen |
|---|---|---|
| `tokenizer.ts` | 65 | `extractWords(text)`, `splitCompound(word)`, `isCompoundWord(word)`, `WORD_JOINERS` |
| `engine.ts` | 186 | `SpellProblem`, `createChecker(aff,dic)`, `getLoadedChecker(lang)`, `isDictionaryLoaded`, `onDictionaryReady`, `ensureDictionary`, `isLanguageSupported`, `isCompoundCorrect`, `checkTextWithChecker`, `checkWords(lang, text, options)`, `suggestFor(lang, word, limit)`, `__resetEngineCache` |
| `docText.ts` | 215 | `buildPlainTextMap(doc)`, `plainRangeToDoc(map, from, to)`, `getPlainText(editor)`, `replacePlainRange`, `replaceDocRange`, `buildSearchRegex`, `findTextMatches`, `replaceInEditor`, `countMatches` |
| `MiraNovelSpellcheck.ts` | 341 | TipTap-Extension: `SpellcheckDecoration`, `SpellcheckOptions`, `spellcheckPluginKey`, `getSpellcheckProblems(editorState)`, `findProblemAt(editorState, pos)`, `collectBlockText` |
| `SpellcheckContextMenu.tsx` | 139 | Vorschlags-Popup (`SpellcheckContextMenuState`) |

---

## 10. Print-/Publishing-Engine (`src/presets/`)

| Modul | Zeilen | Funktionen |
|---|---|---|
| `kdpPaperback.ts` | 84 | `kdpPaperbackPreset: PrintPreset` (Amazon KDP: Trim-Größen, Ränder, Gutter-Regeln, Beschnitt) |
| `kdyPaperback.ts` | 66 | `kdyPaperbackPreset: PrintPreset` (türkisches KDY — als TODO markiert) |
| `layoutResolver.ts` | 112 | `getGutterStep`, `getGutterForPageCount`, `resolveLayout(preset, trimSizeId, pageCount, options?)` → pt-Auflösung |
| `orphanWidowDetector.ts` | 183 | `splitParagraphLines`, `detectWidowsAndOrphans(pages, layout)` — typografische Waisen/Runsen-Kontrolle |
| `pipeline.ts` | 300 | `compilePrintBook(nodes, settings, compileTarget, options?)`, `formatHeadingLocale`, intern: `extractManuscriptChapters`, `paginateChapters` |
| `printHtmlGenerator.ts` | 214 | `generatePrintBookHtml(pages, layout, options)` |
| `registry.ts` | 117 | `validatePreset(preset)`, Klasse `PresetRegistry` (`register`, `getPreset`, `getAllPresets`), `presetRegistry` |
| `units.ts` | 67 | `roundDecimals`, `toPt(length)`, `fromPt(pt, targetUnit)` |
| `validator.ts` | 162 | `validateCompiledBook(pages, preset, layout)` → `ValidationReport` |

**Pipeline-Reihenfolge:** Einheiten → Preset-Registry → Layout-Resolver → Waisen/Runsen → Paginierung → HTML → Validierung

---

## 11. Services (KI, LanguageTool)

### `aiService.ts` (262 Z.)

| Funktion | Beschreibung |
|---|---|
| `getStoredAISettings()` / `saveStoredAISettings(settings)` | Persistenz der KI-Einstellungen |
| `buildPrompt(options)` | Prompt-Aufbau (intern) |
| `executeAIRun(settings, options)` | OpenAI-kompatibel + Ollama-Fallback |
| `testAIConnection(settings)` | Verbindungstest |

### `chapterAnalysisService.ts` (296 Z.)

| Funktion | Beschreibung |
|---|---|
| `computeTextHash(text)` | FNV-1a-Hash |
| `estimateTokens(text)` | Token-Schätzung |
| `estimateAiCost(promptTokens, completionTokens, provider, model)` | Kosten-Schätzung |
| `parseStructuredAnalysisJson(raw)` | JSON-Parsing der KI-Antwort |
| `buildChapterAnalysisPrompt(sceneTitle, sceneText)` | Prompt für Szenenanalyse |
| `analyzeSceneWithCache(node, settings, aiSettings, forceRefresh)` | Analyse mit Hash-Cache |
| `buildBookProfile(nodes)` | Buchprofil-Aufbau |

### `languageToolService.ts` (82 Z.)

| Funktion | Beschreibung |
|---|---|
| `checkGrammarAndSpelling(plainText, lang='de', customEndpoint?)` | Chunked (≤20k Zeichen) |
| `mapLangCode(lang)` | Sprachcode-Mapping (intern) |

---

## 12. Utils (reine Logik)

### Text & Struktur

| Modul | Zeilen | Funktionen |
|---|---|---|
| `textUtils.ts` | 138 | `stripHtml`, `transformHtmlText`, `replaceTextInHtml`, `getWordCount`, `getCharCount`, `formatDecimal(value, language, fractionDigits)`, `getNormPageCount(content, basis)`, `htmlToManuscriptText` |
| `treeUtils.ts` | 131 | `isCategoryRoot`, `getNodeById`, `getChildren`, `getBreadcrumbs`, `getNodeDomain`, `getDescendantIds`, `isDescendantOf`, `isScene`, `isChapter`, `isNodeInTrash`, `resolveInitialSelectedNode` |
| `projectStats.ts` | 27 | `computeProjectStats(nodes)` |
| `compilerUtils.ts` | 28 | `buildManuscriptSequence(nodes)` |

### Analyse & Qualität

| Modul | Zeilen | Funktionen |
|---|---|---|
| `styleAnalyzer.ts` | 134 | `FILLER_WORDS` (de/en/tr), `LITERARY_SYNONYMS`, `analyzeStyle(text, lang, customDictionary)`, `getSynonymsForWord` |
| `typographyChecker.ts` | 369 | `checkTypography(text, options)`, `applyTypographyIssue`, `applyAllTypographyIssues`, `applyTypographyToEditor(editor, issue)` |
| `continuityCheck.ts` | 181 | `checkContinuity(nodes)`, `issuesForNode(issues, nodeId)`, `computeReferenceCleanup(node, nodes)` |

### Szenenkontext & Beziehungen

| Modul | Zeilen | Funktionen |
|---|---|---|
| `sceneContext.ts` | 223 | `buildManuscriptIndex`, `getManuscriptIndex`, `getSceneContext(nodes, sceneId, index)`, `getSceneLinks(scene, nodes)` |
| `storyTime.ts` | 50 | `formatStoryTime(story)`, `hasStoryTime(node)`, `compareStoryTime(a, b)` |
| `relationships.ts` | 397 | `RELATIONSHIP_TYPES`, `getRelationshipStyle`, `relationshipLabel`, `deriveRelationshipType`, `normalizeRelationship`, `createRelationshipId`, `collectRelationships`, `parseSceneIds`, `resolveSceneIds`, `toCharacterMeta`, `positionsFromSettings`, `getParallelEdgeLayout`, `computeAutoLayout(characters, rels, width, height)` |
| `corkboardConnections.ts` | 133 | `layoutCards(cards, rowTolerance)`, `buildConnections(cards, rowTolerance)` |

### Dashboard & Daten

| Modul | Zeilen | Funktionen |
|---|---|---|
| `dashboardUtils.ts` | 139 | `toDateKey`, `todayKey`, `getLastNDays`, `wordsWrittenOn`, `wordsWrittenToday`, `recordWords(settings, addedWords, now?)`, `isInTrash`, `isInManuscript`, `getManuscriptOverview`, `getRecentlyEdited`, `getMostRecentlyEditedNode` |
| `documentParser.ts` | 177 | `parseRtfToText(rtf)`, `parseOdtFile(file)`, `parseDocxFile(file)` (mammoth), `parseTxtFile(file)`, `parseDocumentFile(file)` |

### Export & Druck

| Modul | Zeilen | Funktionen |
|---|---|---|
| `bookPartsGenerator.ts` | 368 | `BOOK_PART_DEFINITIONS`, `generateImprintContent`, `generatePartContent(partType, options)`, `buildBookPartNodes(selectedParts, options, currentNodes)` |
| `epubGenerator.ts` | 525 | `extractEpubChapters`, `generateEpubBlob(nodes, settings, options)`, `escapeXml`, `htmlToValidXhtml`, `EPUB_STYLESHEET` |
| `printContentGenerator.ts` | 504 | `generateCoverHtml`, `generateTocHtml`, `generatePrintHtml(nodes, options)`, `paginatePrintContent`, `getPrintStyles`, `generateFullPrintDocument` |
| `printDocument.ts` | 99 | `executePrint(html)`, `fallbackIframePrint` |
| `coverHtmlGenerator.ts` | 256 | `generateCoverHtml(dimensions, design, options?)` |
| `spineCalculator.ts` | 111 | `PAPER_SPECIFICATIONS`, `calculateSpineWidth(pageCount, paperType)`, `calculateCoverDimensions` |
| `spreadUtils.ts` | 76 | `groupPagesIntoSpreads(pages)` |
| `royaltyCalculator.ts` | 173 | `KDP_RATES`, `calculateKdpPrintCost`, `calculateKdpRoyalty`, `calculateKdyRoyalty`, `calculateRoyaltyProjections` |
| `exportSnapshotEngine.ts` | 218 | `formatSnapshotDisplayDate`, `createProjectExportSnapshot`, `loadExportSnapshots`, `saveExportSnapshot`, `deleteExportSnapshot` |

### Persistenz

| Modul | Zeilen | Funktionen |
|---|---|---|
| `storageEngine.ts` | 447 | `getRecentProjects`, `saveRecentProject`, `removeRecentProject`, `hasStoredProject`, `cacheProjectLocally`, `clearActiveProject`, `saveProjectToIndexedDB`, `loadProjectFromIndexedDB`, `deleteProjectFromIndexedDB`, `exportProjectArchive` (ZIP), `exportProjectAsJson`, `saveBackupDirectoryHandle`, `getBackupDirectoryHandle`, `verifyDirectoryPermission`, `writeBackupToDirectoryHandle`, `getLastBackupTime`, `getBackupHealth`, `restoreProjectFromFile`, Aliase `exportProjectAsZip`, `importProjectFromZip` |

### Geräteidentität

| Modul | Zeilen | Funktionen |
|---|---|---|
| `deviceIdentity.ts` | 547 | `validateHardwareFacts`, `resolveDeviceIdentity`, `canonicalIdentityString`, `crc16`, `sha256Hex`, `formatDeviceCode`, `verifyDeviceCode`, `computeDeviceCode`, `getOrCreateInstallationId`, `buildDeviceInfoDocument`, `serializeDeviceInfo`, `validateDeviceInfoDocument`, `parseDeviceInfo`, Validierungen: `normalizeSerial/Manufacturer/Uuid`, `isPlaceholderValue`, `isPlausibleSerial`, `isValidUuid` |

---

## 13. Theme-System (`src/theme/themeRegistry.ts`, 362 Z.)

**Struktur:** 5 klassische Themes (`dark, obsidian, sepia, light, nord`) + 7 Familien × 2 Modi (hell/dunkel) = 19 Themes.

**Familien:** `neutral, luft, wasser, feuer, erde, nebel, schatten`

**Typen/Konstanten:** `CLASSIC_THEME_IDS`, `ClassicThemeId`, `THEME_FAMILIES`, `ThemeFamily`, `ColorMode`, `FamilyThemeId`, `ThemeName`, `COLOR_MODES`, `ThemeTokens`, `FAMILY_TOKENS`, `ThemeCssTokens`, `TOKEN_THEME_CLASS`, `ALL_THEME_CLASSES`, `ALL_THEME_IDS`, `THEME_STYLE_ELEMENT_ID`

**Funktionen:**

| Funktion | Beschreibung |
|---|---|
| `familyThemeId(family, mode)` | Theme-ID berechnen |
| `isFamilyThemeId(id)` / `isClassicThemeId(id)` | Type-Guards |
| `familyOf(id)` / `modeOf(id)` / `isDarkTheme(id)` | Ableitungen |
| `themeClassName(id)` | CSS-Klasse |
| `hexToRgb` / `rgbToHex` / `mix` / `shift` / `withAlpha` | Farb-Mathematik |
| `deriveTokens(...)` | Theme-Tokens ableiten |
| `buildThemeCss` | Generiertes Theme-Stylesheet |

---

## 14. Typen & Datenmodell (`src/types/`)

### `novel.ts` (233 Z.)

`NodeType`, `NodeStatus`, `Label`, `Snapshot`, `ProjectExportSnapshot`, `RelationshipType`, `CharacterRelationship`, `CharacterGraphPosition`, `CharacterTrait`, `CharacterProfile`, `LocationTrait`, `WorldProfile`, `ResearchSourceType`, `ResearchProfile`, `SceneComment`, `Footnote`, `DocumentNode`, `TreeNode`, `ViewMode`, `ProjectSettings`

### Weitere Domänentypen

| Datei | Inhalt |
|---|---|
| `ai.ts` | `AIProvider`, `AIAction`, `AISettings`, `DEFAULT_AI_SETTINGS`, `PROVIDER_DEFAULT_MODELS`, `PROVIDER_LABELS` |
| `aiAnalysis.ts` | `SceneAiAnalysis`, `CharacterAppearance`, `TensionPoint`, `BookProfile` |
| `bookParts.ts` | `BookPartCategory`, `BookPartType`, `LegalMarket`, `BookPartDefinition`, `BookPartGenerationOptions` |
| `cover.ts` | `PaperType`, `PaperSpecification`, `CoverDimensions`, `CoverDesign` |
| `printPreset.ts` | `Unit`, `Length`, `TrimSize`, `GutterStep`, `GutterRule`, `Margins`, `PrintPreset`, `PrintTarget`, `ResolvedLayout`, `BookPage`, `ValidationIssue`, `ValidationReport` |
| `electron.d.ts` | Electron-/Geräte-/Hardware-Ambient-Typen |

---

## 15. i18n (Internationalisierung)

| Modul | Zeilen | Inhalt |
|---|---|---|
| `src/i18n/index.ts` | 73 | `LOCALES` (9 Dicts), `SUPPORTED_LANGUAGES`, **`t(key, lang='de', replacements?)`** (Fallback de→en→Key), `TRANSLATIONS`-Proxy |
| `src/i18n/types.ts` | 25 | `Language`, `SupportedLanguage`, `LanguageOption`, `TranslationDictionary`, `Translations`, `Replacements` |
| `src/i18n/locales/*.json` | — | de, en, tr, fr, es, it, pt-BR, nl, pl |
| `helpContent.ts` | 947 | `HELP_CONTENT_DE/EN/TR/FR/ES`, `getHelpData(lang)` — 5-sprachige In-App-Hilfe |
| `scripts/extract_i18n.cjs` | — | Locale-Extraktion |
| `scripts/generate_all_locales.cjs` | — | Locale-Generierung |

**Schreibszenen-Sprachen:** UI-Sprachen (9) vs. Manuskript-Sprache (separat in Preferences).

---

## 16. Tests

**Runner:** Vitest + jsdom · **32 Dateien / 311 Tests** · Pattern: `src/**/*.test.{ts,tsx}`

| Bereich | Testdateien |
|---|---|
| **Stores** | `projectStore.test.ts`, `preferencesStore.test.ts` |
| **Utils** | `textUtils`, `treeUtils`, `projectStats`, `storyTime`, `dashboardUtils`, `relationships`, `corkboardConnections`, `sceneContext`, `typographyChecker`, `continuityCheck`, `bookPartsGenerator`, `spineCalculator`, `spreadUtils`, `epubGenerator`, `royaltyCalculator`, `printContentGenerator`, `exportSnapshotEngine`, `deviceIdentity` |
| **Presets** | `units`, `registry`, `layoutResolver`, `pipeline`, `validator`, `orphanWidowDetector` |
| **Spellcheck** | `tokenizer`, `engine`, `docText`, `MiraNovelSpellcheck` |
| **Services** | `chapterAnalysisService` |
| **Theme** | `themeRegistry` |
| **Components** | `CommandCenter.test.ts` |

**Ausführen:**
```bash
npm test          # vitest run
npm run test:watch
```

---

## Anhang: Dokumentation (`docs/`)

| Dokument | Thema |
|---|---|
| `print.md` | Druck-Feature |
| `connect.md`, `pinnwand-verbindungen.md`, `pinwand.md` | Beziehungs-/Verbindungsnetzwerk |
| `dashboard.md` | Dashboard |
| `dil.md`, `spellcheck.md` | Rechtschreibprüfung |
| `top.md` | Top-Leiste |
| `layout.md`, `format.md` | KDP/KDY-Druckpresets |
| `inteli.md`, `analyise.md`, `ergebnis.md` | Szenen-Intelligenz (KI) |
| `themes.md`, `themes-ergebnis.md` | Theme-System |
| `lizenz.md`, `lizenz-ergebnis.md` | Hardware-/Geräte-Identität |
| `riorisierung der Backlog.pdf` | Backlog-Priorisierung |
