import React from "react";
import { Check } from "lucide-react";
import { AiProvider } from "../../types/settings";
import { AI_PROVIDERS } from "./aiProviders";

interface AiProviderGridProps {
  selected: AiProvider;
  onSelect: (provider: AiProvider) => void;
}

export const AiProviderGrid: React.FC<AiProviderGridProps> = ({ selected, onSelect }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
    {AI_PROVIDERS.map((prov) => {
      const isSelected = selected === prov.id;
      return (
        <button
          key={prov.id}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(prov.id)}
          className={`p-3 rounded-xl border text-left transition cursor-pointer ${
            isSelected
              ? "bg-amber-500/15 border-amber-500 shadow-xs"
              : "bg-white dark:bg-neutral-950/60 border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-xs text-slate-800 dark:text-neutral-200">{prov.name}</span>
            {isSelected && <Check className="w-3.5 h-3.5 text-amber-500" />}
          </div>
          <div className="text-[10px] text-slate-400">{prov.desc}</div>
        </button>
      );
    })}
  </div>
);
