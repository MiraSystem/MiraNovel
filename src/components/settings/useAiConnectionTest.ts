import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppSettings } from "../../types/settings";
import { AiTestResult, testAiConnection } from "./testAiConnection";

export interface AiTestStatus {
  loading: boolean;
  success?: boolean;
  message?: string;
  models?: string[];
}

const TIMEOUT_MS = 6000;

/** Verbindungstest mit Timeout. Ein neuer Test oder eine Änderung verwirft alte Ergebnisse. */
export function useAiConnectionTest() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<AiTestStatus | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);

  const cancel = useCallback(() => {
    runIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    cancel();
    setStatus(null);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  const toMessage = useCallback(
    (result: AiTestResult): string => {
      if (result.ok) {
        const count = result.models.length;
        return count > 0
          ? t("settings.ai.testSuccessModels", "Verbindung erfolgreich! {{count}} Modelle gefunden.", { count })
          : t("settings.ai.testSuccess", "Verbindung erfolgreich!");
      }
      switch (result.reason) {
        case "missingKey":
          return t("settings.ai.missingApiKey", "Bitte gib zuerst einen gültigen API-Schlüssel ein.");
        case "invalidKey":
          return t("settings.ai.invalidKey", "API-Schlüssel ungültig oder abgelaufen (HTTP {{status}}).", { status: result.status });
        case "http":
          return t("settings.ai.httpError", "Server antwortet mit Fehler: HTTP {{status}}", { status: result.status });
        case "timeout":
          return t("settings.ai.timeout", "Verbindungs-Timeout (Server reagiert nicht)");
        case "unknownProvider":
          return t("settings.ai.unknownProvider", "Unbekannter Anbieter. Bitte oben einen Anbieter auswählen.");
        default:
          return t("settings.ai.networkError", "Netzwerkfehler oder Server nicht erreichbar");
      }
    },
    [t],
  );

  const run = useCallback(
    async (ai: AppSettings["ai"]) => {
      cancel();
      const runId = runIdRef.current;
      const controller = new AbortController();
      controllerRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
      setStatus({ loading: true });

      try {
        const result = await testAiConnection({
          provider: ai.provider,
          endpoint: ai.endpoint,
          apiKey: ai.apiKey ?? "",
          signal: controller.signal,
        });
        if (runId !== runIdRef.current) return; // veraltet
        setStatus({
          loading: false,
          success: result.ok,
          message: toMessage(result),
          models: result.ok ? result.models : undefined,
        });
      } finally {
        clearTimeout(timeoutId);
      }
    },
    [cancel, toMessage],
  );

  return { status, run, reset };
}
