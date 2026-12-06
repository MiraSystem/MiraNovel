import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { VoiceModelInfo, SupportedLanguage } from "../types/tts";

export interface TtsSentenceEvent {
  sentenceIndex: number;
  totalSentences: number;
  text: string;
  from?: number;
  to?: number;
}

export const ttsApi = {
  async speak(text: string, lang: SupportedLanguage = "de", rate = 1.0): Promise<void> {
    try {
      await invoke("tts_speak", { text, lang, rate });
    } catch {
      // Web / Fallback via Web Speech API wenn Tauri TTS noch nicht aktiv
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang === "tr" ? "tr-TR" : lang === "en" ? "en-US" : "de-DE";
        utter.rate = rate;
        window.speechSynthesis.speak(utter);
      }
    }
  },

  async pause(): Promise<void> {
    try {
      await invoke("tts_pause");
    } catch {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
    }
  },

  async resume(): Promise<void> {
    try {
      await invoke("tts_resume");
    } catch {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.resume();
      }
    }
  },

  async stop(): Promise<void> {
    try {
      await invoke("tts_stop");
    } catch {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  },

  async setRate(rate: number): Promise<void> {
    try {
      await invoke("tts_set_rate", { rate });
    } catch {
      // Ignorieren falls nicht implementiert
    }
  },

  async getVoices(): Promise<VoiceModelInfo[]> {
    try {
      return await invoke<VoiceModelInfo[]>("tts_get_voices");
    } catch {
      return [];
    }
  },

  onSentenceStart(cb: (event: TtsSentenceEvent) => void): Promise<UnlistenFn> {
    return listen<TtsSentenceEvent>("tts://sentence-start", (e) => cb(e.payload));
  },

  onFinished(cb: () => void): Promise<UnlistenFn> {
    return listen("tts://finished", () => cb());
  },

  onError(cb: (err: string) => void): Promise<UnlistenFn> {
    return listen<string>("tts://error", (e) => cb(e.payload));
  },
};
