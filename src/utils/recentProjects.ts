export interface RecentProject {
  path: string;
  title: string;
  lastOpened: string;
}

const STORAGE_KEY_LAST = "miranovel_last_project";
const STORAGE_KEY_RECENTS = "miranovel_recent_projects";
const MAX_RECENTS = 6;

const memoryStore = new Map<string, string>();

/**
 * Normalisiert Dateipfade über Betriebssystemgrenzen hinweg:
 * - Entfernt Leerzeichen und abschließende Schrägstriche
 * - Wandelt Backslashes in Schrägstriche um
 * - Normalisiert Windows-Laufwerksbuchstaben auf Großschreibung
 */
export function normalizeProjectPath(p: string): string {
  if (!p || typeof p !== "string") return "";
  let normalized = p.trim().replace(/\\/g, "/").replace(/\/+$/, "");

  // Windows Laufwerksbuchstabe: z.B. "c:/..." -> "C:/..."
  if (/^[a-z]:\//i.test(normalized)) {
    normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  return normalized;
}

const getItem = (key: string): string | null => {
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
      const val = localStorage.getItem(key);
      if (val !== null) {
        memoryStore.set(key, val);
        return val;
      }
    }
  } catch {
    // Storage-Ausfall oder Sicherheitsbeschränkung: Fallback auf memoryStore
  }
  return memoryStore.get(key) ?? null;
};

const setItem = (key: string, value: string): void => {
  memoryStore.set(key, value);
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
      localStorage.setItem(key, value);
    }
  } catch {
    // Storage-Ausfall: memoryStore behält den aktuellen Stand
  }
};

const removeItem = (key: string): void => {
  memoryStore.delete(key);
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.removeItem === "function") {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
};

/**
 * Validiert die Schema-Integrität einzelner RecentProject-Objekte.
 */
export function isValidRecentProject(item: unknown): item is RecentProject {
  if (!item || typeof item !== "object") return false;
  const p = item as Partial<RecentProject>;
  return (
    typeof p.path === "string" &&
    p.path.trim().length > 0 &&
    typeof p.title === "string" &&
    p.title.trim().length > 0
  );
}

export const getLastProject = (): RecentProject | null => {
  try {
    const raw = getItem(STORAGE_KEY_LAST);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (isValidRecentProject(parsed)) {
      return {
        path: normalizeProjectPath(parsed.path),
        title: parsed.title.trim(),
        lastOpened: parsed.lastOpened || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
};

export const setLastProject = (path: string, title: string): void => {
  if (!path || typeof path !== "string") return;
  const normalizedPath = normalizeProjectPath(path);
  if (!normalizedPath) return;

  const cleanTitle =
    title?.trim() ||
    normalizedPath.split("/").pop()?.replace(/\.miranovel$/, "") ||
    "Projekt";

  const project: RecentProject = {
    path: normalizedPath,
    title: cleanTitle,
    lastOpened: new Date().toISOString(),
  };

  try {
    setItem(STORAGE_KEY_LAST, JSON.stringify(project));
    addRecentProject(normalizedPath, cleanTitle);
  } catch {
    // Ignore
  }
};

export const getRecentProjects = (): RecentProject[] => {
  try {
    const raw = getItem(STORAGE_KEY_RECENTS);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];

    const validated: RecentProject[] = [];
    const seenPaths = new Set<string>();

    for (const item of list) {
      if (isValidRecentProject(item)) {
        const norm = normalizeProjectPath(item.path);
        if (!seenPaths.has(norm)) {
          seenPaths.add(norm);
          validated.push({
            path: norm,
            title: item.title.trim(),
            lastOpened: item.lastOpened || new Date().toISOString(),
          });
        }
      }
    }

    return validated;
  } catch {
    return [];
  }
};

export const addRecentProject = (path: string, title: string): void => {
  if (!path || typeof path !== "string") return;
  const normalizedPath = normalizeProjectPath(path);
  if (!normalizedPath) return;

  try {
    const current = getRecentProjects();
    const cleanTitle =
      title?.trim() ||
      normalizedPath.split("/").pop()?.replace(/\.miranovel$/, "") ||
      "Projekt";

    // Bestehende Einträge mit gleichem normalisierten Pfad entfernen
    const filtered = current.filter(
      (p) => normalizeProjectPath(p.path) !== normalizedPath
    );

    const updated: RecentProject[] = [
      { path: normalizedPath, title: cleanTitle, lastOpened: new Date().toISOString() },
      ...filtered,
    ].slice(0, MAX_RECENTS);

    setItem(STORAGE_KEY_RECENTS, JSON.stringify(updated));
  } catch {
    // Ignore
  }
};

export const removeRecentProject = (path: string): void => {
  if (!path) return;
  const normalizedPath = normalizeProjectPath(path);

  try {
    const updated = getRecentProjects().filter(
      (p) => normalizeProjectPath(p.path) !== normalizedPath
    );
    setItem(STORAGE_KEY_RECENTS, JSON.stringify(updated));

    const last = getLastProject();
    if (last && normalizeProjectPath(last.path) === normalizedPath) {
      if (updated.length > 0) {
        setItem(STORAGE_KEY_LAST, JSON.stringify(updated[0]));
      } else {
        removeItem(STORAGE_KEY_LAST);
      }
    }
  } catch {
    // Ignore
  }
};

export const clearRecentProjects = (): void => {
  try {
    removeItem(STORAGE_KEY_LAST);
    removeItem(STORAGE_KEY_RECENTS);
    memoryStore.clear();
  } catch {
    // Ignore
  }
};
