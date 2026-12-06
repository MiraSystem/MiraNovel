/**
 * Buchlogik für Doppelseiten: Seite 1 steht allein rechts, danach 2|3, 4|5 …
 * Vorher wurden 1|2, 3|4 gepaart, dadurch lag Seite 1 links und der Bundsteg auf der falschen Seite.
 */
export function spreadIndices(index: number, total: number, doublePage: boolean): number[] {
  if (total === 0) return [];
  const safe = Math.max(0, Math.min(index, total - 1));
  if (!doublePage) return [safe];
  if (safe === 0) return [0];
  const start = safe % 2 === 1 ? safe : safe - 1;
  return [start, start + 1].filter((i) => i < total);
}

export function previousIndex(index: number, total: number, doublePage: boolean): number | null {
  const first = spreadIndices(index, total, doublePage)[0];
  if (first === undefined || first === 0) return null;
  if (!doublePage) return first - 1;
  return first === 1 ? 0 : first - 2;
}

export function nextIndex(index: number, total: number, doublePage: boolean): number | null {
  const spread = spreadIndices(index, total, doublePage);
  const last = spread[spread.length - 1];
  return last !== undefined && last + 1 < total ? last + 1 : null;
}
