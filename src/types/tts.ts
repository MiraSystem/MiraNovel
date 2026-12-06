/**
 * Text-to-Speech (TTS) Typdefinitionen für MiraNovel
 * Gemäß Spezifikation in docs/sprach.md
 */

export type SupportedLanguage = "de" | "en" | "tr";

export type VoiceGender = "female" | "male" | "neutral";

export interface VoiceModelInfo {
  id: string; // z. B. "de_DE-thorsten-high"
  name: string; // z. B. "Thorsten"
  language: SupportedLanguage;
  gender: VoiceGender;
  quality?: "low" | "medium" | "high";
  isInstalled?: boolean;
  sampleAudioUrl?: string;
  sampleText?: string;
  speakerId?: number; // Bei Multi-Speaker-Modellen
}

export interface DefaultVoicesConfig {
  defaultNarratorVoice: string;
  defaultMaleVoice: string;
  defaultFemaleVoice: string;
}

export type PlaybackStatus = "idle" | "playing" | "paused" | "synthesizing" | "error";

export interface TtsSegment {
  id: string;
  text: string;
  speakerId: string | null; // null = Erzähler
  speakerName?: string;
  voiceId: string;
  speed: number;
  from?: number; // Text-Offset Anfang
  to?: number; // Text-Offset Ende
}

export interface PlaybackState {
  status: PlaybackStatus;
  currentSegmentIndex: number;
  totalSegments: number;
  currentSegment: TtsSegment | null;
  speed: number;
  error?: string | null;
}

export interface SpeakerAssignment {
  speakerId: string | null;
  speakerName: string;
  confidence: number; // 0.0 - 1.0
  reason: "manual" | "inquit_name" | "inquit_pronoun" | "turn_taking" | "narrator";
}
