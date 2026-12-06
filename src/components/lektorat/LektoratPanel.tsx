import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BookCheck, ShieldCheck, AlertTriangle } from "lucide-react";
import { useLektoratStore } from "../../store/lektorat/lektoratStore";
import { LektoratIssue } from "../../api/lektoratApi";

export const LektoratPanel: React.FC = () => {
  const { t } = useTranslation();
  const { issues, isAnalyzing, lastError, loadStatus, analyze, clearIssues } = useLektoratStore();

  useEffect(() => {
    loadStatus();
  }, []);

  const handleQuickStyleCheck = async () => {
    // Minimaler Testaufruf – Text kommt später aus Editor
    await analyze({
      text: "Das ist eigentlich irgendwie ein Test. " + "Dies ist ein sehr langer Satz, der absichtlich viele Wörter enthält, um zu prüfen, ob die Stilprüfung lange Sätze erkennt und entsprechende Hinweise ausgibt. ",
      language: "de-DE",
      checkSpelling: false,
      checkGrammar: false,
      checkStyle: true,
    });
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-neutral-900">
      <div className="px-3 py-2 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookCheck className="w-4 h-4 text-amber-500" />
          <span className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
            {t("lektorat.title", "Lektorat")}
          </span>
        </div>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          {t("lektorat.enabled", "Aktiv")}
        </span>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-2 border-b border-slate-200 dark:border-neutral-800 flex items-center gap-2">
          <button
            className="text-xs px-2 py-1 rounded-md bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700"
            disabled={isAnalyzing}
            onClick={handleQuickStyleCheck}
          >
            {isAnalyzing ? t("lektorat.analyzing", "Analysiere...") : t("lektorat.styleQuick", "Stiltest (Beispiel)")}
          </button>
          <button
            className="text-xs px-2 py-1 rounded-md bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700"
            onClick={clearIssues}
          >
            {t("lektorat.clear", "Leeren")}
          </button>
        </div>
        <div className="flex-1 overflow-auto">
          {lastError && (
            <div className="m-2 p-2 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-3 h-3" />
              <span>{lastError}</span>
            </div>
          )}
          {issues.length === 0 && !lastError && (
            <div className="p-3 text-xs text-slate-500 dark:text-neutral-500">
              {t("lektorat.noIssues", "Keine Hinweise für den Testtext.")}
            </div>
          )}
          <ul className="divide-y divide-slate-100 dark:divide-neutral-800">
            {issues.map((issue: LektoratIssue) => (
              <li key={issue.id} className="p-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-slate-800 dark:text-neutral-200">{issue.message}</div>
                    <div className="text-[10px] text-slate-500 dark:text-neutral-500 mt-0.5">
                      {issue.category} • {issue.start}-{issue.end}
                    </div>
                  </div>
                  {issue.fingerprint && (
                    <button className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700">
                      {t("lektorat.ignore", "Ignorieren")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
