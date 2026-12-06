import React from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Trash2 } from "lucide-react";
import { RecentProject } from "../../utils/recentProjects";

interface RecentProjectListProps {
  items: RecentProject[];
  busyKey: string | null;
  isBusy: boolean;
  formatDate: (iso: string) => string;
  onOpen: (path: string) => void;
  onRemove?: (path: string) => void;
}

export const RecentProjectList: React.FC<RecentProjectListProps> = ({
  items,
  busyKey,
  isBusy,
  formatDate,
  onOpen,
  onRemove,
}) => {
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
        {t("startup.moreRecents", "Weitere zuletzt geöffnete Projekte")}
      </span>
      <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
        {items.map((item) => (
          <div
            key={item.path}
            aria-disabled={isBusy}
            onClick={() => {
              if (!isBusy) onOpen(item.path);
            }}
            className={`flex items-center justify-between p-2 rounded-lg transition-colors group ${
              isBusy
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            }`}
          >
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                {item.title}
              </p>
              <p className="text-[10px] text-slate-400 font-mono truncate">{item.path}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {busyKey === item.path ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              ) : (
                <span className="text-[10px] text-slate-400 hidden sm:inline">
                  {item.lastOpened ? formatDate(item.lastOpened) : ""}
                </span>
              )}
              {onRemove && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.path);
                  }}
                  className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:hidden"
                  title={t("startup.removeTooltip", "Aus Verlauf entfernen")}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
