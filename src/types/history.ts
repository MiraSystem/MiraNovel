/**
 * Schreibhistorie und Sprint-Statistiken für MiraNovel.
 *
 * Verwaltet tägliche Schreibziele, Einzelsitzungen mit Zeitstempeln
 * und Sprint-Zustände inklusive Pausenerfassung.
 */

export interface WritingSessionRecord {
  id: string;
  startTime: string; // ISO 8601 Zeitstempel
  endTime?: string;  // ISO 8601 Zeitstempel
  durationSeconds: number;
  pausedSeconds?: number;
  startWordCount: number;
  endWordCount: number;
  wordsDelta: number;
  documentId?: string;
  notes?: string;
}

export interface DailyWordRecord {
  date: string; // YYYY-MM-DD
  wordsWritten: number;
  netChange: number;
  writingMinutes: number;
  targetWords?: number;
  sessionsCount?: number;
  firstSessionTime?: string;
  lastSessionTime?: string;
}

export interface HistorySummary {
  totalWordsWritten: number;
  currentStreakDays: number;
  longestStreakDays?: number;
  todayWords: number;
  averageWordsPerDay?: number;
  records: DailyWordRecord[];
  sessions?: WritingSessionRecord[];
}

export interface SprintSession {
  id?: string;
  isActive: boolean;
  isPaused?: boolean;
  startedAt?: number; // Zeitstempel in ms (Date.now())
  targetEndTime?: number; // Endzeitstempel in ms
  totalDurationSeconds: number;
  remainingSeconds: number;
  pausedDurationSeconds?: number;
  lastPausedAt?: number | null;
  startWordCount: number;
  currentWordCount: number;
  targetWordCount?: number;
}
