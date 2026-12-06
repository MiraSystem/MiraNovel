import { useState, useEffect, useCallback, useRef } from "react";
import { PlaybackStatus, SupportedLanguage } from "../types/tts";
import { ttsApi, TtsSentenceEvent } from "../api/ttsApi";

interface UseTtsPlayerOptions {
  defaultLang?: SupportedLanguage;
  onSentenceChange?: (event: TtsSentenceEvent) => void;
}

export function useTtsPlayer({ defaultLang = "de", onSentenceChange }: UseTtsPlayerOptions = {}) {
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [rate, setRate] = useState<number>(1.0);
  const [currentSentence, setCurrentSentence] = useState<TtsSentenceEvent | null>(null);
  const isPlaying = status === "playing";
  const isPaused = status === "paused";

  const onSentenceRef = useRef(onSentenceChange);
  onSentenceRef.current = onSentenceChange;

  useEffect(() => {
    let unlistenSentence: (() => void) | undefined;
    let unlistenFinished: (() => void) | undefined;
    let unlistenError: (() => void) | undefined;

    ttsApi.onSentenceStart((ev) => {
      setCurrentSentence(ev);
      setStatus("playing");
      onSentenceRef.current?.(ev);
    }).then((un) => {
      unlistenSentence = un;
    });

    ttsApi.onFinished(() => {
      setStatus("idle");
      setCurrentSentence(null);
    }).then((un) => {
      unlistenFinished = un;
    });

    ttsApi.onError(() => {
      setStatus("error");
    }).then((un) => {
      unlistenError = un;
    });

    return () => {
      unlistenSentence?.();
      unlistenFinished?.();
      unlistenError?.();
    };
  }, []);

  const play = useCallback(
    async (text: string, lang: SupportedLanguage = defaultLang) => {
      if (!text || !text.trim()) return;
      setStatus("synthesizing");
      try {
        await ttsApi.speak(text, lang, rate);
        setStatus("playing");
      } catch {
        setStatus("error");
      }
    },
    [defaultLang, rate]
  );

  const pause = useCallback(async () => {
    await ttsApi.pause();
    setStatus("paused");
  }, []);

  const resume = useCallback(async () => {
    await ttsApi.resume();
    setStatus("playing");
  }, []);

  const stop = useCallback(async () => {
    await ttsApi.stop();
    setStatus("idle");
    setCurrentSentence(null);
  }, []);

  const changeRate = useCallback(async (newRate: number) => {
    setRate(newRate);
    await ttsApi.setRate(newRate);
  }, []);

  return {
    status,
    isPlaying,
    isPaused,
    rate,
    currentSentence,
    play,
    pause,
    resume,
    stop,
    changeRate,
  };
}
