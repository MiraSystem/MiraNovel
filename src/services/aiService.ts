import { AiSettings } from "../types/settings";
import { findAiProvider } from "../components/settings/aiProviders";

export interface AiQuickAction {
  id: string;
  label: string;
  icon: string;
  description: string;
  buildPrompt: (text: string, context?: string) => string;
}

/**
 * Prüft, ob eine KI ordnungsgemäß eingerichtet und einsatzbereit ist.
 */
export function isAiConfigured(ai?: AiSettings): boolean {
  if (!ai || !ai.provider) return false;

  const endpoint = (ai.endpoint || "").trim();
  const key = (ai.apiKey || "").trim();

  switch (ai.provider) {
    case "ollama":
      return endpoint.length > 0;
    case "openai":
    case "anthropic":
    case "gemini":
      return key.length > 0;
    case "custom":
      return endpoint.length > 0;
    default:
      return false;
  }
}

/**
 * Gibt den Anzeigenamen des verbundenen Anbieters und Modells zurück.
 */
export function getAiConnectionSummary(ai?: AiSettings): { providerName: string; modelName: string; isLocal: boolean } {
  if (!ai) return { providerName: "Keine KI", modelName: "", isLocal: false };
  const provider = findAiProvider(ai.provider);
  return {
    providerName: provider?.name || ai.provider,
    modelName: ai.model || provider?.models[0] || "Standard",
    isLocal: provider?.isLocal ?? false,
  };
}

export const AI_QUICK_ACTIONS: AiQuickAction[] = [
  {
    id: "continue",
    label: "Weiterschreiben",
    icon: "PenTool",
    description: "Schreibt die Szene passend zum Kontext fort",
    buildPrompt: (text, context) =>
      `Du bist ein erfahrener Romanautor und Lektor.
Setze den folgenden Text nahtlos und stimmungsvoll fort. Behalte den Erzählton, die Perspektive und das Tempo bei.
Schreibe 1 bis 2 fesselnde Absätze ohne Meta-Kommentar oder Erklärungen.

${context ? `VORHERIGER KONTEXT DER SZENE:\n${context}\n\n` : ""}TEXT ZUM FORTSETZEN:
"${text || context || ""}"`,
  },
  {
    id: "polish",
    label: "Polieren & Verbessern",
    icon: "Sparkles",
    description: "Verbessert Stil, Sprachrhythmus und Eleganz",
    buildPrompt: (text) =>
      `Du bist ein präziser literarischer Lektor.
Formuliere den folgenden Textausschnitt stilistisch eleganter und flüssiger um. 
Behalte die ursprüngliche Aussage, Stimmung und Perspektive exakt bei.
Gib ausschließlich den überarbeiteten Text zurück, ohne Anführungszeichen und ohne einleitende Worte.

ZU ÜBERARBEITENDER TEXT:
"${text}"`,
  },
  {
    id: "shorten",
    label: "Kürzen & Straffen",
    icon: "Scissors",
    description: "Entfernt Redundanzen und Füllwörter",
    buildPrompt: (text) =>
      `Du bist ein scharfsinniger Lektor.
Kürze und straffe den folgenden Textausschnitt. Entferne Füllwörter, Doppelungen und Weitschweifigkeit, ohne den emotionalen Kern oder wichtige Handlungsdetails zu verlieren.
Gib ausschließlich den gestrafften Text zurück.

TEXT:
"${text}"`,
  },
  {
    id: "expand",
    label: "Show, don't tell",
    icon: "Maximize2",
    description: "Erweitert um Sinneswahrnehmungen & Tiefe",
    buildPrompt: (text) =>
      `Du bist ein Meister des 'Show, don't tell' im Romanhandwerk.
Verwandle die folgende Behauptung/Aussage in eine lebendige, bildhafte Szene mit sinnlichen Details (Gerüche, Geräusche, Körpersprache, Licht).
Vermeide Klischees. Gib nur die erweiterte Szene zurück.

TEXT:
"${text}"`,
  },
  {
    id: "synonyms",
    label: "Synonyme & Wortwahl",
    icon: "BookOpen",
    description: "Schlägt ausdrucksstarke Alternativen vor",
    buildPrompt: (text) =>
      `Schlage für die folgende Formulierung oder das markierte Wort 4 bis 6 ausdrucksstarke, literarische Alternativen und Synonyme vor, sortiert nach Nuancen.
Gib eine kurze stichpunktartige Liste mit jeweils einer winzigen Erklärung des Tonfalls zurück.

WORT / TEXT:
"${text}"`,
  },
  {
    id: "proofread",
    label: "Stil- & Lektoratscheck",
    icon: "CheckCheck",
    description: "Findet Schwachstellen, Wiederholungen und Grammatikfehler",
    buildPrompt: (text) =>
      `Analysiere den folgenden Roman-Ausschnitt als Lektor.
1. Korrigiere Rechtschreibung und Grammatik.
2. Weise auf unabsichtliche Wortwiederholungen oder Stilbrüche hin.
3. Gib am Ende den vollständig korrigierten Textblock an.

TEXT:
"${text}"`,
  },
];

export interface GenerateAiOptions {
  prompt: string;
  selection?: string;
  context?: string;
  ai: AiSettings;
  signal?: AbortSignal;
}

/**
 * Führt die Anfrage an den konfigurierten KI-Provider aus und liefert die Textantwort.
 */
export async function generateAiText({
  prompt,
  selection,
  context,
  ai,
  signal,
}: GenerateAiOptions): Promise<string> {
  const provider = ai.provider;
  const endpoint = (ai.endpoint || "").trim().replace(/\/+$/, "");
  const apiKey = (ai.apiKey || "").trim();
  const model = ai.model || "gpt-4o-mini";

  // Baue die Nachricht für das Modell
  let userContent = prompt;
  if (selection && !prompt.includes(selection)) {
    userContent += `\n\nAUSGEWÄHLTER TEXT:\n"${selection}"`;
  }
  if (context && !prompt.includes(context)) {
    userContent = `[KONTEXT DER SZENE: ${context.slice(-600)}]\n\n${userContent}`;
  }

  const systemPrompt =
    "Du bist ein professioneller, kreativer Lektor und Schreibassistent für Romanautoren. " +
    "Antworte direkt, präzise und in hoher literarischer Qualität auf Deutsch (oder in der Sprache des Texts). " +
    "Füge keine unnötigen Meta-Floskeln wie 'Hier ist dein Text:' hinzu, es sei denn, Erklärungen wurden explizit verlangt.";

  if (provider === "openai" || provider === "custom") {
    const url = `${endpoint}/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      temperature: 0.7,
    };

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`KI-Anfrage fehlgeschlagen (${res.status}): ${errText || res.statusText}`);
    }

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (!reply) throw new Error("Keine Textantwort von der KI erhalten.");
    return reply.trim();
  }

  if (provider === "anthropic") {
    const url = `${endpoint}/messages`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    };

    const body = {
      model,
      system: systemPrompt,
      messages: [{ role: "user", content: userContent }],
      max_tokens: 2048,
      temperature: 0.7,
    };

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Anthropic-Anfrage fehlgeschlagen (${res.status}): ${errText || res.statusText}`);
    }

    const data = await res.json();
    const textPart = data?.content?.find((c: { type: string; text?: string }) => c.type === "text");
    if (!textPart?.text) throw new Error("Keine Textantwort von Claude erhalten.");
    return textPart.text.trim();
  }

  if (provider === "gemini") {
    const cleanModel = model.replace(/^models\//, "");
    const url = `${endpoint}/models/${cleanModel}:generateContent`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    };

    const body = {
      contents: [
        {
          role: "user",
          parts: [{ text: `${systemPrompt}\n\n${userContent}` }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
      },
    };

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini-Anfrage fehlgeschlagen (${res.status}): ${errText || res.statusText}`);
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error("Keine Textantwort von Gemini erhalten.");
    return reply.trim();
  }

  if (provider === "ollama") {
    const url = `${endpoint}/api/generate`;
    const body = {
      model,
      system: systemPrompt,
      prompt: userContent,
      stream: false,
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Ollama-Anfrage fehlgeschlagen (${res.status}): ${errText || res.statusText}`);
    }

    const data = await res.json();
    if (!data?.response) throw new Error("Keine Antwort von Ollama erhalten.");
    return data.response.trim();
  }

  throw new Error(`Unbekannter KI-Anbieter: ${provider}`);
}
