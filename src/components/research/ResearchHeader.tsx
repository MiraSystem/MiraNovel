import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Library } from "lucide-react";
import { STATUS_COLORS, STATUS_OPTIONS, ResearchStatus, toResearchStatus } from "./researchOptions";

interface ResearchHeaderProps {
  title: string;
  isRoot: boolean;
  status: unknown;
  onRenameTitle?: (newTitle: string) => void;
  onChangeStatus: (status: ResearchStatus) => void;
  children?: React.ReactNode;
}

export const ResearchHeader: React.FC<ResearchHeaderProps> = ({
  title,
  isRoot,
  status,
  onRenameTitle,
  onChangeStatus,
  children,
}) => {
  const { t } = useTranslation();
  const [localTitle, setLocalTitle] = useState(title);
  const skipCommitRef = useRef(false);
  const currentStatus = toResearchStatus(status);

  useEffect(() => {
    setLocalTitle(title);
  }, [title]);

  // Umbenennen erst beim Verlassen des Feldes oder Enter, nicht bei jedem Tastendruck.
  const commitTitle = () => {
    const trimmed = localTitle.trim();
    if (!trimmed) {
      setLocalTitle(title);
      return;
    }
    if (trimmed !== title) onRenameTitle?.(trimmed);
  };

  return (
    <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 mr-4">
          <div className="w-12 h-12 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm">
            <Library className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={isRoot ? t("binder.research", "Recherche") : localTitle}
              readOnly={isRoot || !onRenameTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              onBlur={() => {
                if (skipCommitRef.current) {
                  skipCommitRef.current = false;
                  return;
                }
                if (!isRoot) commitTitle();
              }}
              onKeyDown={(e) => {
                if (isRoot) return;
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                  // Eingabe verwerfen, ohne beim Blur umzubenennen
                  skipCommitRef.current = true;
                  setLocalTitle(title);
                  e.currentTarget.blur();
                }
              }}
              placeholder={t("entities.researchTitlePlaceholder", "Titel der Quelle oder Recherche")}
              className={`text-2xl font-serif font-bold text-slate-900 dark:text-white bg-transparent w-full focus:outline-none ${
                isRoot ? "cursor-default select-none" : ""
              }`}
            />
            <p className="text-xs text-slate-500 mt-0.5">
              {t("entities.researchSubtitle", "Quellennachweise, Hintergrundmaterial & Primärrecherchen")}
            </p>
          </div>
        </div>
        <select
          value={currentStatus}
          onChange={(e) => onChangeStatus(toResearchStatus(e.target.value))}
          aria-label={t("entities.researchStatusLabel", "Status")}
          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border border-transparent cursor-pointer focus:outline-none ${STATUS_COLORS[currentStatus]}`}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {t(opt.i18nKey, opt.fallback)}
            </option>
          ))}
        </select>
      </div>
      {children}
    </div>
  );
};
