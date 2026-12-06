import type { SectionType } from "./compile";

export type { SectionType };

export type NodeType = "folder" | "text" | "research" | "codex" | "trash";

export interface ProjectLabel {
  id: string;
  name: string;
  color: string;
}

export interface ProjectStatus {
  id: string;
  name: string;
  color: string;
}

export interface TypographySettings {
  smartQuotes: string;
  smartDashes: boolean;
}

export interface BackupSettings {
  enabled: boolean;
  intervalMinutes: number;
  maxBackups: number;
}

export interface WritingGoal {
  targetWords: number;
  dailyTarget: number;
  deadline?: string | null;
}

export interface ProjectSettings {
  defaultLanguage: string;
  typography: TypographySettings;
  autoSaveIntervalSeconds: number;
  backup: BackupSettings;
  writingGoal?: WritingGoal;
}

/**
 * Aktuelle Projekt-Formatversion für Migrationen und Versionsprüfungen.
 */
export const CURRENT_PROJECT_FORMAT_VERSION = 1;

export interface ProjectMigrationResult {
  migrated: boolean;
  fromVersion: number;
  toVersion: number;
  warnings: string[];
}

export interface Project {
  formatVersion: number;
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  labels: ProjectLabel[];
  statuses: ProjectStatus[];
}

export interface BinderNode {
  id: string;
  parentId: string | null;
  order: number;
  type: NodeType;
  title: string;
  icon?: string | null;
  labelId?: string | null;
  statusId?: string | null;
  includeInCompile: boolean;
  originalIncludeInCompile?: boolean;
  sectionType?: SectionType | null;
  deletedAt?: string | null;
  originalParentId?: string | null;
}

export interface Binder {
  nodes: BinderNode[];
}

export interface BinderValidationIssue {
  type: "cycle" | "missing_parent" | "duplicate_id" | "invalid_root";
  nodeId: string;
  message: string;
}

export interface BinderValidationResult {
  isValid: boolean;
  issues: BinderValidationIssue[];
}

/**
 * Validiert die Integrität des Binders: Prüft auf doppelte IDs, fehlende Elternknoten
 * und hierarchische Schleifen (Zyklen).
 */
export function validateBinderStructure(binder: Binder): BinderValidationResult {
  const issues: BinderValidationIssue[] = [];
  const nodeIds = new Set<string>();

  for (const node of binder.nodes) {
    if (nodeIds.has(node.id)) {
      issues.push({
        type: "duplicate_id",
        nodeId: node.id,
        message: `Doppelte Knoten-ID gefunden: ${node.id}`,
      });
    }
    nodeIds.add(node.id);
  }

  const idMap = new Map<string, BinderNode>(binder.nodes.map((n) => [n.id, n]));

  for (const node of binder.nodes) {
    if (node.parentId !== null) {
      if (!idMap.has(node.parentId)) {
        issues.push({
          type: "missing_parent",
          nodeId: node.id,
          message: `Elternknoten ${node.parentId} für Knoten ${node.id} existiert nicht`,
        });
      } else {
        // Zyklusprüfung: Durchlaufen der Ahnenkette
        let curr: BinderNode | undefined = idMap.get(node.parentId);
        const visited = new Set<string>([node.id]);
        while (curr) {
          if (visited.has(curr.id)) {
            issues.push({
              type: "cycle",
              nodeId: node.id,
              message: `Hierarchie-Zyklus erkannt bei Knoten ${node.id} (Elternkette enthält Knoten erneut)`,
            });
            break;
          }
          visited.add(curr.id);
          curr = curr.parentId ? idMap.get(curr.parentId) : undefined;
        }
      }
    }
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}

export interface DocumentFrontmatter {
  id: string;
  language: string;
  updatedAt: string;
  wordCount: number;
  charCount: number;
}

export interface DocumentTargets {
  targetWords?: number;
  deadline?: string;
}

export type SceneDraftStatus =
  | "todo"
  | "in_progress"
  | "first_draft"
  | "revised"
  | "final"
  | (string & {});

export interface DocumentMeta {
  nodeId: string;
  synopsis: string;
  notes: string;
  keywords: string[];
  targets: DocumentTargets;
  storyDate?: string;
  storyTime?: string;
  sceneNumber?: number;
  chapterNumber?: number;
  goal?: string;
  conflict?: string;
  turningPoint?: string;
  povCharacterId?: string;
  characterIds?: string[];
  settingLocationId?: string;
  locationIds?: string[];
  researchIds?: string[];
  pov?: string;
  setting?: string;
  status?: SceneDraftStatus;
  custom: Record<string, string>;
}
