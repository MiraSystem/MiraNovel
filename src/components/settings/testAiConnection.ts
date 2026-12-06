import { AiProvider } from "../../types/settings";

export type AiTestResult =
  | { ok: true; models: string[] }
  | { ok: false; reason: "missingKey" | "invalidKey" | "http" | "timeout" | "network" | "unknownProvider"; status?: number };

interface AiTestInput {
  provider: AiProvider | string;
  endpoint: string;
  apiKey: string;
  signal: AbortSignal;
}

interface RequestSpec {
  url: string;
  headers: Record<string, string>;
  invalidKeyStatuses: number[];
  extractModels: (data: unknown) => string[];
}

const ids = (list: unknown, field: "id" | "name"): string[] =>
  Array.isArray(list) ? list.map((m) => String((m as Record<string, unknown>)?.[field] ?? "")).filter(Boolean) : [];

function buildRequest(provider: string, base: string, key: string): RequestSpec | null {
  const openAiLike = (data: unknown) => ids((data as { data?: unknown })?.data, "id");
  switch (provider) {
    case "ollama":
      return { url: `${base}/api/tags`, headers: {}, invalidKeyStatuses: [], extractModels: (d) => ids((d as { models?: unknown })?.models, "name") };
    case "custom":
      return { url: `${base}/models`, headers: key ? { Authorization: `Bearer ${key}` } : {}, invalidKeyStatuses: [401], extractModels: openAiLike };
    case "openai":
      return { url: `${base}/models`, headers: { Authorization: `Bearer ${key}` }, invalidKeyStatuses: [401], extractModels: openAiLike };
    case "anthropic":
      return {
        url: `${base}/models`,
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          // Ohne diesen Header blockt Anthropic Anfragen aus einer WebView per CORS.
          "anthropic-dangerous-direct-browser-access": "true",
        },
        invalidKeyStatuses: [401],
        extractModels: openAiLike,
      };
    case "gemini":
      return {
        url: `${base}/models`,
        // Schlüssel im Header statt in der URL, damit er nicht in Logs landet.
        headers: { "x-goog-api-key": key },
        invalidKeyStatuses: [400, 401, 403],
        extractModels: (d) =>
          ids((d as { models?: unknown })?.models, "name").map((n) => n.replace(/^models\//, "")),
      };
    default:
      return null;
  }
}

/** Prüft die Verbindung zum KI-Anbieter und liefert bei Erfolg die verfügbaren Modelle. */
export async function testAiConnection({ provider, endpoint, apiKey, signal }: AiTestInput): Promise<AiTestResult> {
  const base = endpoint.trim().replace(/\/+$/, "");
  const key = apiKey.trim();
  const isCloud = provider === "openai" || provider === "anthropic" || provider === "gemini";
  if (isCloud && !key) return { ok: false, reason: "missingKey" };

  const spec = buildRequest(provider, base, key);
  if (!spec) return { ok: false, reason: "unknownProvider" };

  try {
    const res = await fetch(spec.url, { headers: spec.headers, signal });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      return { ok: true, models: spec.extractModels(data) };
    }
    if (spec.invalidKeyStatuses.includes(res.status)) return { ok: false, reason: "invalidKey", status: res.status };
    return { ok: false, reason: "http", status: res.status };
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return { ok: false, reason: isAbort ? "timeout" : "network" };
  }
}
