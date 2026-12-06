import React from "react";
import { ViewMode } from "../types/viewMode";
import { Binder, BinderNode, DocumentMeta, Project } from "../types/project";
import { AppSettings } from "../types/settings";
import { CodexEntry } from "../types/codex";
import { getNodeSectionType, isManuscriptRootNode } from "../utils/binderOperations";
import { SplitEditorContainer } from "./SplitEditorContainer";
import { InspectorSidebar } from "./InspectorSidebar";
import { CompositeView } from "./CompositeView";
import { CorkboardView } from "./CorkboardView";
import { OutlinerView } from "./OutlinerView";
import { CodexView } from "./CodexView";
import { TimelineView } from "./TimelineView";
import { DashboardView } from "./DashboardView";
import { CharacterEditorView } from "./character/CharacterEditorView";
import { WorldEditorView } from "./world/WorldEditorView";
import { ResearchEditorView } from "./research/ResearchEditorView";
import { TrashView } from "./trash/TrashView";
import { SceneIntelligenceView } from "./intelligence/SceneIntelligenceView";
import { AtlasView } from "./atlas/AtlasView";
import { ViewErrorBoundary } from "./ui/ViewErrorBoundary";

interface MainContentViewProps {
  viewMode: ViewMode;
  project: Project | null;
  projectPath: string | null;
  binder: Binder | null;
  activeNode: BinderNode | null;
  docBody: string;
  docMeta: DocumentMeta | null;
  words: number;
  chars: number;
  isCompositionMode: boolean;
  onToggleComposition: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  onChangeBody: (newBody: string, counts?: { words: number; chars: number }) => void;
  onChangeMeta: (meta: DocumentMeta) => void;
  onUpdateNode: (fields: Partial<BinderNode>) => void;
  onRenameTitle: (title: string) => void;
  onSelectNode: (nodeId: string) => void;
  onSmartAdd: (targetId?: string | null) => void;
  setViewMode: (vm: ViewMode) => void;
  codexEntries: CodexEntry[];
  onSaveCodex: (entry: CodexEntry) => void | Promise<void>;
  onDeleteCodex: (id: string) => void;
  onOpenEntity?: (entry: CodexEntry) => void;
  settings?: AppSettings;
  onRestoreNode?: (nodeId: string) => void;
  onPermanentlyDeleteNode?: (nodeId: string) => void;
  onEmptyTrash?: () => void;
}

export const MainContentView: React.FC<MainContentViewProps> = ({
  viewMode, project, projectPath, binder, activeNode, docBody, docMeta, words, chars,
  isCompositionMode, onToggleComposition, isTypewriterMode, onToggleTypewriter,
  onChangeBody, onChangeMeta, onUpdateNode, onRenameTitle, onSelectNode, onSmartAdd,
  setViewMode, codexEntries, onSaveCodex, onDeleteCodex, onOpenEntity, settings,
  onRestoreNode, onPermanentlyDeleteNode, onEmptyTrash,
}) => {
  const nodes = binder?.nodes || [];
  const sectionType = getNodeSectionType(nodes, activeNode);

  // Reale Gesamtwortzahl des Manuskripts laden
  const [projectWordCount, setProjectWordCount] = React.useState<number>(words);
  const [dictionaryQuery, setDictionaryQuery] = React.useState<{ word: string; timestamp: number } | null>(null);

  const handleLookupDictionary = React.useCallback((word: string) => {
    setDictionaryQuery({ word: word.trim(), timestamp: Date.now() });
  }, []);

  React.useEffect(() => {
    if (!projectPath) return;
    let isMounted = true;
    import("../api/projectApi").then(({ projectApi }) => {
      projectApi
        .getManuscriptStats(projectPath)
        .then((stats) => {
          if (isMounted && stats) {
            setProjectWordCount(stats.totalWords);
          }
        })
        .catch(() => {
          projectApi
            .getHistorySummary(projectPath)
            .then((h) => {
              if (isMounted && h && h.totalWordsWritten > 0) {
                setProjectWordCount(Number(h.totalWordsWritten));
              }
            })
            .catch(() => {});
        });
    });
    return () => {
      isMounted = false;
    };
  }, [projectPath, binder]);

  // Pinnwand-Zielordner: Wenn Ordner gewählt, dessen Kinder anzeigen; wenn Text, Elternordner nutzen
  const corkboardParentId = React.useMemo(() => {
    if (activeNode?.type === "folder" && activeNode.id !== "n_trash") {
      return activeNode.id;
    }
    if (activeNode?.parentId) {
      return activeNode.parentId;
    }
    const firstChapter = nodes.find(
      (n) => n.type === "folder" && n.id !== "n_manuscript" && getNodeSectionType(nodes, n) === "manuscript"
    );
    return firstChapter ? firstChapter.id : null;
  }, [activeNode, nodes]);

  // Verfügbare Figuren für Character-Beziehungen und POV (aus der zentralen Single Source of Truth)
  const availableCharacters = React.useMemo(() => {
    return codexEntries
      .filter((c) => c.category === "character")
      .map((c) => ({ id: c.id, name: c.name }));
  }, [codexEntries]);

  if (viewMode === "composite") {
    if (!binder) {
      return (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Projektstruktur wird geladen...
        </div>
      );
    }
    return (
      <ViewErrorBoundary viewName="Verbundansicht" onFallbackToEditor={() => setViewMode("editor")}>
        <CompositeView
          nodes={nodes}
          activeNode={activeNode}
          body={docBody}
          onChangeBody={(newBody: string, w: number, c: number) => onChangeBody(newBody, { words: w, chars: c })}
          onSelectNode={onSelectNode}
          wordCount={words}
          charCount={chars}
          projectPath={projectPath}
        />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "corkboard") {
    if (!binder) {
      return (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Projektstruktur wird geladen...
        </div>
      );
    }
    return (
      <ViewErrorBoundary viewName="Pinnwand" onFallbackToEditor={() => setViewMode("editor")}>
        <CorkboardView
          nodes={nodes}
          activeParentId={corkboardParentId}
          onSelectNode={(id) => {
            onSelectNode(id);
            setViewMode("editor");
          }}
          onAddText={() => onSmartAdd(corkboardParentId)}
          project={project}
          projectPath={projectPath}
          activeNode={activeNode}
          docMeta={docMeta}
        />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "outliner") {
    if (!binder) {
      return (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Projektstruktur wird geladen...
        </div>
      );
    }
    return (
      <ViewErrorBoundary viewName="Gliederung" onFallbackToEditor={() => setViewMode("editor")}>
        <OutlinerView nodes={nodes} onSelectNode={(id) => { onSelectNode(id); setViewMode("editor"); }} project={project} />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "codex") {
    return (
      <ViewErrorBoundary viewName="Codex" onFallbackToEditor={() => setViewMode("editor")}>
        <CodexView entries={codexEntries} onSaveEntry={onSaveCodex} onDeleteEntry={onDeleteCodex} />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "intelligence") {
    return (
      <ViewErrorBoundary viewName="Szenen-Intelligenz" onFallbackToEditor={() => setViewMode("editor")}>
        <SceneIntelligenceView
          project={project}
          binder={binder}
          activeNode={activeNode}
          docBody={docBody}
          docMeta={docMeta}
          codexEntries={codexEntries}
          words={words}
          chars={chars}
          onSelectNode={onSelectNode}
          setViewMode={setViewMode}
          onChangeMeta={onChangeMeta}
          onUpdateNode={onUpdateNode}
          projectPath={projectPath}
        />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "timeline") {
    if (!binder) {
      return (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Projektstruktur wird geladen...
        </div>
      );
    }
    return (
      <ViewErrorBoundary viewName="Zeitachse" onFallbackToEditor={() => setViewMode("editor")}>
        <TimelineView
          nodes={nodes}
          onSelectNode={(id) => {
            onSelectNode(id);
            setViewMode("editor");
          }}
          project={project}
          projectPath={projectPath}
          codexEntries={codexEntries}
        />
      </ViewErrorBoundary>
    );
  }

  if (viewMode === "atlas") {
    return (
      <ViewErrorBoundary viewName="Atlas" onFallbackToEditor={() => setViewMode("editor")}>
        <AtlasView
          projectPath={projectPath}
          onOpenNodeInBinder={(id) => {
            onSelectNode(id);
            setViewMode("editor");
          }}
          nodes={nodes}
          codexEntries={codexEntries}
        />
      </ViewErrorBoundary>
    );
  }

  const isMsRoot = activeNode ? isManuscriptRootNode(nodes, activeNode) : false;

  // Manuskript-Hauptordner oder explizites Dashboard:
  // Beim Klick auf den Binder-Ordner „Manuskript“ wird automatisch die Projektübersicht angezeigt (statt des leeren Texteditors).
  if (viewMode === "dashboard" || (isMsRoot && viewMode === "editor")) {
    if (!binder) {
      return (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Projektstruktur wird geladen...
        </div>
      );
    }
    return (
      <ViewErrorBoundary viewName="Manuskript-Übersicht" onFallbackToEditor={() => setViewMode("editor")}>
        <DashboardView
          project={project}
          nodes={nodes}
          codexEntries={codexEntries}
          totalWordCount={Math.max(words, projectWordCount)}
          projectPath={projectPath}
          onSelectNode={(id) => {
            onSelectNode(id);
            setViewMode("editor");
          }}
        />
      </ViewErrorBoundary>
    );
  }

  if (activeNode && sectionType === "characters") {
    return (
      <ViewErrorBoundary viewName="Figuren-Editor" onFallbackToEditor={() => setViewMode("editor")}>
        <CharacterEditorView
          key={activeNode.id}
          activeNode={activeNode}
          body={docBody}
          onChangeBody={(newBody: string) => onChangeBody(newBody)}
          meta={docMeta}
          onChangeMeta={onChangeMeta}
          onRenameTitle={onRenameTitle}
          availableCharacters={availableCharacters}
          manuscriptLanguage={settings?.manuscriptLanguage || settings?.projectLanguage || "de"}
        />
      </ViewErrorBoundary>
    );
  }

  if (activeNode && sectionType === "world") {
    return (
      <ViewErrorBoundary viewName="Weltenbau-Editor" onFallbackToEditor={() => setViewMode("editor")}>
        <WorldEditorView
          key={activeNode.id}
          activeNode={activeNode}
          body={docBody}
          onChangeBody={(newBody: string) => onChangeBody(newBody)}
          meta={docMeta}
          onChangeMeta={onChangeMeta}
          onRenameTitle={onRenameTitle}
        />
      </ViewErrorBoundary>
    );
  }

  if (activeNode && sectionType === "research") {
    return (
      <ViewErrorBoundary viewName="Recherche-Editor" onFallbackToEditor={() => setViewMode("editor")}>
        <ResearchEditorView
          key={activeNode.id}
          activeNode={activeNode}
          body={docBody}
          onChangeBody={(newBody: string) => onChangeBody(newBody)}
          meta={docMeta}
          onChangeMeta={onChangeMeta}
          onRenameTitle={onRenameTitle}
        />
      </ViewErrorBoundary>
    );
  }

  if (activeNode && (sectionType === "trash" || activeNode.type === "trash")) {
    return (
      <ViewErrorBoundary viewName="Papierkorb" onFallbackToEditor={() => setViewMode("editor")}>
        <TrashView
          nodes={nodes}
          activeNode={activeNode}
          docBody={docBody}
          onSelectNode={onSelectNode}
          onRestoreNode={onRestoreNode || (() => {})}
          onPermanentlyDeleteNode={onPermanentlyDeleteNode || (() => {})}
          onEmptyTrash={onEmptyTrash || (() => {})}
        />
      </ViewErrorBoundary>
    );
  }

  return (
    <ViewErrorBoundary viewName="Editor" onFallbackToEditor={() => setViewMode("editor")}>
      <SplitEditorContainer
        activeNode={activeNode} body={docBody} onChangeBody={onChangeBody}
        wordCount={words} charCount={chars} isCompositionMode={isCompositionMode}
        onToggleComposition={onToggleComposition} isTypewriterMode={isTypewriterMode}
        onToggleTypewriter={onToggleTypewriter} nodes={nodes} projectPath={projectPath}
        settings={settings} codexEntries={codexEntries}
        onSaveCodex={onSaveCodex} onOpenEntity={onOpenEntity}
        onLookupDictionary={handleLookupDictionary}
      />
      {activeNode && (
        <InspectorSidebar
          activeNode={activeNode}
          meta={docMeta}
          onChangeMeta={onChangeMeta}
          onUpdateNode={onUpdateNode}
          project={project}
          currentWords={words}
          codexEntries={codexEntries}
          dictionaryQuery={dictionaryQuery}
        />
      )}
    </ViewErrorBoundary>
  );
};
