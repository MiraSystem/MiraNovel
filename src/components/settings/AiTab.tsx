import React from "react";
import { useTranslation } from "react-i18next";
import { Bot, Check, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { AppSettings, AiProvider } from "../../types/settings";
import { findAiProvider } from "./aiProviders";
import { useAiConnectionTest } from "./useAiConnectionTest";
import { AiProviderGrid } from "./AiProviderGrid";
import { AiConnectionFields } from "./AiConnectionFields";

interface Props {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export const AiTab: React.FC<Props> = ({ settings, onUpdate }) => {
  const { t } = useTranslation();
  const ai = settings.ai;
  const { status, run, reset } = useAiConnectionTest();
  const provider = findAiProvider(ai.provider);

  const updateAi = (patch: Partial<AppSettings["ai"]>) => {
    onUpdate({ ai: { ...ai, ...patch } });
    reset(); // altes Testergebnis passt nicht mehr zu den geänderten Daten
  };

  const handleSelectProvider = (id: AiProvider) => {
    // Erneuter Klick auf denselben Anbieter überschreibt keine eigenen Einstellungen.
    if (id === ai.provider) return;
    const next = findAiProvider(id);
    if (!next) return;
    updateAi({ provider: id, endpoint: next.defaultEndpoint, model: next.models[0] ?? "" });
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-amber-500" />
            <span>{t("settings.ai.title", "Künstliche Intelligenz (Lektoratsassistent)")}</span>
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            <span>{t("settings.ai.localBadge", "Datenschutz & Opt-In")}</span>
          </span>
        </div>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-4">
          {t(
            "settings.ai.desc",
            "Verbinde deinen bevorzugten KI-Provider für Textanalyse, Synonyme und Lektorat. Deine Texte werden nur bei aktiver Anfrage übermittelt.",
          )}
        </p>
        <AiProviderGrid selected={ai.provider} onSelect={handleSelectProvider} />
        {provider && !provider.isLocal && (
          <p className="text-[11px] text-amber-700 dark:text-amber-400 -mt-2 mb-2">
            {t(
              "settings.ai.cloudNotice",
              "Cloud-Anbieter: Bei jeder KI-Anfrage wird der betroffene Text an {{name}} übertragen.",
              { name: provider.name },
            )}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-4">
        <AiConnectionFields
          ai={ai}
          showApiKey={ai.provider !== "ollama"}
          modelSuggestions={status?.models ?? provider?.models ?? []}
          onChange={updateAi}
        />

        <div className="pt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => run(ai)}
            disabled={status?.loading}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-neutral-950 font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
          >
            {status?.loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{t("settings.ai.testConnection", "Verbindung jetzt testen")}</span>
          </button>

          {status && !status.loading && (
            <div
              role={status.success ? "status" : "alert"}
              title={status.message}
              className={`flex items-center gap-1.5 text-xs font-medium min-w-0 ${
                status.success ? "text-emerald-500" : "text-rose-500"
              }`}
            >
              {status.success ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span className="truncate">{status.message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
