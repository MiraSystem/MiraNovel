/**
 * Globale Sperre für Projekt-Aktionen (öffnen, anlegen, importieren).
 * Liegt auf Modulebene, gilt also für die ganze App: Modal, Menü, Shortcuts.
 * Die Sperre wird synchron gesetzt, ein Doppelklick im selben Tick kommt nicht durch.
 */
type Listener = () => void;

let busyKey: string | null = null;
const listeners = new Set<Listener>();

function setBusyKey(key: string | null): void {
  busyKey = key;
  listeners.forEach((listener) => listener());
}

export function getProjectBusyKey(): string | null {
  return busyKey;
}

export function subscribeProjectLock(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Führt task aus, wenn gerade nichts anderes läuft.
 * Läuft schon etwas, wird nichts ausgeführt und undefined zurückgegeben.
 * Wichtig: nur an EINER Stelle pro Aufrufkette verwenden (nicht verschachteln),
 * sonst blockiert sich der innere Aufruf selbst.
 */
export async function runProjectExclusive<T>(
  key: string,
  task: () => Promise<T> | T,
): Promise<T | undefined> {
  if (busyKey !== null) return undefined;
  setBusyKey(key);
  try {
    return await task();
  } finally {
    setBusyKey(null);
  }
}
