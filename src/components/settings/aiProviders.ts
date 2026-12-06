import { AiProvider } from "../../types/settings";

export interface AiProviderInfo {
  id: AiProvider;
  name: string;
  desc: string;
  defaultEndpoint: string;
  /** Nur Startwerte. Die echte Liste kommt nach dem Verbindungstest vom Server. */
  models: string[];
  isLocal: boolean;
}

// ACHTUNG: Modellnamen veralten schnell. Nach erfolgreichem Test zeigt das Modellfeld
// die Modelle an, die der Server tatsächlich meldet.
export const AI_PROVIDERS: AiProviderInfo[] = [
  {
    id: "openai",
    name: "OpenAI",
    desc: "GPT-Modelle",
    defaultEndpoint: "https://api.openai.com/v1",
    models: ["gpt-4o", "gpt-4o-mini", "o1-mini"],
    isLocal: false,
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    desc: "Claude-Modelle",
    defaultEndpoint: "https://api.anthropic.com/v1",
    models: ["claude-3-5-sonnet-20241022", "claude-3-haiku-20240307"],
    isLocal: false,
  },
  {
    id: "gemini",
    name: "Google Gemini",
    desc: "Gemini-Modelle",
    defaultEndpoint: "https://generativelanguage.googleapis.com/v1beta",
    models: ["gemini-1.5-pro", "gemini-1.5-flash"],
    isLocal: false,
  },
  {
    id: "ollama",
    name: "Ollama (Lokal & Offline)",
    desc: "100% privat, ohne Datenversand",
    defaultEndpoint: "http://localhost:11434",
    models: ["llama3", "mistral", "qwen2.5"],
    isLocal: true,
  },
  {
    id: "custom",
    name: "LM Studio / Custom",
    desc: "Lokaler OpenAI-kompatibler Server",
    defaultEndpoint: "http://localhost:1234/v1",
    models: ["local-model"],
    isLocal: true,
  },
];

export const findAiProvider = (id: string | undefined): AiProviderInfo | undefined =>
  AI_PROVIDERS.find((p) => p.id === id);
