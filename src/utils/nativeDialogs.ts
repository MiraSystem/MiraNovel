import { projectApi } from "../api/projectApi";
import { isTauri } from "./isTauri";

/**
 * Plattformübergreifende native Dialog-Dienste für MiraNovel.
 *
 * Unterstützt Tauri 2.0, lokale Endpunkte (MiraNovel-Portable) sowie Web-Fallback.
 */

export interface DialogOptions {
  title?: string;
  defaultPath?: string;
}

/** Dateiauswahl direkt im Klick-Handler öffnen, ohne vorherigen HTTP-Aufruf. */
export async function pickProjectFile(title: string, defaultPath?: string): Promise<string | null> {
  if (isTauri()) return projectApi.pickProjectFile(title, defaultPath);
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".miranovel";
    input.multiple = false;
    input.style.display = "none";
    const finish = () => input.remove();
    input.oncancel = () => { finish(); resolve(null); };
    input.onchange = async () => {
      const file = input.files?.[0];
      finish();
      if (!file) { resolve(null); return; }
      if (!file.name.endsWith(".miranovel")) {
        reject(new Error("Bitte ausschließlich eine .miranovel-Projektdatei auswählen."));
        return;
      }
      try {
        // Vorhandenen Browser-Backup-Import verwenden. ZIP-Projekte benötigen Rust.
        const text = await file.text();
        if (!text.trimStart().startsWith("{")) {
          throw new Error("Diese Projektdatei benötigt die Desktop-App. Bitte MiraNovel mit npm run tauri dev starten.");
        }
        resolve(await projectApi.restoreBackup(text, `Import-${crypto.randomUUID()}`));
      } catch (error) { reject(error); }
    };
    document.body.appendChild(input);
    input.click();
  });
}

export async function pickNativeFolder(
  title = "Speicherort auswählen",
  options?: DialogOptions
): Promise<string | null> {
  // Native Fehler an die Oberfläche weitergeben; kein Wechsel in einen Web-Dialog.
  if (isTauri()) {
    return projectApi.pickFolder(options?.title || title, options?.defaultPath);
  }

  // 2. MiraNovel-Portable oder lokaler Server mit nativem Dialog-Endpunkt
  try {
    const res = await fetch(`/api/pick-folder?title=${encodeURIComponent(options?.title || title)}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.path) {
        return data.path;
      }
      if (data && data.canceled) {
        return null;
      }
    }
  } catch {
    // Endpunkt nicht erreichbar
  }

  // 3. Web-Fallback: File System Access API
  if (typeof window !== "undefined" && "showDirectoryPicker" in window) {
    try {
      const handle = await (
        window as unknown as { showDirectoryPicker: () => Promise<{ name: string }> }
      ).showDirectoryPicker();
      if (handle && handle.name) {
        return handle.name;
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "name" in err && err.name === "AbortError") {
        return null;
      }
    }
  }

  return null;
}

export async function pickProjectFolder(
  title = "Projektordner auswählen (.miranovel)",
  options?: DialogOptions
): Promise<string | null> {
  if (isTauri()) {
    return projectApi.pickProject(options?.title || title, options?.defaultPath);
  }
  return pickNativeFolder(title, options);
}

export async function resolveSystemDirectory(
  type: "desktop" | "downloads" | "documents"
): Promise<string | null> {
  if (isTauri()) {
    try {
      const pathModule = await import("@tauri-apps/api/path");
      if (type === "desktop") return await pathModule.desktopDir();
      if (type === "downloads") return await pathModule.downloadDir();
      if (type === "documents") return await pathModule.documentDir();
    } catch {
      // ignore
    }
    return null;
  }
  return "Dokumente";
}
