import React, { useState, useRef, useEffect, useMemo } from "react";
import { Header } from "./components/Header"; import { BinderSidebar } from "./components/BinderSidebar";
import { MainContentView } from "./components/MainContentView"; import { AppModals } from "./components/AppModals";
import { SplashScreen } from "./components/SplashScreen";
import { CompositionModeOverlay } from "./components/CompositionModeOverlay"; import { StatusBar, SaveStatus } from "./components/StatusBar";
import { projectApi } from "./api/projectApi";
import { Binder, BinderNode, DocumentFrontmatter, DocumentMeta, Project } from "./types/project";
import { CodexEntry } from "./types/codex"; import { ViewMode } from "./types/viewMode";
import {
  createNode, appendNodeToBinder, renameNodeInBinder, moveNodeToTrashInBinder, restoreNodeFromTrash,
  permanentlyDeleteNode, emptyTrashInBinder, updateNodeInBinder, ensureStandardSections, smartAddNode, isSystemSectionNode,
  getNodeSectionType, isManuscriptRootNode
} from "./utils/binderOperations";
import { moveNodeInBinder, DropPosition } from "./utils/binderDragDrop"; import { useGlobalShortcuts } from "./hooks/useGlobalShortcuts";
import { applyTheme, getStoredTheme, toggleThemeMode } from "./themes"; import { loadStoredSettings, saveStoredSettings } from "./utils/settingsStorage";
import { getLastProject, setLastProject, getRecentProjects, removeRecentProject, RecentProject } from "./utils/recentProjects";
import { runProjectExclusive } from "./utils/projectOpenLock";
import { pickProjectFolder } from "./utils/nativeDialogs";
import { AppSettings } from "./types/settings"; import { useTranslation } from "react-i18next";
import { useHelp } from "./help";
import {
  buildUnifiedEntities,
  persistUnifiedEntities,
  syncCharacterToCodexEntry,
  syncWorldToCodexEntry,
  codexEntryToCharacterProfile,
  codexEntryToWorldProfile,
} from "./utils/entityCentralStore";
import {
  DEFAULT_CHARACTER_PROFILE,
  DEFAULT_WORLD_PROFILE,
  getCharacterProfile,
  getWorldProfile,
  setCharacterProfileInMeta,
  setWorldProfileInMeta,
} from "./utils/entityProfiles";
import { computeTextMetrics } from "./utils/textMetrics";
import { useAutoBackup } from "./hooks/useAutoBackup";
import { isTauriRuntime } from "./utils/isTauri";
import { RecoveryModal, RecoverableSessionData } from "./components/modals/RecoveryModal";
import { DictionaryManagerModal } from "./components/DictionaryManagerModal";

export const App: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [projectPath, setProjectPath] = useState<string | null>(null), [project, setProject] = useState<Project | null>(null);
  const [binder, setBinder] = useState<Binder | null>(null), [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("editor");

  const [docBody, setDocBody] = useState(""), [docFrontmatter, setDocFrontmatter] = useState<DocumentFrontmatter | null>(null), [docMeta, setDocMeta] = useState<DocumentMeta | null>(null);
  const [codexEntries, setCodexEntries] = useState<CodexEntry[]>([]);
  // Zentrale, einheitliche Datenquelle für alle Entitäten (Single Source of Truth)
  const unifiedEntities = useMemo(() => {
    return buildUnifiedEntities(binder?.nodes || [], codexEntries);
  }, [binder?.nodes, codexEntries]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved"), [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const lastSavedBody = useRef<string>("");
  const dirtyRef = useRef(false), changeCounterRef = useRef(0);

  const [isCompositionMode, setIsCompositionMode] = useState(false), [isTypewriterMode, setIsTypewriterMode] = useState(false);
  const [isCompileOpen, setIsCompileOpen] = useState(false), [isSearchOpen, setIsSearchOpen] = useState(false), [isSnapshotOpen, setIsSnapshotOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false), [isRoyaltyOpen, setIsRoyaltyOpen] = useState(false), [isCoverOpen, setIsCoverOpen] = useState(false), [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isDictionaryManagerOpen, setIsDictionaryManagerOpen] = useState(false);
  const [isBetaFeedbackOpen, setIsBetaFeedbackOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isCommandCenterOpen, setIsCommandCenterOpen] = useState(false), [isThemeOpen, setIsThemeOpen] = useState(false), [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { open: isHelpOpen, topicId: helpTopicId, showHelp: onOpenHelp, closeHelp: onCloseHelp } = useHelp();
  const [printDocs, setPrintDocs] = useState<Record<string, string>>({});
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false), [newProjectMode, setNewProjectMode] = useState<"create" | "open">("create"), [isScrivenerOpen, setIsScrivenerOpen] = useState(false);
  const [isStartupOpen, setIsStartupOpen] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [crashSessions, setCrashSessions] = useState<RecoverableSessionData[]>([]);
  const [lastProject, setLastProjectState] = useState<RecentProject | null>(getLastProject);
  const [recentProjects, setRecentProjectsState] = useState<RecentProject[]>(getRecentProjects);
  const [currentTheme, setCurrentTheme] = useState<string>(getStoredTheme), [appSettings, setAppSettings] = useState<AppSettings>(loadStoredSettings);

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setAppSettings((prev) => {
      const next = { ...prev, ...partial };
      saveStoredSettings(next);
      if (partial.typewriterMode !== undefined) setIsTypewriterMode(partial.typewriterMode);
      if (partial.uiLanguage && partial.uiLanguage !== i18n.language) i18n.changeLanguage(partial.uiLanguage);
      return next;
    });
  };

  useEffect(() => {
    applyTheme(currentTheme);
    if (appSettings.uiLanguage && i18n.language !== appSettings.uiLanguage) i18n.changeLanguage(appSettings.uiLanguage);
  }, [currentTheme, appSettings.uiLanguage]);

  useEffect(() => {
    setLastProjectState(getLastProject());
    setRecentProjectsState(getRecentProjects());
    if (isTauriRuntime()) {
      projectApi.checkCrashedSessions().then(setCrashSessions).catch(() => {});
    }
  }, []);

  useAutoBackup(project, projectPath, saveStatus);

  const autoSaveTimer = useRef<number | null>(null);
  const editorMetricsRef = useRef<{ words: number; chars: number } | null>(null);
  const textMetrics = useMemo(() => {
    if (editorMetricsRef.current) return editorMetricsRef.current;
    return computeTextMetrics(docBody);
  }, [docBody]);
  const words = textMetrics.words;
  const chars = textMetrics.chars;
  const selectNodeTokenRef = useRef(0);

  // Spiegel des aktuellen Zustands. Der Auto-Save läuft über einen Debounce-Timer,
  // der Callback hält aber einen Render-Snapshot fest - ohne diesen Spiegel würde
  // immer der Stand vor der letzten Änderung gespeichert (Text geht verloren).
  // docNodeId hält fest, zu welchem Dokument der Text im Editor gehört.
  const saveSnapshotRef = useRef({ projectPath, project, binder, docNodeId: activeNodeId, docBody, docFrontmatter, docMeta });
  saveSnapshotRef.current = { ...saveSnapshotRef.current, projectPath, project, binder, docNodeId: activeNodeId, docBody, docFrontmatter, docMeta };

  const handleSave = async () => {
    if (autoSaveTimer.current) { window.clearTimeout(autoSaveTimer.current); autoSaveTimer.current = null; }
    const snap = saveSnapshotRef.current;
    const path = snap.projectPath || projectPath;
    const proj = snap.project || project;
    const bnd = snap.binder || binder;
    const nodeId = snap.docNodeId || activeNodeId;
    const body = snap.docBody !== undefined ? snap.docBody : docBody;
    const fm = snap.docFrontmatter || docFrontmatter;
    const meta = snap.docMeta || docMeta;
    if (!path && !proj) return;
    const targetPath = path || "demo.miranovel";
    const node = bnd?.nodes.find((n) => n.id === nodeId) || binder?.nodes.find((n) => n.id === nodeId) || null;
    const metrics = editorMetricsRef.current ?? computeTextMetrics(body);
    const bodyWords = metrics.words;
    const bodyChars = metrics.chars;
    const token = changeCounterRef.current;
    setSaveStatus("saving");
    try {
      if (nodeId && (!node || (node.type !== "folder" && node.type !== "trash"))) {
        const baseFm = fm || { id: nodeId, language: proj?.settings.defaultLanguage || "de-DE", updatedAt: new Date().toISOString(), wordCount: bodyWords, charCount: bodyChars };
        const updatedFm = { ...baseFm, updatedAt: new Date().toISOString(), wordCount: bodyWords, charCount: bodyChars };
        const metaToSave: DocumentMeta = meta || {
          nodeId,
          synopsis: "",
          notes: "",
          keywords: [],
          targets: {},
          custom: {},
        };
        await projectApi.saveDocument(targetPath, nodeId, updatedFm, body, metaToSave);
        // Prüfen, ob noch dasselbe Dokument aktiv ist, bevor der UI-State für FM & Meta überschrieben wird
        if (activeNodeId === nodeId) {
          setDocFrontmatter(updatedFm);
          setDocMeta(metaToSave);
          lastSavedBody.current = body;
        }

        // Figuren- und Weltenbaudaten zentral und atomar mit dem Codex synchronisieren
        if (node) {
          const section = getNodeSectionType(bnd?.nodes || [], node);
          if (section === "characters") {
            const existingCodex = codexEntries.find((c) => c.id === nodeId);
            const updatedCodex = syncCharacterToCodexEntry(node, metaToSave, body, existingCodex);
            await projectApi.saveCodexEntry(targetPath, updatedCodex);
            setCodexEntries((prev) => [...prev.filter((c) => c.id !== nodeId), updatedCodex]);
          } else if (section === "world") {
            const existingCodex = codexEntries.find((c) => c.id === nodeId);
            const updatedCodex = syncWorldToCodexEntry(node, metaToSave, body, existingCodex);
            await projectApi.saveCodexEntry(targetPath, updatedCodex);
            setCodexEntries((prev) => [...prev.filter((c) => c.id !== nodeId), updatedCodex]);
          }
        }
      }
      if (proj && bnd) await projectApi.saveProject(targetPath, proj, bnd);
      if (changeCounterRef.current === token) {
        dirtyRef.current = false;
        setSaveStatus("saved");
        setLastSavedTime(new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
      } else {
        // Während des Speicherns wurde weitergeschrieben - der nächste Auto-Save übernimmt.
        setSaveStatus("unsaved");
      }
    } catch (err) {
      console.error("[MiraNovel] Fehler beim Speichern:", err);
      setSaveStatus("error");
    }
  };

  const handleUpdateProject = async (patch: Partial<Project>) => {
    if (!project || !projectPath) return;
    const nextProject: Project = {
      ...project,
      ...patch,
      settings: {
        ...project.settings,
        ...(patch.settings || {}),
        backup: {
          ...project.settings.backup,
          ...(patch.settings?.backup || {}),
        },
      },
    };
    setProject(nextProject);
    if (binder) {
      await projectApi.saveProject(projectPath, nextProject, binder);
    }
  };

  const handleRecoverSession = async (session: RecoverableSessionData) => {
    try {
      const containerPath = await projectApi.recoverSession(session.workDir, project?.title || "Wiederhergestelltes Projekt");
      setCrashSessions((prev) => prev.filter((s) => s.workDir !== session.workDir));
      await loadProjectByPath(containerPath || session.workDir);
      setIsStartupOpen(false);
    } catch (err) {
      alert("Fehler bei der Wiederherstellung: " + err);
    }
  };

  const handleDiscardSession = async (session: RecoverableSessionData) => {
    try {
      await projectApi.discardCrashedSession(session.workDir);
      setCrashSessions((prev) => prev.filter((s) => s.workDir !== session.workDir));
    } catch (err) {
      alert("Fehler beim Verwerfen der Sitzung: " + err);
    }
  };

  // Druckstudio: offene Aenderungen zuerst sichern und alle Textdokumente laden,
  // damit der Druck das gesamte Manuskript kennt (nicht nur die aktive Szene).
  // Fehlende Dokumente werden leer behandelt und lassen den Dialog nicht abstuerzen.
  const openPrintStudio = async () => {
    if (!projectPath || !binder) return;
    if (dirtyRef.current) await handleSave();
    const textNodes = binder.nodes.filter((n) => n.type === "text" && !n.deletedAt);
    const loaded = await Promise.all(
      textNodes.map(async (n) => {
        try {
          const [doc] = await projectApi.loadDocument(projectPath, n.id);
          return [n.id, doc.body] as const;
        } catch {
          return [n.id, ""] as const;
        }
      })
    );
    setPrintDocs(Object.fromEntries(loaded));
    setIsPrintOpen(true);
  };

  // Offene Änderungen noch sichern, wenn das Fenster geschlossen wird oder Tauri Close Requested empfängt.
  useEffect(() => {
    const flushPending = () => { if (dirtyRef.current) void handleSave(); };
    window.addEventListener("beforeunload", flushPending);

    let unlistenClose: (() => void) | null = null;
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
      import("@tauri-apps/api/window")
        .then(({ getCurrentWindow }) => {
          const appWin = getCurrentWindow();
          return appWin.onCloseRequested(async () => {
            try {
              if (dirtyRef.current) {
                await handleSave();
              }
            } catch (err) {
              console.error("Fehler beim Sichern vor Schließen:", err);
            }
          });
        })
        .then((unlisten) => {
          unlistenClose = unlisten;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeunload", flushPending);
      if (unlistenClose) unlistenClose();
      if (autoSaveTimer.current) { window.clearTimeout(autoSaveTimer.current); autoSaveTimer.current = null; }
      flushPending();
    };
  }, []);

  useGlobalShortcuts({
    onToggleCompile: () => { void handleSave(); setIsCompileOpen((p) => !p); }, onToggleSearch: () => setIsSearchOpen((p) => !p),
    onToggleSnapshot: () => setIsSnapshotOpen((p) => !p), onToggleCommandCenter: () => setIsCommandCenterOpen((p) => !p),
    onSave: () => { void handleSave(); }, onTogglePrint: () => { if (isPrintOpen) setIsPrintOpen(false); else void openPrintStudio(); },
  });

  const loadProjectByPath = async (path: string) => {
    // Falls ein anderes Projekt offen ist und noch ungespeicherte Änderungen hat: erst flushen!
    if (dirtyRef.current) {
      await handleSave();
    }
    // Ausstehenden Autosave-Timer zwingend abbrechen, damit er nicht ins neue Projekt schreibt
    if (autoSaveTimer.current) {
      window.clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = null;
    }
    // Zustand vorübergehend zurücksetzen
    setActiveNodeId(null);
    setDocBody("");
    setDocFrontmatter(null);
    setDocMeta(null);
    lastSavedBody.current = "";
    dirtyRef.current = false;

    return await runProjectExclusive(path, async () => {
      const [proj, bnd, resolvedPath] = await projectApi.openProject(path);
      const actualPath = resolvedPath || path;
      const safeBnd = ensureStandardSections(bnd);
      setProjectPath(actualPath); setProject(proj); setBinder(safeBnd);
      const loadedCodex = await projectApi.listCodexEntries(actualPath);

      // Vorhandene Figuren- und Weltenbaudaten aus docs/*.meta.json in den Codex einpflegen, falls dort noch nicht vorhanden
      for (const node of safeBnd.nodes) {
        if (node.type !== "text") continue;
        const section = getNodeSectionType(safeBnd.nodes, node);
        if (section === "characters" || section === "world") {
          const matching = loadedCodex.find((c) => c.id === node.id);
          const hasFields = matching?.fields && Object.keys(matching.fields).length > 0;
          if (!matching || !hasFields) {
            try {
              const [doc, meta] = await projectApi.loadDocument(actualPath, node.id);
              if (section === "characters" && meta?.custom?.characterProfile) {
                const synced = syncCharacterToCodexEntry(node, meta, doc.body, matching);
                await projectApi.saveCodexEntry(actualPath, synced);
                const idx = loadedCodex.findIndex((c) => c.id === node.id);
                if (idx >= 0) loadedCodex[idx] = synced;
                else loadedCodex.push(synced);
              } else if (section === "world" && meta?.custom?.worldProfile) {
                const synced = syncWorldToCodexEntry(node, meta, doc.body, matching);
                await projectApi.saveCodexEntry(actualPath, synced);
                const idx = loadedCodex.findIndex((c) => c.id === node.id);
                if (idx >= 0) loadedCodex[idx] = synced;
                else loadedCodex.push(synced);
              }
            } catch {
              // Ignorieren falls Dokument noch nicht existiert
            }
          }
        }
      }

      const unified = buildUnifiedEntities(safeBnd.nodes, loadedCodex);
      setCodexEntries(unified);
      void persistUnifiedEntities(actualPath, unified);
      setLastProject(actualPath, proj.title);
      setLastProjectState(getLastProject());
      setRecentProjectsState(getRecentProjects());
      setIsStartupOpen(false);
      const firstText = safeBnd.nodes.find((n) => n.type === "text");
      if (firstText) await selectNode(actualPath, firstText.id);
    });
  };

  const handleRemoveRecent = (path: string) => {
    removeRecentProject(path);
    setLastProjectState(getLastProject());
    setRecentProjectsState(getRecentProjects());
  };

  const selectNode = async (path: string, nodeId: string) => {
    // Offene Änderungen des aktuellen Dokuments zuerst schreiben, sonst gehen sie beim Wechsel verloren.
    if (dirtyRef.current) await handleSave();

    // Eindeutiger Request-Token, um Race Conditions bei schnellem Dokumentwechsel zu verhindern
    const reqToken = ++selectNodeTokenRef.current;

    // Wenn von globalen Ansichten (z. B. Codex, Zeitachse, Dashboard) ein Binder-Knoten gewählt wird,
    // oder wenn der Manuskript-Hauptordner gewählt wird, schalten wir auf 'editor' um,
    // damit der jeweilige Dokument- oder Übersichts-Inhalt sofort sichtbar wird.
    const targetNode = (binder?.nodes || []).find((n) => n.id === nodeId);
    if (
      viewMode === "codex" ||
      viewMode === "timeline" ||
      viewMode === "intelligence" ||
      viewMode === "dashboard" ||
      (targetNode && isManuscriptRootNode(binder?.nodes || [], targetNode) && viewMode !== "corkboard" && viewMode !== "outliner")
    ) {
      setViewMode("editor");
    }
    try {
      const [parsedDoc, rawMeta] = await projectApi.loadDocument(path, nodeId);
      if (reqToken !== selectNodeTokenRef.current) return;

      const safeMeta: DocumentMeta = rawMeta || {
        nodeId,
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
      };
      setActiveNodeId(nodeId);
      setDocFrontmatter(parsedDoc.frontmatter);
      editorMetricsRef.current = {
        words: parsedDoc.frontmatter.wordCount || computeTextMetrics(parsedDoc.body).words,
        chars: parsedDoc.frontmatter.charCount || computeTextMetrics(parsedDoc.body).chars,
      };
      setDocBody(parsedDoc.body);
      setDocMeta(safeMeta);
      saveSnapshotRef.current = { ...saveSnapshotRef.current, docNodeId: nodeId, docBody: parsedDoc.body, docFrontmatter: parsedDoc.frontmatter, docMeta: safeMeta };
      lastSavedBody.current = parsedDoc.body;
      dirtyRef.current = false;
      setSaveStatus("saved");
      if (autoSaveTimer.current) { window.clearTimeout(autoSaveTimer.current); autoSaveTimer.current = null; }
      setLastSavedTime(new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      if (reqToken !== selectNodeTokenRef.current) return;

      const fallbackMeta: DocumentMeta = {
        nodeId,
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
      };
      setActiveNodeId(nodeId);
      setDocBody("");
      editorMetricsRef.current = { words: 0, chars: 0 };
      setDocMeta(fallbackMeta);
      setDocFrontmatter(null);
      saveSnapshotRef.current = { ...saveSnapshotRef.current, docNodeId: nodeId, docBody: "", docFrontmatter: null, docMeta: fallbackMeta };
      lastSavedBody.current = "";
      dirtyRef.current = false;
      setSaveStatus("saved");
    }
  };

  const triggerAutoSave = () => {
    changeCounterRef.current += 1;
    dirtyRef.current = true;
    setSaveStatus("unsaved");
    if (autoSaveTimer.current) window.clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = window.setTimeout(() => { autoSaveTimer.current = null; void handleSave(); }, 1500);
  };

  const handleBodyChange = (newBody: string, counts?: { words: number; chars: number }) => {
    saveSnapshotRef.current.docNodeId = activeNodeId;
    saveSnapshotRef.current.docBody = newBody;
    editorMetricsRef.current = counts ?? computeTextMetrics(newBody);
    setDocBody(newBody);
    if (newBody !== lastSavedBody.current) triggerAutoSave();
  };
  const handleMetaChange = (newMeta: DocumentMeta) => {
    saveSnapshotRef.current.docNodeId = activeNodeId;
    saveSnapshotRef.current.docMeta = newMeta;
    setDocMeta(newMeta);
    triggerAutoSave();
  };

  const handleSmartAdd = async (targetId?: string | null) => {
    if (!binder || !projectPath) return;
    const { binder: updated, newNode } = smartAddNode(binder, targetId ?? activeNodeId);
    setBinder(updated);
    await projectApi.saveProject(projectPath, project!, updated);
    if (newNode.type === "text") {
      const defaultFm = {
        id: newNode.id,
        language: project?.settings.defaultLanguage || "de-DE",
        updatedAt: new Date().toISOString(),
        wordCount: 0,
        charCount: 0,
      };
      const defaultMeta: DocumentMeta = {
        nodeId: newNode.id,
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
      };
      // Falls Figur oder Schauplatz im Binder angelegt: sofort mit zentralem Codex synchronisieren
      const section = getNodeSectionType(updated.nodes, newNode);
      if (section === "characters") {
        const charMeta = setCharacterProfileInMeta(defaultMeta, newNode.id, DEFAULT_CHARACTER_PROFILE);
        await projectApi.saveDocument(projectPath, newNode.id, defaultFm, "", charMeta);
        const charEntry = syncCharacterToCodexEntry(newNode, charMeta, "", null);
        await projectApi.saveCodexEntry(projectPath, charEntry);
        setCodexEntries((prev) => [...prev.filter((c) => c.id !== charEntry.id), charEntry]);
      } else if (section === "world") {
        const worldMeta = setWorldProfileInMeta(defaultMeta, newNode.id, DEFAULT_WORLD_PROFILE);
        await projectApi.saveDocument(projectPath, newNode.id, defaultFm, "", worldMeta);
        const locEntry = syncWorldToCodexEntry(newNode, worldMeta, "", null);
        await projectApi.saveCodexEntry(projectPath, locEntry);
        setCodexEntries((prev) => [...prev.filter((c) => c.id !== locEntry.id), locEntry]);
      } else {
        await projectApi.saveDocument(projectPath, newNode.id, defaultFm, "", defaultMeta);
      }

      await selectNode(projectPath, newNode.id);
    } else {
      setActiveNodeId(newNode.id);
    }
  };

  const handleAddFolder = async (parentId?: string | null) => { if (!binder || !projectPath) return; const updated = appendNodeToBinder(binder, createNode("folder", "Neuer Ordner", parentId ?? null, true)); setBinder(updated); await projectApi.saveProject(projectPath, project!, updated); };
  const handleRenameNode = async (id: string, title: string) => {
    if (!binder || !projectPath || isSystemSectionNode(binder.nodes.find((n) => n.id === id))) return;
    const updated = renameNodeInBinder(binder, id, title);
    setBinder(updated);
    await projectApi.saveProject(projectPath, project!, updated);
    const codex = codexEntries.find((c) => c.id === id);
    if (codex && codex.name !== title) {
      const updatedCodex = { ...codex, name: title };
      await projectApi.saveCodexEntry(projectPath, updatedCodex);
      setCodexEntries((prev) => prev.map((c) => (c.id === id ? updatedCodex : c)));
    } else if (!codex) {
      const targetNode = updated.nodes.find((n) => n.id === id);
      const section = getNodeSectionType(updated.nodes, targetNode || null);
      if (section === "characters" || section === "world") {
        const newCodex: CodexEntry = {
          id,
          category: section === "characters" ? "character" : "location",
          name: title,
          aliases: [],
          tags: [],
          fields: {},
          body: "",
        };
        await projectApi.saveCodexEntry(projectPath, newCodex);
        setCodexEntries((prev) => [...prev, newCodex]);
      }
    }
  };
  const handleDeleteNode = async (id: string) => { if (!binder || !projectPath || isSystemSectionNode(binder.nodes.find((n) => n.id === id))) return; const updated = moveNodeToTrashInBinder(binder, id); setBinder(updated); await projectApi.saveProject(projectPath, project!, updated); };
  const handleRestoreNode = async (id: string) => { if (!binder || !projectPath) return; const updated = restoreNodeFromTrash(binder, id); setBinder(updated); await projectApi.saveProject(projectPath, project!, updated); await selectNode(projectPath, id); };
  const handlePermanentDelete = async (id: string) => {
    if (!binder || !projectPath || isSystemSectionNode(binder.nodes.find((n) => n.id === id))) return;
    const updated = permanentlyDeleteNode(binder, id);
    setBinder(updated);
    await projectApi.saveProject(projectPath, project!, updated);
    await projectApi.deleteCodexEntry(projectPath, id);
    setCodexEntries((prev) => prev.filter((c) => c.id !== id));
    const tr = updated.nodes.find((n) => n.type === "trash");
    if (tr) setActiveNodeId(tr.id);
  };
  const handleEmptyTrash = async () => {
    if (!binder || !projectPath) return;
    const trashedNodes = binder.nodes.filter(
      (n) => n.type !== "trash" && getNodeSectionType(binder.nodes, n) === "trash"
    );
    const updated = emptyTrashInBinder(binder);
    setBinder(updated);
    await projectApi.saveProject(projectPath, project!, updated);
    for (const tn of trashedNodes) {
      await projectApi.deleteCodexEntry(projectPath, tn.id);
    }
    setCodexEntries((prev) => prev.filter((c) => !trashedNodes.some((tn) => tn.id === c.id)));
    const tr = updated.nodes.find((n) => n.type === "trash");
    if (tr) setActiveNodeId(tr.id);
  };
  const handleMoveNode = async (sourceId: string, targetId: string, pos: DropPosition) => { if (!binder || !projectPath) return; const updated = moveNodeInBinder(binder, sourceId, targetId, pos); setBinder(updated); await projectApi.saveProject(projectPath, project!, updated); };
  const handleUpdateNode = async (fields: Partial<BinderNode>) => { if (!binder || !projectPath || !activeNodeId) return; const updated = updateNodeInBinder(binder, activeNodeId, fields); setBinder(updated); await projectApi.saveProject(projectPath, project!, updated); };

  const activeNode = binder?.nodes.find((n) => n.id === activeNodeId) || null;

  const handleViewModeChange = (mode: ViewMode) => {
    if (dirtyRef.current) {
      void handleSave();
    }
    setViewMode(mode);
  };

  const handleSaveCodex = async (e: CodexEntry) => {
    if (!projectPath) return;
    await projectApi.saveCodexEntry(projectPath, e);
    setCodexEntries((prev) => [...prev.filter((c) => c.id !== e.id), e]);
    if (binder) {
      const matchingNode = binder.nodes.find((n) => n.id === e.id);
      if (matchingNode && matchingNode.title !== e.name) {
        const updatedBinder = renameNodeInBinder(binder, e.id, e.name);
        setBinder(updatedBinder);
        await projectApi.saveProject(projectPath, project!, updatedBinder);
      } else if (!matchingNode && (e.category === "character" || e.category === "location")) {
        const parentId = e.category === "character" ? "n_chars" : "n_world";
        const parentExists = binder.nodes.some((n) => n.id === parentId);
        if (parentExists) {
          const icon = e.category === "character" ? "user" : "map-pin";
          const newNode = createNode("text", e.name, parentId, false, icon);
          newNode.id = e.id;
          const updatedBinder = appendNodeToBinder(binder, newNode);
          setBinder(updatedBinder);
          await projectApi.saveProject(projectPath, project!, updatedBinder);
        }
      }

      // Synchronisiere Codex-Änderungen in das entsprechende Dokument (docMeta & docBody)
      if (matchingNode || e.category === "character" || e.category === "location") {
        const targetId = e.id;
        let existingMeta: DocumentMeta = {
          nodeId: targetId,
          synopsis: "",
          notes: "",
          keywords: [],
          targets: {},
          custom: {},
        };
        try {
          const [, loadedMeta] = await projectApi.loadDocument(projectPath, targetId);
          if (loadedMeta) existingMeta = loadedMeta;
        } catch {
          // Fallback
        }
        let updatedMeta = existingMeta;
        if (e.category === "character") {
          const newProfile = codexEntryToCharacterProfile(e, getCharacterProfile(existingMeta));
          updatedMeta = setCharacterProfileInMeta(existingMeta, targetId, newProfile);
        } else if (e.category === "location") {
          const newProfile = codexEntryToWorldProfile(e, getWorldProfile(existingMeta));
          updatedMeta = setWorldProfileInMeta(existingMeta, targetId, newProfile);
        }
        const defaultFm = {
          id: targetId,
          language: project?.settings.defaultLanguage || "de-DE",
          updatedAt: new Date().toISOString(),
          wordCount: (e.body || "").trim().length > 0 ? (e.body || "").trim().split(/\s+/).length : 0,
          charCount: (e.body || "").length,
        };
        await projectApi.saveDocument(projectPath, targetId, defaultFm, e.body || "", updatedMeta);

        if (activeNodeId === targetId) {
          setDocMeta(updatedMeta);
          setDocBody(e.body || "");
        }
      }
    }
  };

  const handleOpenEntity = (entry: CodexEntry) => {
    if (dirtyRef.current) void handleSave();
    const node = binder?.nodes.find((n) => n.id === entry.id);
    if (node && projectPath) {
      void selectNode(projectPath, node.id);
      return;
    }
    setViewMode("codex");
  };

  const handleOpenProjectPicker = async (initialPath?: string) => {
    if (initialPath) {
      await loadProjectByPath(initialPath);
      setIsStartupOpen(false);
      setIsNewProjectOpen(false);
      return;
    }
    try {
      const picked = await pickProjectFolder(
        t("project.selectProjectDir", "Projektordner auswählen (.miranovel)")
      );
      if (picked) {
        await loadProjectByPath(picked);
        setIsStartupOpen(false);
        setIsNewProjectOpen(false);
      }
    } catch {
      setNewProjectMode("open");
      setIsStartupOpen(false);
      setIsNewProjectOpen(true);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden">
      <Header
        project={project} onSave={handleSave} isSaving={saveStatus === "saving"} saveStatus={saveStatus} wordCount={words}
        viewMode={viewMode} onChangeViewMode={handleViewModeChange} onOpenThemeModal={() => setIsThemeOpen(true)}
        onOpenCompile={() => { handleSave(); setIsCompileOpen(true); }} onOpenSearch={() => setIsSearchOpen(true)} onOpenSnapshot={() => setIsSnapshotOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)} onOpenCommandCenter={() => setIsCommandCenterOpen(true)} onOpenRoyalty={() => setIsRoyaltyOpen(true)}
        onOpenCover={() => setIsCoverOpen(true)} onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenDictionaryManager={() => setIsDictionaryManagerOpen(true)}
        onNewProject={() => { setNewProjectMode("create"); setIsNewProjectOpen(true); }} onOpenProject={() => void handleOpenProjectPicker()}
        onImportScrivener={() => setIsScrivenerOpen(true)}
        currentTheme={currentTheme} onToggleThemeMode={() => setCurrentTheme((prev) => toggleThemeMode(prev))}
        onNewText={() => handleSmartAdd()} onNewFolder={() => handleAddFolder()} hasActiveDoc={Boolean(activeNodeId)}
        onToggleComposition={() => setIsCompositionMode((p) => !p)} onToggleTypewriter={() => setIsTypewriterMode((p) => !p)}
        onPrint={() => void openPrintStudio()}
        onOpenHelp={() => onOpenHelp()}
        onOpenAbout={() => setIsAboutOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        {binder && (
          <BinderSidebar
            nodes={binder.nodes} activeNodeId={activeNodeId}
            onSelectNode={(id) => selectNode(projectPath!, id)} onSmartAdd={handleSmartAdd}
            onAddFolder={handleAddFolder} onRenameNode={handleRenameNode}
            onDeleteNode={handleDeleteNode} onMoveNode={handleMoveNode} project={project}
            onRestoreNode={handleRestoreNode} onPermanentlyDeleteNode={handlePermanentDelete}
          />
        )}

        <MainContentView
          viewMode={viewMode} project={project} projectPath={projectPath} binder={binder}
          activeNode={activeNode} docBody={docBody} docMeta={docMeta} words={words} chars={chars}
          isCompositionMode={isCompositionMode} onToggleComposition={() => setIsCompositionMode(!isCompositionMode)}
          isTypewriterMode={isTypewriterMode} onToggleTypewriter={() => setIsTypewriterMode(!isTypewriterMode)}
          onChangeBody={handleBodyChange} onChangeMeta={handleMetaChange} onUpdateNode={handleUpdateNode}
          onRenameTitle={(t) => activeNode && handleRenameNode(activeNode.id, t)}
          onSelectNode={(id) => selectNode(projectPath!, id)} onSmartAdd={handleSmartAdd} setViewMode={handleViewModeChange}
          codexEntries={unifiedEntities}
          onSaveCodex={handleSaveCodex}
          onOpenEntity={handleOpenEntity}
          onDeleteCodex={async (id) => {
            if (!projectPath) return;
            await projectApi.deleteCodexEntry(projectPath, id);
            setCodexEntries((prev) => prev.filter((c) => c.id !== id));
            if (binder) {
              const matchingNode = binder.nodes.find((n) => n.id === id);
              if (matchingNode && !isSystemSectionNode(matchingNode)) {
                const updatedBinder = permanentlyDeleteNode(binder, id);
                setBinder(updatedBinder);
                await projectApi.saveProject(projectPath, project!, updatedBinder);
              }
            }
          }}
          settings={appSettings} onRestoreNode={handleRestoreNode} onPermanentlyDeleteNode={handlePermanentDelete} onEmptyTrash={handleEmptyTrash}
        />
      </div>

      {isCompositionMode && activeNode && (
        <CompositionModeOverlay
          title={activeNode.title} body={docBody} documentId={activeNode.id} onChangeBody={handleBodyChange} onExit={() => setIsCompositionMode(false)}
          isTypewriterMode={isTypewriterMode} onToggleTypewriter={() => setIsTypewriterMode(!isTypewriterMode)} words={words} settings={appSettings}
          codexEntries={unifiedEntities}
          onSaveCodex={handleSaveCodex}
          onOpenEntity={handleOpenEntity}
          onLookupDictionary={() => setIsCompositionMode(false)}
        />
      )}

      {project && (
        <StatusBar
          activeNodeTitle={activeNode?.title || null} wordCount={words} charCount={chars}
          saveStatus={saveStatus} lastSavedTime={lastSavedTime} onManualSave={handleSave}
        />
      )}

      <AppModals
        project={project} projectPath={projectPath} activeNodeId={activeNodeId} docBody={docBody} nodes={binder?.nodes || []}
        isCompileOpen={isCompileOpen} onCloseCompile={() => setIsCompileOpen(false)} isSnapshotOpen={isSnapshotOpen} onCloseSnapshot={() => setIsSnapshotOpen(false)}
        onRestoreSnapshot={(restored) => setDocBody(restored)} isSearchOpen={isSearchOpen} onCloseSearch={() => setIsSearchOpen(false)}
        onSelectNode={(nodeId) => selectNode(projectPath!, nodeId)} isStatsOpen={isStatsOpen} onCloseStats={() => setIsStatsOpen(false)}
        isRoyaltyOpen={isRoyaltyOpen} onCloseRoyalty={() => setIsRoyaltyOpen(false)} isCoverOpen={isCoverOpen} onCloseCover={() => setIsCoverOpen(false)}
        isCommandCenterOpen={isCommandCenterOpen} onCloseCommandCenter={() => setIsCommandCenterOpen(false)} isThemeOpen={isThemeOpen} onCloseTheme={() => setIsThemeOpen(false)}
        isSettingsOpen={isSettingsOpen} onCloseSettings={() => setIsSettingsOpen(false)} settings={appSettings} onUpdateSettings={handleUpdateSettings}
        currentTheme={currentTheme} onSelectTheme={(t) => setCurrentTheme(t)} isPrintOpen={isPrintOpen} onClosePrint={() => setIsPrintOpen(false)} onOpenPrint={() => void openPrintStudio()}
        docs={printDocs}
        onOpenCompile={() => { void handleSave(); setIsCompileOpen(true); }} onOpenSnapshot={() => setIsSnapshotOpen(true)} onOpenSearch={() => setIsSearchOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)} onOpenRoyalty={() => setIsRoyaltyOpen(true)} onOpenCover={() => setIsCoverOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)} onOpenTheme={() => setIsThemeOpen(true)} onToggleThemeMode={() => setCurrentTheme((prev) => toggleThemeMode(prev))}
        isBetaFeedbackOpen={isBetaFeedbackOpen} onCloseBetaFeedback={() => setIsBetaFeedbackOpen(false)} onOpenBetaFeedback={() => setIsBetaFeedbackOpen(true)}
        isAboutOpen={isAboutOpen} onCloseAbout={() => setIsAboutOpen(false)} onOpenAbout={() => setIsAboutOpen(true)}
        onOpenHelp={() => onOpenHelp()} isHelpOpen={isHelpOpen} onCloseHelp={onCloseHelp} helpTopicId={helpTopicId} helpLanguage={appSettings.uiLanguage || i18n.language}
        isNewProjectOpen={isNewProjectOpen} onCloseNewProject={() => { setIsNewProjectOpen(false); if (!project) setIsStartupOpen(true); }} newProjectMode={newProjectMode}
        isScrivenerOpen={isScrivenerOpen} onCloseScrivener={() => { setIsScrivenerOpen(false); if (!project) setIsStartupOpen(true); }} onOpenScrivener={() => { setIsStartupOpen(false); setIsScrivenerOpen(true); }}
        onChangeViewMode={handleViewModeChange} onAddText={() => handleSmartAdd()} onAddFolder={() => handleAddFolder()} currentWordCount={words}
        onOpenProject={async (path) => { await loadProjectByPath(path); setIsNewProjectOpen(false); setIsStartupOpen(false); }}
        onCreateProject={async (dir, tit, aut) => { try { await loadProjectByPath(await projectApi.createProject(dir, tit, aut)); setIsNewProjectOpen(false); setIsStartupOpen(false); } catch (err) { alert("Fehler: " + err); } }}
        onImportScrivener={async (scriv, dir) => { try { await loadProjectByPath(await projectApi.importScrivenerProject(scriv, dir)); setIsScrivenerOpen(false); setIsStartupOpen(false); } catch (err) { alert("Import-Fehler: " + err); } }}
        isStartupOpen={isStartupOpen} lastProject={lastProject} recentProjects={recentProjects}
        onContinueProject={(p) => loadProjectByPath(p)}
        onOpenNewProject={() => { setNewProjectMode("create"); setIsStartupOpen(false); setIsNewProjectOpen(true); }}
        onOpenExistingProject={handleOpenProjectPicker}
        onRemoveRecentProject={handleRemoveRecent}
        onUpdateProject={handleUpdateProject}
      />

      {crashSessions.length > 0 && (
        <RecoveryModal
          sessions={crashSessions}
          onRecover={handleRecoverSession}
          onDiscard={handleDiscardSession}
          onClose={() => setCrashSessions([])}
        />
      )}

      <DictionaryManagerModal
        isOpen={isDictionaryManagerOpen}
        onClose={() => setIsDictionaryManagerOpen(false)}
      />

      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} durationMs={5000} />
      )}
    </div>
  );
};

export default App;
