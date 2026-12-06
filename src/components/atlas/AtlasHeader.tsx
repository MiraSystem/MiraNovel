import React from "react";
import { useTranslation } from "react-i18next";
import {
  Users,
  MapPin,
  Share2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Plus,
} from "lucide-react";
import { AtlasTabId } from "./atlasViewTypes";
import { AtlasSnapshot } from "../../types/atlas";

interface Props {
  activeTab: AtlasTabId;
  onSelectTab: (tab: AtlasTabId) => void;
  snapshot: AtlasSnapshot | null;
  loading: boolean;
  onRefresh: () => void;
  onAddRelationship: () => void;
  onAddEvent: () => void;
}

export const AtlasHeader: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  snapshot,
  loading,
  onRefresh,
  onAddRelationship,
  onAddEvent,
}) => {
  const { t } = useTranslation();
  const issueCount = snapshot?.issues.length || 0;
  const errorCount = snapshot?.issues.filter((i) => i.severity === "error").length || 0;

  const tabs: { id: AtlasTabId; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: "relations", label: t("atlas.tabs.relations", "Beziehungsnetz"), icon: Share2, count: snapshot?.data.relationships.length },
    { id: "characters", label: t("atlas.tabs.characters", "Figuren"), icon: Users, count: snapshot?.characters.length },
    { id: "locations", label: t("atlas.tabs.locations", "Orte"), icon: MapPin, count: snapshot?.locations.length },
    { id: "timeline", label: t("atlas.tabs.timeline", "Bewegung & Zeit"), icon: Clock, count: snapshot?.timeline.entries.length },
    { id: "continuity", label: t("atlas.tabs.continuity", "Kontinuität"), icon: AlertTriangle, count: issueCount },
  ];

  return (
    <div className="border-b border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/80 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold border border-amber-500/30 shadow-2xs"
                  : "text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800/60"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    tab.id === "continuity" && errorCount > 0
                      ? "bg-red-500/15 text-red-600 dark:text-red-400 font-bold"
                      : "bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {activeTab === "relations" && (
          <button
            type="button"
            onClick={onAddRelationship}
            className="px-2.5 py-1 rounded-md bg-amber-500 text-neutral-950 font-semibold text-xs hover:bg-amber-400 transition flex items-center gap-1 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("atlas.addRelationship", "Beziehung")}</span>
          </button>
        )}
        {activeTab === "timeline" && (
          <button
            type="button"
            onClick={onAddEvent}
            className="px-2.5 py-1 rounded-md bg-amber-500 text-neutral-950 font-semibold text-xs hover:bg-amber-400 transition flex items-center gap-1 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("atlas.addEvent", "Ereignis")}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label={t("common.refresh", "Aktualisieren")}
          className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-amber-500" : ""}`} />
        </button>
      </div>
    </div>
  );
};
