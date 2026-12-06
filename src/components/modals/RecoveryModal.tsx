import React from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react";

export interface RecoverableSessionData {
  workDir: string;
  containerPath: string;
  openedAt: string;
  lastSavedAt: string;
  hasUnsavedChanges: boolean;
}

interface Props {
  sessions: RecoverableSessionData[];
  onRecover: (session: RecoverableSessionData) => Promise<void>;
  onDiscard: (session: RecoverableSessionData) => Promise<void>;
  onClose: () => void;
}

export const RecoveryModal: React.FC<Props> = ({
  sessions,
  onRecover,
  onDiscard,
  onClose,
}) => {
  const { t } = useTranslation();
  const [busyDir, setBusyDir] = React.useState<string | null>(null);

  if (!sessions || sessions.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-5 border-b border-slate-100 dark:border-neutral-800 flex items-center gap-3 bg-amber-500/10">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-neutral-100 text-sm">
              {t("recovery.title", "Nicht gespeicherte Sitzung gefunden")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              {t(
                "recovery.subtitle",
                "MiraNovel wurde möglicherweise unerwartet beendet. Du kannst den letzten Stand wiederherstellen."
              )}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-3 max-h-80 overflow-y-auto">
          {sessions.map((s) => {
            const fileName =
              s.containerPath.split(/[/\\]/).pop() || "Projekt";
            const isBusy = busyDir === s.workDir;
            return (
              <div
                key={s.workDir}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950/40 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium text-xs text-slate-800 dark:text-neutral-200 block truncate">
                      {fileName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400 block">
                      {t("recovery.opened", "Zuletzt geöffnet:")}{" "}
                      {new Date(s.openedAt).toLocaleString()}
                    </span>
                  </div>
                  {s.hasUnsavedChanges && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                      {t("recovery.unsavedTag", "Ungespeichert")}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-neutral-800/60">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      if (
                        window.confirm(
                          t(
                            "recovery.confirmDiscard",
                            "Möchtest du diese nicht gespeicherte Arbeitskopie wirklich endgültig löschen?"
                          )
                        )
                      ) {
                        setBusyDir(s.workDir);
                        try {
                          await onDiscard(s);
                        } finally {
                          setBusyDir(null);
                        }
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t("recovery.discard", "Verwerfen")}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyDir(s.workDir);
                      try {
                        await onRecover(s);
                      } finally {
                        setBusyDir(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t("recovery.recover", "Wiederherstellen")}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-slate-100 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 transition font-medium"
          >
            {t("common.close", "Schließen")}
          </button>
        </div>
      </div>
    </div>
  );
};
