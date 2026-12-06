import React from "react";
import { useTranslation } from "react-i18next";
import { FolderPlus, FolderOpen, Download, Sparkles } from "lucide-react";
import { StartupActionCard } from "./StartupActionCard";

interface StartupActionsProps {
  hasLastProject: boolean;
  disabled: boolean;
  onNewProject: () => void;
  onOpenProject: () => void;
  onOpenDemo: () => void;
  onImportScrivener: () => void;
}

export const StartupActions: React.FC<StartupActionsProps> = ({
  hasLastProject,
  disabled,
  onNewProject,
  onOpenProject,
  onOpenDemo,
  onImportScrivener,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-1.5">
      <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">
        {hasLastProject ? t("startup.chooseAction", "Oder neue Aktion wählen") : t("startup.startAction", "Projekt starten")}
      </span>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StartupActionCard
          icon={FolderPlus}
          title={t("startup.actionNew", "Neues Projekt")}
          description={t("startup.actionNewDesc", "Leeres Manuskript ohne Beispieldateien")}
          onClick={onNewProject}
          disabled={disabled}
          hoverBorderClass="hover:border-indigo-500 dark:hover:border-indigo-500"
          iconClass="bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
        />
        <StartupActionCard
          icon={FolderOpen}
          title={t("startup.actionOpen", "Projekt öffnen")}
          description={t("startup.actionOpenDesc", "Bestehenden .miranovel-Projektordner öffnen")}
          onClick={onOpenProject}
          disabled={disabled}
          hoverBorderClass="hover:border-emerald-500 dark:hover:border-emerald-500"
          iconClass="bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
        />
        <StartupActionCard
          icon={Sparkles}
          title={t("startup.actionDemo", "Demo-Projekt")}
          description={t("startup.actionDemoDesc", "Kapitel 1 mit Szenen 1–5 direkt testen")}
          onClick={onOpenDemo}
          disabled={disabled}
          hoverBorderClass="hover:border-amber-500 dark:hover:border-amber-500"
          iconClass="bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400"
        />
        <StartupActionCard
          icon={Download}
          title="Scrivener"
          description={t("startup.actionScrivenerDesc", "Bestehendes .scriv Projekt importieren")}
          onClick={onImportScrivener}
          disabled={disabled}
          hoverBorderClass="hover:border-purple-500 dark:hover:border-purple-500"
          iconClass="bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400"
        />
      </div>
    </div>
  );
};
