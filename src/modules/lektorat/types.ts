/**
 * Typdefinitionen für das Lektorat Pro Modul gemäß Abschnitt 5 des Lektorat-Plans.
 */

export type IssueCategory =
  | "spelling"
  | "grammar"
  | "punctuation"
  | "style"
  | "repetition";

export type Severity = "error" | "warning" | "hint";

export type IssueSource = "spell" | "languagetool" | "style";

export type EngineState =
  | "ok"
  | "disabled"
  | "notInstalled"
  | "starting"
  | "unavailable";

export interface LektoratSuggestion {
  replacement: string;
  explanation?: string | null;
}

export interface LektoratIssue {
  id: string;
  fingerprint: string;
  category: IssueCategory;
  severity: Severity;
  source: IssueSource;
  ruleId?: string | null;
  message: string;
  blockId: string;
  blockVersion: number;
  start: number; // UTF-16 Offset
  end: number;   // UTF-16 Offset, exklusiv
  suggestions: LektoratSuggestion[];
}

export interface AnalyzeBlock {
  blockId: string;
  version: number;
  text: string;
}

export interface AnalyzeChecks {
  spelling: boolean;
  grammar: boolean;
  style: boolean;
}

export interface AnalyzeRequest {
  requestId: string;
  documentId: string;
  blocks: AnalyzeBlock[];
  language: string;
  checks: AnalyzeChecks;
  projectDir?: string;
}

export interface EngineStates {
  spell: EngineState;
  grammar: EngineState;
  style: EngineState;
}

export interface AnalyzeResponse {
  requestId: string;
  issues: LektoratIssue[];
  engines: EngineStates;
}

export interface LektoratStatus {
  features: string[];
  lektoratProEnabled: boolean;
  engines: EngineStates;
}

export interface LektoratModuleSettings {
  debounceMs: number;
  liveCheck: boolean;
  maxSentenceWords: number;
}
