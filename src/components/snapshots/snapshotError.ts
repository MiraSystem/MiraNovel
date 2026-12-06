/** Fehlertext aus Error, Tauri-String oder { message }-Objekt; sonst Fallback. */
export function snapshotErrorText(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return fallback;
}
