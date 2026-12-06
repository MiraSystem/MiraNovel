/**
 * Zentrale Hilfsfunktion zur Erkennung der Tauri-Desktop-Laufzeit.
 * Ersetzt redundante und inkonsistente Prüfungen in der Codebase.
 */
export const isTauri = (): boolean =>
  typeof window !== "undefined" && ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

export const isTauriRuntime = isTauri;
