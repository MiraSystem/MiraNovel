import React from "react";
import { Project, BinderNode, DocumentMeta } from "../types/project";
import { ViewMode } from "../types/viewMode";
import { CompileModal } from "./compile/CompileModal";
import { SnapshotDrawer } from "./snapshots/SnapshotDrawer";
import { ProjectSearchModal } from "./search/ProjectSearchModal";
import { StatsModal } from "./stats/StatsModal";
import { StartupModal } from "./modals/StartupModal";
import { RoyaltyCalculatorModal } from "./modals/RoyaltyCalculatorModal";
import { CoverGeneratorModal } from "./modals/CoverGeneratorModal";
import { ThemeModal } from "./modals/ThemeModal";
import { SettingsModal } from "./settings/SettingsModal";
import { CommandCenter } from "./CommandCenter";
import { NewProjectModal } from "./modals/NewProjectModal";
import { ScrivenerImportModal } from "./modals/ScrivenerImportModal";
import { BetaFeedbackModal } from "./modals/BetaFeedbackModal";
import { AboutModal } from "./modals/AboutModal";
import { PrintModal } from "./print/PrintModal";
import { mergePrintDocs } from "../utils/printEngine";
import { AppSettings } from "../types/settings";
import { RecentProject } from "../utils/recentProjects";
import { HelpDialog } from "../help";

interface Props {
  project: Project | null;
  projectPath: string | null;
  activeNodeId: string | null;
  docBody: string;
  nodes?: BinderNode[];
  isCompileOpen: boolean;
  onCloseCompile: () => void;
  isSnapshotOpen: boolean;
  onCloseSnapshot: () => void;
  onRestoreSnapshot: (restored: string) => void;
  isSearchOpen: boolean;
  onCloseSearch: () => void;
  onSelectNode: (nodeId: string) => void;
  isStatsOpen: boolean;
  onCloseStats: () => void;
  isRoyaltyOpen?: boolean;
  onCloseRoyalty?: () => void;
  isCoverOpen?: boolean;
  onCloseCover?: () => void;
  isCommandCenterOpen?: boolean;
  onCloseCommandCenter?: () => void;
  isThemeOpen?: boolean;
  onCloseTheme?: () => void;
  isSettingsOpen?: boolean;
  onCloseSettings?: () => void;
  isBetaFeedbackOpen?: boolean;
  onCloseBetaFeedback?: () => void;
  onOpenBetaFeedback?: () => void;
  isAboutOpen?: boolean;
  onCloseAbout?: () => void;
  onOpenAbout?: () => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onUpdateProject?: (patch: Partial<Project>) => Promise<void> | void;
  currentTheme: string;
  onSelectTheme: (themeId: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onAddText: () => void;
  onAddFolder: () => void;
  // Aktionen des Command Centers. Nur uebergeben, wenn sie tatsaechlich
  // ausgefuehrt werden koennen - fehlende Aktionen werden dort ausgeblendet.
  onOpenCompile?: () => void;
  onOpenSnapshot?: () => void;
  onOpenSearch?: () => void;
  onOpenStats?: () => void;
  onOpenRoyalty?: () => void;
  onOpenCover?: () => void;
  onOpenSettings?: () => void;
  onOpenTheme?: () => void;
  onToggleThemeMode?: () => void;
  onOpenHelp?: () => void;
  isHelpOpen?: boolean;
  onCloseHelp?: () => void;
  helpTopicId?: string | null;
  helpLanguage?: string;
  currentWordCount: number;
  onCreateProject: (parentDir: string, title: string, author?: string) => Promise<void>;
  onOpenProject: (path: string) => Promise<void>;
  onImportScrivener: (scrivPath: string, parentDir: string) => Promise<void>;
  isNewProjectOpen?: boolean;
  onCloseNewProject?: () => void;
  newProjectMode?: "create" | "open";
  isScrivenerOpen?: boolean;
  onCloseScrivener?: () => void;
  onOpenScrivener?: () => void;
  isPrintOpen?: boolean;
  onClosePrint?: () => void;
  onOpenPrint?: () => void;
  docs?: Record<string, string>;
  metas?: Record<string, DocumentMeta>;
  isStartupOpen?: boolean;
  lastProject?: RecentProject | null;
  recentProjects?: RecentProject[];
  onContinueProject?: (path: string) => void;
  onOpenNewProject: () => void;
  onOpenExistingProject?: (path?: string) => Promise<void> | void;
  onRemoveRecentProject?: (path: string) => void;
}

export const AppModals: React.FC<Props> = ({
  project,
  projectPath,
  activeNodeId,
  docBody,
  nodes = [],
  isCompileOpen,
  onCloseCompile,
  isSnapshotOpen,
  onCloseSnapshot,
  onRestoreSnapshot,
  isSearchOpen,
  onCloseSearch,
  onSelectNode,
  isStatsOpen,
  onCloseStats,
  isRoyaltyOpen = false,
  onCloseRoyalty = () => {},
  isCoverOpen = false,
  onCloseCover = () => {},
  isCommandCenterOpen = false,
  onCloseCommandCenter = () => {},
  isThemeOpen = false,
  onCloseTheme = () => {},
  isSettingsOpen = false,
  onCloseSettings = () => {},
  isBetaFeedbackOpen = false,
  onCloseBetaFeedback = () => {},
  onOpenBetaFeedback,
  isAboutOpen = false,
  onCloseAbout = () => {},
  onOpenAbout,
  settings,
  onUpdateSettings,
  onUpdateProject,
  currentTheme,
  onSelectTheme,
  onChangeViewMode,
  onAddText,
  onAddFolder,
  onOpenCompile,
  onOpenSnapshot,
  onOpenSearch,
  onOpenStats,
  onOpenRoyalty,
  onOpenCover,
  onOpenSettings,
  onOpenTheme,
  onToggleThemeMode,
  onOpenHelp,
  isHelpOpen = false,
  onCloseHelp = () => {},
  helpTopicId,
  helpLanguage,
  currentWordCount,
  onCreateProject,
  onOpenProject,
  onImportScrivener,
  isNewProjectOpen,
  onCloseNewProject,
  newProjectMode = "create",
  isScrivenerOpen = false,
  onCloseScrivener = () => {},
  onOpenScrivener,
  isPrintOpen = false,
  onClosePrint = () => {},
  onOpenPrint,
  docs,
  metas,
  isStartupOpen = false,
  lastProject = null,
  recentProjects = [],
  onContinueProject,
  onOpenNewProject,
  onOpenExistingProject,
  onRemoveRecentProject,
}) => {
  // CommandCenter-Aktionen: erst das Command Center schliessen, dann die
  // eigentliche Aktion ausfuehren (vorher wurde nur geschlossen).
  const executeCommand = (action?: () => void) => {
    onCloseCommandCenter();
    action?.();
  };

  return (
    <>
      <NewProjectModal
        isOpen={Boolean(isNewProjectOpen)}
        onClose={onCloseNewProject || (() => {})}
        onCreateProject={onCreateProject}
        onOpenProject={onOpenProject}
        onOpenScrivener={onOpenScrivener}
        initialMode={newProjectMode}
      />
      <ScrivenerImportModal
        isOpen={Boolean(isScrivenerOpen)}
        onClose={onCloseScrivener}
        onImportScrivener={onImportScrivener}
        defaultParentDir={projectPath ? projectPath.substring(0, Math.max(projectPath.lastIndexOf("/"), projectPath.lastIndexOf("\\"))) : undefined}
      />
      {project && (
        <CompileModal
          isOpen={isCompileOpen}
          onClose={onCloseCompile}
          project={project}
          projectPath={projectPath || undefined}
          nodes={nodes}
          activeDocBody={docBody}
          activeNodeId={activeNodeId}
          docs={docs}
        />
      )}

      {project && projectPath && activeNodeId && (
        <SnapshotDrawer isOpen={isSnapshotOpen} onClose={onCloseSnapshot} projectPath={projectPath} nodeId={activeNodeId} currentBody={docBody} onRestore={onRestoreSnapshot} />
      )}

      {project && projectPath && (
        <ProjectSearchModal isOpen={isSearchOpen} onClose={onCloseSearch} projectPath={projectPath} onSelectNode={onSelectNode} nodes={nodes} />
      )}

      {project && projectPath && (
        <StatsModal isOpen={isStatsOpen} onClose={onCloseStats} projectPath={projectPath} currentWordCount={currentWordCount} />
      )}

      {project && (
        <RoyaltyCalculatorModal isOpen={isRoyaltyOpen} onClose={onCloseRoyalty} initialPageCount={Math.max(24, Math.round(currentWordCount / 250))} />
      )}

      {project && (
        <CoverGeneratorModal isOpen={isCoverOpen} onClose={onCloseCover} project={project} initialPageCount={Math.max(24, Math.round(currentWordCount / 250))} />
      )}

      {project && (
        <CommandCenter
          isOpen={isCommandCenterOpen}
          onClose={onCloseCommandCenter}
          nodes={nodes}
          onSelectNode={onSelectNode}
          onChangeViewMode={onChangeViewMode}
          onAddText={onAddText}
          onAddFolder={onAddFolder}
          onOpenCompile={onOpenCompile ? () => executeCommand(onOpenCompile) : undefined}
          onOpenSnapshot={onOpenSnapshot ? () => executeCommand(onOpenSnapshot) : undefined}
          onOpenSearch={onOpenSearch ? () => executeCommand(onOpenSearch) : undefined}
          onOpenStats={onOpenStats ? () => executeCommand(onOpenStats) : undefined}
          onOpenRoyalty={onOpenRoyalty ? () => executeCommand(onOpenRoyalty) : undefined}
          onOpenCover={onOpenCover ? () => executeCommand(onOpenCover) : undefined}
          onOpenPrint={onOpenPrint ? () => executeCommand(onOpenPrint) : undefined}
          onOpenBetaFeedback={onOpenBetaFeedback ? () => executeCommand(onOpenBetaFeedback) : undefined}
          onOpenScrivener={onOpenScrivener ? () => executeCommand(onOpenScrivener) : undefined}
          onOpenSettings={onOpenSettings ? () => executeCommand(onOpenSettings) : undefined}
          onOpenThemeModal={onOpenTheme ? () => executeCommand(onOpenTheme) : undefined}
          onToggleThemeMode={onToggleThemeMode ? () => executeCommand(onToggleThemeMode) : undefined}
          onOpenHelp={onOpenHelp ? () => executeCommand(onOpenHelp) : undefined}
          onOpenAbout={onOpenAbout ? () => executeCommand(onOpenAbout) : undefined}
        />
      )}

      <StartupModal
        isOpen={Boolean(isStartupOpen && !isNewProjectOpen && !isScrivenerOpen && !project)}
        lastProject={lastProject}
        recentProjects={recentProjects}
        onContinueProject={onContinueProject || onOpenProject}
        onNewProject={onOpenNewProject}
        onOpenProject={async (path?: string) => { if (path) await onOpenProject(path); else if (onOpenExistingProject) await onOpenExistingProject(); }}
        onImportScrivener={onOpenScrivener || (() => {})}
        onRemoveRecent={onRemoveRecentProject}
      />

      <ThemeModal
        isOpen={isThemeOpen}
        onClose={onCloseTheme}
        currentTheme={currentTheme}
        onSelectTheme={onSelectTheme}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={onCloseSettings}
        currentTheme={currentTheme}
        onSelectTheme={onSelectTheme}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        project={project}
        projectPath={projectPath}
        onUpdateProject={onUpdateProject}
        onOpenHelp={onOpenHelp}
      />

      {project && (
        <PrintModal
          isOpen={isPrintOpen}
          onClose={onClosePrint}
          project={project}
          nodes={nodes}
          docs={mergePrintDocs(docs, activeNodeId, docBody)}
          metas={metas}
          activeNodeId={activeNodeId}
        />
      )}

      <HelpDialog
        open={Boolean(isHelpOpen)}
        onClose={onCloseHelp}
        language={helpLanguage || settings.uiLanguage || "de"}
        topicId={helpTopicId}
      />

      <BetaFeedbackModal
        isOpen={isBetaFeedbackOpen}
        onClose={onCloseBetaFeedback}
        projectPath={projectPath}
      />

      <AboutModal isOpen={isAboutOpen} onClose={onCloseAbout} />
    </>
  );
};
