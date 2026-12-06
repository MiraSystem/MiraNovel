const PATTERN = /^(\d{4})(\d{2})(\d{2})T?(\d{2})(\d{2})(\d{2})?/;

/**
 * Snapshot-Zeitstempel wie "20261024T133012" oder "20261024T133012345Z".
 * Endet er auf "Z", ist er UTC und wird in Ortszeit umgerechnet (vorher wurde UTC
 * als Ortszeit angezeigt, in Deutschland also 1–2 Stunden zu früh).
 */
export function formatSnapshotTimestamp(ts: string, locale?: string): string {
  const m = PATTERN.exec(ts);
  if (!m) return ts;
  const [, y, mo, d, h, mi, s = "00"] = m;
  const parts = [Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)] as const;
  const date = /z$/i.test(ts) ? new Date(Date.UTC(...parts)) : new Date(...parts);
  if (Number.isNaN(date.getTime())) return ts;
  return date.toLocaleString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
