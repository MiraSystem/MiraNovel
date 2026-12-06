import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BookCheck, ShieldCheck, RefreshCw, AlertCircle, HelpCircle } from "lucide-react";
import { useLektoratStore } from "../../store/lektorat/lektoratStore";

interface Props {
  onOpenHelp?: (topicId?: string) => void;
}

export const LektoratTab: React.FC<Props> = ({ onOpenHelp }) => {
  const { t } = useTranslation();
  const { status, loadStatus, lastError } = useLektoratStore();

  useEffect(() => {
    loadStatus();
  }, []);

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
              <BookCheck className="w-4 h-4 text-amber-500" />
              <span>{t("settings.lektorat.title", "Lektorat")}</span>
            </h3>
            {onOpenHelp && (
              <button
                type="button"
                onClick={() => onOpenHelp("lektorat")}
                aria-label={t("common.help", "Hilfe zum Lektorat öffnen")}
                className="p-1 rounded-md text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3 h-3" />
            <span>{t("settings.lektorat.enabled", "Aktiv")}</span>
          </span>
        </div>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-4">
          {t(
            "settings.lektorat.desc",
            "Integriertes Offline-Modul für Rechtschreib-, Grammatik- und Stilprüfung."
          )}
        </p>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-2 mb-4 text-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
            <span>{t("settings.lektorat.features", "Verfügbare Module")}</span>
            <span className="font-mono text-slate-700 dark:text-neutral-300">
              {(status?.features || ["core", "lektorat.spellcheck", "lektorat.grammar", "lektorat.style"]).join(", ")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="text-xs px-3 py-1.5 rounded-md bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 flex items-center gap-1 cursor-pointer"
            onClick={() => loadStatus()}
          >
            <RefreshCw className="w-3 h-3" />
            {t("settings.lektorat.refresh", "Status aktualisieren")}
          </button>
        </div>

        {lastError && (
          <div className="mt-3 p-2 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="w-3 h-3" />
            <span>{lastError}</span>
          </div>
        )}
      </div>
    </div>
  );
};
