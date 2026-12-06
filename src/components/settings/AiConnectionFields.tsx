import React, { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Key, Server } from "lucide-react";
import { AppSettings } from "../../types/settings";

interface AiConnectionFieldsProps {
  ai: AppSettings["ai"];
  showApiKey: boolean;
  modelSuggestions: string[];
  onChange: (patch: Partial<AppSettings["ai"]>) => void;
}

const INPUT =
  "w-full bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-700 rounded-lg py-2 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-amber-500";
const LABEL = "text-xs font-semibold text-slate-700 dark:text-neutral-300 block mb-1";

export const AiConnectionFields: React.FC<AiConnectionFieldsProps> = ({ ai, showApiKey, modelSuggestions, onChange }) => {
  const { t } = useTranslation();
  const [keyVisible, setKeyVisible] = useState(false);
  const keyId = useId();
  const endpointId = useId();
  const modelId = useId();
  const listId = useId();

  return (
    <>
      {showApiKey && (
        <div>
          <label htmlFor={keyId} className={LABEL}>{t("settings.ai.apiKey", "API-Schlüssel:")}</label>
          <div className="relative flex items-center">
            <input
              id={keyId}
              type={keyVisible ? "text" : "password"}
              autoComplete="off"
              spellCheck={false}
              value={ai.apiKey ?? ""}
              onChange={(e) => onChange({ apiKey: e.target.value })}
              placeholder="sk-..."
              className={`${INPUT} pl-3 pr-16`}
            />
            <div className="absolute right-2 flex items-center gap-1 text-slate-400">
              <button
                type="button"
                onClick={() => setKeyVisible((v) => !v)}
                className="p-1 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label={keyVisible ? t("settings.ai.hideKey", "Schlüssel verbergen") : t("settings.ai.showKey", "Schlüssel anzeigen")}
              >
                {keyVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <Key className="w-3.5 h-3.5 ml-1" />
            </div>
          </div>
        </div>
      )}

      <div>
        <label htmlFor={endpointId} className={LABEL}>{t("settings.ai.endpoint", "API-Endpunkt (Server-URL):")}</label>
        <div className="relative">
          <input
            id={endpointId}
            type="text"
            spellCheck={false}
            value={ai.endpoint}
            onChange={(e) => onChange({ endpoint: e.target.value })}
            className={`${INPUT} px-3`}
          />
          <Server className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
        </div>
      </div>

      <div>
        <label htmlFor={modelId} className={LABEL}>{t("settings.ai.model", "Modellname:")}</label>
        <input
          id={modelId}
          type="text"
          spellCheck={false}
          list={modelSuggestions.length > 0 ? listId : undefined}
          value={ai.model}
          onChange={(e) => onChange({ model: e.target.value })}
          placeholder={t("settings.ai.modelPlaceholder", "z.B. gpt-4o, llama3...")}
          className={`${INPUT} px-3`}
        />
        {modelSuggestions.length > 0 && (
          <datalist id={listId}>
            {modelSuggestions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        )}
      </div>
    </>
  );
};
