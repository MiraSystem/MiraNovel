import React from "react";
import { useTranslation } from "react-i18next";
import { Calendar, GitCompare, RotateCcw } from "lucide-react";
import { SnapshotMeta } from "../../types/snapshot";

interface SnapshotListItemProps {
  snapshot: SnapshotMeta;
  formattedTime: string;
  disabled: boolean;
  onCompare: () => void;
  onRollback: () => void;
}

const ACTION =
  "px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export const SnapshotListItem: React.FC<SnapshotListItemProps> = ({ snapshot, formattedTime, disabled, onCompare, onRollback }) => {
  const { t } = useTranslation();

  return (
    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 hover:border-indigo-400 dark:hover:border-indigo-500 transition-all space-y-2 shadow-xs">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 truncate">
          <Calendar className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
          <span className="truncate">{formattedTime}</span>
        </span>
        <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono border border-slate-200/50 dark:border-slate-700/50">
          {snapshot.wordCount} {t("snapshots.wordsUnit", "W.")}
        </span>
      </div>

      {snapshot.description && (
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words bg-slate-50 dark:bg-slate-900/60 p-2 rounded border border-slate-100 dark:border-slate-800">
          {snapshot.description}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={onCompare}
          disabled={disabled}
          className={`${ACTION} hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400`}
          title={t("snapshots.compareTooltip", "Wort-Vergleich (Diff) mit aktuellem Text")}
        >
          <GitCompare className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>{t("snapshots.diffBtn", "Diff")}</span>
        </button>
        <button
          type="button"
          onClick={onRollback}
          disabled={disabled}
          className={`${ACTION} hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400`}
          title={t("snapshots.rollbackTooltip", "Text auf diesen Snapshot zurücksetzen (Sicherheits-Backup wird automatisch angelegt)")}
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>{t("snapshots.rollbackBtn", "Rollback")}</span>
        </button>
      </div>
    </div>
  );
};
