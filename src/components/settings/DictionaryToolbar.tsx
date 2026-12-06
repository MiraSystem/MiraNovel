import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy, Download, Search, Trash2, Upload } from "lucide-react";

interface DictionaryToolbarProps {
  searchTerm: string;
  onSearch: (term: string) => void;
  hasWords: boolean;
  copied: boolean;
  onImport: (file: File) => void;
  onExport: () => void;
  onCopy: () => void;
  onClear: () => void;
}

const BTN =
  "p-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-300 transition text-[11px] flex items-center gap-1 disabled:opacity-40";

export const DictionaryToolbar: React.FC<DictionaryToolbarProps> = ({
  searchTerm,
  onSearch,
  hasWords,
  copied,
  onImport,
  onExport,
  onCopy,
  onClear,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center justify-between gap-2 mb-2 pt-2 border-t border-slate-100 dark:border-neutral-800/60">
      <div className="relative flex-1 max-w-xs">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={t("settings.dict.searchPlaceholder", "Wörter durchsuchen...")}
          aria-label={t("settings.dict.searchPlaceholder", "Wörter durchsuchen...")}
          className="w-full bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg pl-8 pr-2.5 py-1 text-[11px] focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-1">
        <input
          type="file"
          ref={fileInputRef}
          tabIndex={-1}
          accept=".txt,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => fileInputRef.current?.click()} title={t("settings.dict.importTitle", "Wörterbuch importieren (.txt / .json)")} className={BTN}>
          <Upload className="w-3 h-3" />
          <span className="hidden sm:inline">{t("common.import", "Import")}</span>
        </button>
        <button type="button" onClick={onExport} disabled={!hasWords} title={t("settings.dict.exportTitle", "Als Textdatei exportieren")} className={BTN}>
          <Download className="w-3 h-3" />
          <span className="hidden sm:inline">{t("common.export", "Export")}</span>
        </button>
        <button type="button" onClick={onCopy} disabled={!hasWords} title={t("settings.dict.copyAll", "Alle Wörter kopieren")} aria-label={t("settings.dict.copyAll", "Alle Wörter kopieren")} className={BTN}>
          {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
        </button>
        {hasWords && (
          <button
            type="button"
            onClick={onClear}
            title={t("settings.dict.clearAll", "Wörterbuch leeren")}
            aria-label={t("settings.dict.clearAll", "Wörterbuch leeren")}
            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 transition text-[11px]"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
