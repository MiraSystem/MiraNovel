import React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, AlertTriangle, Info, CheckCircle2, Loader2 } from "lucide-react";
import { ContinuityIssue } from "../../types/atlas";

interface Props {
  issues: ContinuityIssue[];
  status?: "untested" | "running" | "failed" | "evaluated";
  onOpenScene: (sceneId: string) => void;
  onOpenEntity: (entityId: string) => void;
}

export const AtlasContinuityView: React.FC<Props> = ({
  issues,
  status = "evaluated",
  onOpenScene,
  onOpenEntity,
}) => {
  const { t } = useTranslation();

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const infos = issues.filter((i) => i.severity === "info");

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 dark:bg-neutral-950/40">
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>{t("atlas.continuityEngine", "Deterministische Kontinuitätsprüfung (ohne KI)")}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            {t("atlas.continuityDesc", "Prüft logische Inkonsistenzen: Fehlende Referenzen, unplausible gleichzeitige Aufenthalte an verschiedenen Orten, negative Reisedauern und zyklische Ereignisse.")}
          </p>
        </div>

        {/* Status-Banner */}
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("atlas.errors", "Fehler")}</span>
              <span className="text-base font-bold text-slate-800 dark:text-neutral-100">{errors.length}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("atlas.warnings", "Warnungen")}</span>
              <span className="text-base font-bold text-slate-800 dark:text-neutral-100">{warnings.length}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("atlas.hints", "Hinweise")}</span>
              <span className="text-base font-bold text-slate-800 dark:text-neutral-100">{infos.length}</span>
            </div>
          </div>
        </div>

        {/* Liste aller Hinweise */}
        <div className="space-y-2.5">
          {status === "running" ? (
            <div className="p-8 rounded-xl bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-2">
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
              <div className="text-sm font-semibold text-slate-700 dark:text-neutral-300">
                {t("atlas.checkingContinuity", "Kontinuitätsprüfung wird durchgeführt...")}
              </div>
            </div>
          ) : status === "failed" ? (
            <div className="p-8 rounded-xl bg-red-500/10 border border-red-500/20 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
              <div className="text-sm font-bold text-red-700 dark:text-red-400">
                {t("atlas.checkFailed", "Kontinuitätsprüfung fehlgeschlagen")}
              </div>
              <p className="text-xs text-red-600/80 dark:text-red-400/80">
                {t("atlas.checkFailedDesc", "Der Prüflauf konnte aufgrund eines Fehlers nicht abgeschlossen werden.")}
              </p>
            </div>
          ) : status === "untested" ? (
            <div className="p-8 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-2">
              <Info className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-medium text-slate-600 dark:text-neutral-400">
                {t("atlas.notCheckedYet", "Noch keine Kontinuitätsprüfung für dieses Projekt durchgeführt.")}
              </div>
            </div>
          ) : issues.length === 0 ? (
            <div className="p-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {t("atlas.allClean", "Keine logischen Kontinuitäts-Widersprüche gefunden!")}
              </div>
              <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
                {t("atlas.allCleanDesc", "Alle Figuren, Schauplätze, Zeiten und Beziehungen sind konsistent.")}
              </p>
            </div>
          ) : (
            issues.map((issue, idx) => {
              const isErr = issue.severity === "error";
              const isWarn = issue.severity === "warning";

              return (
                <div
                  key={`${issue.ruleId}-${idx}`}
                  className={`p-3.5 rounded-xl border text-xs space-y-2 bg-white dark:bg-neutral-900 ${
                    isErr
                      ? "border-red-500/30 bg-red-500/5"
                      : isWarn
                      ? "border-amber-500/30 bg-amber-500/5"
                      : "border-sky-500/30 bg-sky-500/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isErr && <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}
                      {isWarn && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />}
                      {!isErr && !isWarn && <Info className="w-4 h-4 text-sky-500 shrink-0" />}
                      <span className="font-semibold text-slate-800 dark:text-neutral-100">{issue.message}</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-500 shrink-0">
                      {issue.ruleId}
                    </span>
                  </div>

                  {issue.suggestion && (
                    <p className="text-[11px] text-slate-600 dark:text-neutral-300 italic pl-6">
                      💡 {issue.suggestion}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pl-6 pt-1 text-[11px]">
                    {issue.sceneIds.map((scId) => (
                      <button
                        key={scId}
                        type="button"
                        onClick={() => onOpenScene(scId)}
                        className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        Szene {scId} →
                      </button>
                    ))}
                    {issue.entityIds.map((entId) => (
                      <button
                        key={entId}
                        type="button"
                        onClick={() => onOpenEntity(entId)}
                        className="text-slate-500 hover:text-slate-800 dark:hover:text-neutral-200 cursor-pointer"
                      >
                        Entität {entId}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
