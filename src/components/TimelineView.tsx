import React, { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, DocumentMeta, Project } from "../types/project";
import { CodexEntry } from "../types/codex";
import { projectApi } from "../api/projectApi";
import { getNodeSectionType } from "../utils/binderOperations";
import {
  Calendar,
  Filter,
  ArrowUpDown,
  ChevronRight,
  Zap,
  Target,
  AlertTriangle,
  Clock,
  User,
  MapPin,
} from "lucide-react";
import { ViewLayoutContainer } from "./ui/ViewLayoutContainer";

interface TimelineViewProps {
  nodes: BinderNode[];
  onSelectNode: (nodeId: string) => void;
  project: Project | null;
  projectPath?: string | null;
  codexEntries?: CodexEntry[];
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  nodes,
  onSelectNode,
  project,
  projectPath,
  codexEntries = [],
}) => {
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState<"binder" | "date">("binder");
  const [filterChapter, setFilterChapter] = useState<string>("all");
  const [metas, setMetas] = useState<Record<string, DocumentMeta>>({});

  // Nur Manuskript-Kapitel und Szenen einbeziehen (kein Papierkorb, keine System-Root-Knoten)
  const chapters = useMemo(
    () =>
      nodes.filter(
        (n) =>
          n.type === "folder" &&
          n.id !== "n_manuscript" &&
          n.id !== "n_chars" &&
          n.id !== "n_world" &&
          n.id !== "n_research" &&
          n.id !== "n_trash" &&
          getNodeSectionType(nodes, n) === "manuscript"
      ),
    [nodes]
  );

  const textNodes = useMemo(
    () =>
      nodes.filter(
        (n) => n.type === "text" && getNodeSectionType(nodes, n) === "manuscript"
      ),
    [nodes]
  );

  // Echte Metadaten für Szenen asynchron laden
  useEffect(() => {
    if (!projectPath || textNodes.length === 0) return;
    let isMounted = true;

    const loadMetas = async () => {
      const results: Record<string, DocumentMeta> = {};
      for (const node of textNodes.slice(0, 30)) {
        try {
          const [, meta] = await projectApi.loadDocument(projectPath, node.id);
          if (meta) {
            results[node.id] = meta;
          }
        } catch {
          // ignore individual load errors
        }
      }
      if (isMounted) {
        setMetas((prev) => ({ ...prev, ...results }));
      }
    };

    loadMetas();

    return () => {
      isMounted = false;
    };
  }, [projectPath, textNodes]);

  const filteredNodes = useMemo(() => {
    return textNodes.filter((n) => {
      if (filterChapter === "all") return true;
      return n.parentId === filterChapter;
    });
  }, [textNodes, filterChapter]);

  // Echte chronologische Sortierung: sortiert nach storyDate / storyTime, sonst nach Manuskript-Reihenfolge
  const sortedNodes = useMemo(() => {
    const list = [...filteredNodes];
    if (sortBy === "date") {
      list.sort((a, b) => {
        const metaA = metas[a.id];
        const metaB = metas[b.id];
        const dateA = metaA?.storyDate || "";
        const dateB = metaB?.storyDate || "";

        if (dateA && dateB) {
          const cmp = dateA.localeCompare(dateB);
          if (cmp !== 0) return cmp;
          return (metaA?.storyTime || "").localeCompare(metaB?.storyTime || "");
        }
        if (dateA && !dateB) return -1;
        if (!dateA && dateB) return 1;

        // Fallback: Manuskript-Reihenfolge
        return a.order - b.order;
      });
    } else {
      list.sort((a, b) => a.order - b.order);
    }
    return list;
  }, [filteredNodes, sortBy, metas]);

  const getChapterTitle = (parentId: string | null) => {
    if (!parentId) return null;
    return chapters.find((c) => c.id === parentId)?.title || null;
  };

  const getPovName = (meta?: DocumentMeta) => {
    if (!meta) return null;
    if (meta.povCharacterId && codexEntries.length > 0) {
      const match = codexEntries.find((c) => c.id === meta.povCharacterId);
      if (match) return match.name;
    }
    return meta.pov || null;
  };

  const getSettingName = (meta?: DocumentMeta) => {
    if (!meta) return null;
    if (meta.settingLocationId && codexEntries.length > 0) {
      const match = codexEntries.find((l) => l.id === meta.settingLocationId);
      if (match) return match.name;
    }
    return meta.setting || null;
  };

  const timelineHeader = (
    <>
      <div className="flex items-center gap-3">
        <Calendar className="w-4 h-4 text-amber-500" />
        <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
          {t("timeline.title", "Story-Zeitstrahl (Chronologische Timeline)")}
        </h2>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
          {sortedNodes.length} {t("binder.scenesInBinder", "Szenen")}
        </span>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterChapter}
            onChange={(e) => setFilterChapter(e.target.value)}
            className="bg-transparent text-slate-700 dark:text-slate-300 outline-none text-xs cursor-pointer"
          >
            <option value="all">{t("timeline.allChapters", "Alle Kapitel")}</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setSortBy((p) => (p === "binder" ? "date" : "binder"))}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>
            {sortBy === "binder"
              ? t("timeline.sortBinder", "Reihenfolge: Manuskript")
              : t("timeline.sortDate", "Reihenfolge: Chronologisch")}
          </span>
        </button>
      </div>
    </>
  );

  return (
    <ViewLayoutContainer
      header={timelineHeader}
      className="bg-slate-50 dark:bg-slate-950"
    >
      <div className="w-full relative">
        <div className="absolute left-6 top-3 bottom-3 w-0.5 bg-indigo-200 dark:bg-indigo-950 -z-0" />

        <div className="space-y-6 relative z-10">
            {sortedNodes.length === 0 ? (
              <div className="text-center py-20 text-slate-400 text-xs">
                {t("timeline.noScenesFound", "Keine Szenen für diese Auswahl gefunden.")}
              </div>
            ) : (
              sortedNodes.map((node, index) => {
                const chapterTitle = getChapterTitle(node.parentId);
                const status = project?.statuses.find((s) => s.id === node.statusId);
                const label = project?.labels.find((l) => l.id === node.labelId);
                const nodeMeta = metas[node.id];

                return (
                  <div
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className="flex items-start gap-5 group cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border-2 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      #{index + 1}
                    </div>

                    <div className="flex-1 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs group-hover:border-indigo-400 group-hover:shadow-md transition-all">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                            {node.title}
                          </h3>
                          {chapterTitle && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                              {chapterTitle}
                            </span>
                          )}
                          {nodeMeta?.storyDate && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{nodeMeta.storyDate}</span>
                              {nodeMeta.storyTime && <span>({nodeMeta.storyTime})</span>}
                            </span>
                          )}
                          {getPovName(nodeMeta) && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1">
                              <User className="w-3 h-3" />
                              <span>{getPovName(nodeMeta)}</span>
                            </span>
                          )}
                          {getSettingName(nodeMeta) && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span>{getSettingName(nodeMeta)}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {label && (
                            <span
                              className="text-[10px] px-2 py-0.5 rounded font-medium"
                              style={{ backgroundColor: `${label.color}20`, color: label.color }}
                            >
                              {label.name}
                            </span>
                          )}
                          {status && (
                            <span
                              className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                              style={{ backgroundColor: `${status.color}20`, color: status.color }}
                            >
                              {status.name}
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>

                      {/* Echte Szenendaten: Ziel, Konflikt, Wendepunkt (nur falls vorhanden) */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Target className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">
                            {nodeMeta?.goal ? (
                              <strong className="text-slate-700 dark:text-slate-300">
                                {nodeMeta.goal}
                              </strong>
                            ) : (
                              <span className="text-slate-400 italic">
                                {t("timeline.noGoal", "Kein Ziel hinterlegt")}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">
                            {nodeMeta?.conflict ? (
                              <strong className="text-slate-700 dark:text-slate-300">
                                {nodeMeta.conflict}
                              </strong>
                            ) : (
                              <span className="text-slate-400 italic">
                                {t("timeline.noConflict", "Kein Konflikt hinterlegt")}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Zap className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span className="truncate">
                            {nodeMeta?.turningPoint ? (
                              <strong className="text-slate-700 dark:text-slate-300">
                                {nodeMeta.turningPoint}
                              </strong>
                            ) : (
                              <span className="text-slate-400 italic">
                                {t("timeline.noTurningPoint", "Kein Wendepunkt hinterlegt")}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
    </ViewLayoutContainer>
  );
};
