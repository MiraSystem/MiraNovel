/**
 * Browser-Download einer Textdatei.
 * Hinweis: In Tauri-WebViews (v. a. macOS) funktionieren <a download>-Links nicht zuverlässig.
 * Für Tauri sollte später ein Speichern-Dialog + fs-Plugin genutzt werden.
 */
export function downloadTextFile(content: string, fileName: string, mimeType = "text/plain;charset=utf-8"): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
