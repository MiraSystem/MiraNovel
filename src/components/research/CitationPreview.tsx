import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy } from "lucide-react";

interface CitationPreviewProps {
  citation: string;
}

export const CitationPreview: React.FC<CitationPreviewProps> = ({ citation }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  if (!citation) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopyFailed(false);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/30 flex items-start justify-between gap-3 text-xs">
      <div>
        <span className="font-bold text-sky-800 dark:text-sky-300 block mb-1">
          {t("entities.citationPreview", "Formatierte Quellenangabe (Zitierweise):")}
        </span>
        <p className="font-serif italic text-slate-700 dark:text-slate-300 select-all">{citation}</p>
        {copyFailed && (
          <p className="text-[10px] text-rose-500 mt-1">
            {t("entities.copyFailed", "Kopieren nicht möglich. Bitte Text markieren und manuell kopieren.")}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-medium text-[11px] transition-colors"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{copied ? t("common.copied", "Kopiert") : t("entities.copyCitation", "Kopieren")}</span>
      </button>
    </div>
  );
};
