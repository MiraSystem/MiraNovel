/**
 * Snapshot- und Revisions-Typdefinitionen für MiraNovel.
 *
 * Verwaltet Dokumentversionen, Metadaten und positionsgenaue Wort-Diffs.
 */

export interface SnapshotMeta {
  id?: string;
  version?: number;
  nodeId: string;
  timestamp: string;
  description?: string;
  wordCount: number;
  charCount?: number;
  filePath?: string;
  author?: string;
  isAutomatic?: boolean; // Kennzeichnet automatische Sicherheits-Snapshots (z.B. vor Rollback)
}

export interface DiffWord {
  value: string;
  type: "added" | "removed" | "unchanged";
  position?: {
    from: number;
    to: number;
  };
  lineIndex?: number;
}

export interface SnapshotDiffSummary {
  addedWords: number;
  removedWords: number;
  unchangedWords: number;
  totalWordsOld: number;
  totalWordsNew: number;
  diff: DiffWord[];
}
