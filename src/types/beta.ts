export interface BetaChapter {
  nodeId: string;
  title: string;
  order: number;
}

export interface BetaManifest {
  schema: string;
  projectId: string;
  title: string;
  author?: string;
  exportedAt: string;
  format: "epub3" | "docx_normseite";
  manuscriptFile: string;
  chapters: BetaChapter[];
}

export interface BetaFeedbackEntry {
  nodeId: string;
  chapterTitle: string;
  text: string;
}

export interface BetaFeedbackBatch {
  schema: string;
  importedAt: string;
  sourceFile: string;
  reader?: string;
  entries: BetaFeedbackEntry[];
}

export interface BetaExportResult {
  outputPath: string;
  chapters: number;
  words: number;
}

export interface BetaImportReport {
  importedEntries: number;
  skippedUnknown: number;
  batchFile: string;
}
