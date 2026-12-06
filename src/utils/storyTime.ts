import { BinderNode, DocumentMeta } from "../types/project";

export interface TimelineSceneItem {
  node: BinderNode;
  meta: DocumentMeta | null;
  chapterTitle?: string;
}

/**
 * Normalisiert Datumsangaben in ein chronologisch sortierbares Format (YYYY-MM-DD).
 * Unterstützt ISO-Format, deutsches Format (DD.MM.YYYY) und US-Format (MM/DD/YYYY).
 */
export function normalizeDateToSortable(rawDate: string): string {
  if (!rawDate || typeof rawDate !== "string") return "";
  const trimmed = rawDate.trim();
  if (!trimmed) return "";

  // 1. ISO-Format: YYYY-MM-DD oder YYYY-MM oder YYYY
  const isoMatch = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/.exec(trimmed);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = (isoMatch[2] || "01").padStart(2, "0");
    const d = (isoMatch[3] || "01").padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // 2. Deutsches Format: DD.MM.YYYY
  const deMatch = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(trimmed);
  if (deMatch) {
    const d = deMatch[1].padStart(2, "0");
    const m = deMatch[2].padStart(2, "0");
    const y = deMatch[3];
    return `${y}-${m}-${d}`;
  }

  // 3. US-Format: MM/DD/YYYY
  const usMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (usMatch) {
    const m = usMatch[1].padStart(2, "0");
    const d = usMatch[2].padStart(2, "0");
    const y = usMatch[3];
    return `${y}-${m}-${d}`;
  }

  // 4. Fallback über Standard-Datums-Parser
  const parsed = Date.parse(trimmed);
  if (!isNaN(parsed)) {
    try {
      return new Date(parsed).toISOString().slice(0, 10);
    } catch {
      // ignore
    }
  }

  return trimmed;
}

/**
 * Normalisiert eine Uhrzeitangabe in Minuten ab Mitternacht (0..1439).
 * Gibt -1 zurück, wenn die Zeitangabe nicht numerisch interpretierbar ist.
 */
export function normalizeTimeToMinutes(rawTime: string): number {
  if (!rawTime || typeof rawTime !== "string") return -1;
  const trimmed = rawTime.trim();
  if (!trimmed) return -1;

  // 1. 12-Stunden AM/PM Format: z.B. "2:30 PM", "09:15 AM"
  const ampmMatch = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(trimmed);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const mins = parseInt(ampmMatch[2], 10);
    const isPm = ampmMatch[3].toLowerCase() === "pm";
    if (isPm && hours < 12) hours += 12;
    if (!isPm && hours === 12) hours = 0;
    return hours * 60 + mins;
  }

  // 2. 24-Stunden Format: z.B. "14:30", "9:00", "09:00"
  const match24 = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const mins = parseInt(match24[2], 10);
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      return hours * 60 + mins;
    }
  }

  return -1;
}

export function formatStoryTime(meta: DocumentMeta | null): string {
  if (!meta) return "";
  const parts: string[] = [];
  if (meta.storyDate) parts.push(meta.storyDate);
  if (meta.storyTime) parts.push(meta.storyTime);
  return parts.join(" · ");
}

/**
 * Chronologischer Vergleich für Timeline-Einträge.
 * Berücksichtigt normalisierte Kalenderdaten, normalisierte Uhrzeiten
 * sowie Binder-Reihenfolge als stabilen Tie-Breaker.
 */
export function compareTimelineItems(a: TimelineSceneItem, b: TimelineSceneItem): number {
  const rawDateA = a.meta?.storyDate || "";
  const rawDateB = b.meta?.storyDate || "";

  // Wenn nur eines ein Datum hat, kommt dieses zuerst
  if (rawDateA && !rawDateB) return -1;
  if (!rawDateA && rawDateB) return 1;

  // Beide haben ein Datum: Normalisierter Vergleich
  if (rawDateA && rawDateB) {
    const normDateA = normalizeDateToSortable(rawDateA);
    const normDateB = normalizeDateToSortable(rawDateB);
    const cmp = normDateA.localeCompare(normDateB);
    if (cmp !== 0) return cmp;
  }

  // Zeiten vergleichen
  const rawTimeA = a.meta?.storyTime || "";
  const rawTimeB = b.meta?.storyTime || "";

  if (rawTimeA && !rawTimeB) return -1;
  if (!rawTimeA && rawTimeB) return 1;

  if (rawTimeA && rawTimeB) {
    const minsA = normalizeTimeToMinutes(rawTimeA);
    const minsB = normalizeTimeToMinutes(rawTimeB);

    if (minsA >= 0 && minsB >= 0) {
      if (minsA !== minsB) return minsA - minsB;
    } else {
      const cmpTime = rawTimeA.localeCompare(rawTimeB);
      if (cmpTime !== 0) return cmpTime;
    }
  }

  // Stabiler Tie-Breaker über Binder-Reihenfolge und ID
  const orderDiff = (a.node.order || 0) - (b.node.order || 0);
  if (orderDiff !== 0) return orderDiff;
  return a.node.id.localeCompare(b.node.id);
}
