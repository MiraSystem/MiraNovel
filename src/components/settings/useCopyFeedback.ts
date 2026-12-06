import { useCallback, useEffect, useRef, useState } from "react";

/** Kopiert Text in die Zwischenablage und zeigt 2 s lang "kopiert". Timer wird beim Unmount aufgeräumt. */
export function useCopyFeedback(durationMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), durationMs);
        return true;
      } catch {
        return false;
      }
    },
    [durationMs],
  );

  return { copied, copy };
}
