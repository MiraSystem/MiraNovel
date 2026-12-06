import React, { useMemo, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, Project } from "../types/project";
import { CodexEntry } from "../types/codex";
import { projectApi } from "../api/projectApi";
import {
  getNodeSectionType,
  isNodeInTrash,
  isChapterNode,
} from "../utils/binderOperations";
import {
  BookOpen,
  FileText,
  Folder,
  Users,
  Flame,
  Clock,
  TrendingUp,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Building2,
  Scroll,
  Sword,
  PenTool,
  Layers,
} from "lucide-react";
import { ViewLayoutContainer } from "./ui/ViewLayoutContainer";
import { computeForecast, WritingForecast } from "../utils/writingForecast";

interface DashboardViewProps {
  project: Project | null;
  nodes: BinderNode[];
  codexEntries: CodexEntry[];
  totalWordCount: number;
  projectPath?: string | null;
  onSelectNode: (nodeId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  project,
  nodes,
  codexEntries,
  totalWordCount,
  projectPath,
  onSelectNode,
}) => {
  const { t } = useTranslation();
  const [realTodayWords, setRealTodayWords] = useState<number>(0);
  const [historyStreak, setHistoryStreak] = useState<number>(0);

  // Echte Schreibstatistiken aus dem History-Tracker laden
  useEffect(() => {
    if (!projectPath) return;
    let isMounted = true;

    projectApi
      .getHistorySummary(projectPath)
      .then((summary) => {
        if (isMounted && summary) {
          setRealTodayWords(summary.todayWords || 0);
          setHistoryStreak(summary.currentStreakDays || 0);
        }
      })
      .catch((err) => {
        console.warn("Konnte Schreibstatistik nicht laden:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [projectPath]);

  // Echte Manuskript-Kapitel und Szenen anhand der Binder-Struktur (ohne Papierkorb)
  const chapters = useMemo(() => {
    return nodes.filter(
      (n) => n.type === "folder" && isChapterNode(nodes, n) && !isNodeInTrash(nodes, n)
    );
  }, [nodes]);

  const scenes = useMemo(() => {
    return nodes.filter(
      (n) => n.type === "text" && getNodeSectionType(nodes, n) === "manuscript" && !isNodeInTrash(nodes, n)
    );
  }, [nodes]);

  const compileScenesCount = useMemo(() => {
    return scenes.filter((s) => s.includeInCompile).length;
  }, [scenes]);

  // Story Bible / Atlas Entitäten
  const characters = useMemo(
    () => codexEntries.filter((c) => c.category === "character"),
    [codexEntries]
  );

  const locations = useMemo(
    () => codexEntries.filter((c) => c.category === "location"),
    [codexEntries]
  );

  const factions = useMemo(
    () => codexEntries.filter((c) => c.category === "faction"),
    [codexEntries]
  );

  const loreEntries = useMemo(
    () => codexEntries.filter((c) => c.category === "lore"),
    [codexEntries]
  );

  const itemEntries = useMemo(
    () => codexEntries.filter((c) => c.category === "item"),
    [codexEntries]
  );

  // Ziele & Fortschrittsberechnungen
  const writingGoal = project?.settings?.writingGoal;
  const targetWords = writingGoal?.targetWords || (project?.settings as any)?.targetWords || 50000;
  const projectProgress = Math.min(100, Math.round((totalWordCount / targetWords) * 100));
  const dailyTarget = writingGoal?.dailyTarget || (project?.settings as any)?.dailyTarget || 1500;
  const todayWords = realTodayWords;
  const dailyProgress = Math.min(100, Math.round((todayWords / dailyTarget) * 100));

  // Schreibprognose
  const forecast: WritingForecast = useMemo(() => {
    const remaining = Math.max(0, targetWords - totalWordCount);
    const avg = realTodayWords > 0 ? realTodayWords : 500;
    return computeForecast({
      remainingWords: remaining,
      averageWordsPerDay: avg,
      deadline: writingGoal?.deadline,
    });
  }, [targetWords, totalWordCount, realTodayWords, writingGoal?.deadline]);

  // Buch- & Lesestatistiken
  const estimatedNormpages = Math.max(1, Math.round(totalWordCount / 250));
  const estimatedBookpages = Math.max(1, Math.round(totalWordCount / 300));
  const estimatedReadingTimeMinutes = Math.max(1, Math.round(totalWordCount / 200));

  // Szenen-Status Aufschlüsselung
  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    scenes.forEach((s) => {
      const key = s.statusId || "none";
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [scenes]);

  const recentScenes = useMemo(() => scenes.slice(0, 5), [scenes]);

  // Hauptfiguren (Protagonist, Antagonist, Mentor etc.)
  const keyCharacters = useMemo(() => {
    const roleWeight: Record<string, number> = {
      protagonist: 1,
      antagonist: 2,
      mentor: 3,
      supporting: 4,
    };
    return [...characters]
      .sort((a, b) => {
        const wA = roleWeight[a.fields?.role || ""] || 99;
        const wB = roleWeight[b.fields?.role || ""] || 99;
        return wA - wB;
      })
      .slice(0, 6);
  }, [characters]);

  // Zentrale Schauplätze
  const keyLocations = useMemo(() => {
    return locations.slice(0, 4);
  }, [locations]);

  const isBackupActive = Boolean(project?.settings?.backup?.enabled);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "-";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return "-";
      return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "-";
    }
  };

  const roleBadgeColors: Record<string, string> = {
    protagonist: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    antagonist: "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    mentor: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    supporting: "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  };

  return (
    <ViewLayoutContainer
      className="bg-slate-50 dark:bg-slate-950"
      contentClassName="space-y-6"
    >
      <div className="w-full space-y-6">
        {/* Header mit Titel & Weiterschreiben-Aktion */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                {t("binder.manuscript", "Manuskript")}
              </span>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>{project?.title || t("app.title", "Mein Roman")}</span>
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {project?.subtitle || t("dashboard.subtitle", "Zentraler Überblick über Manuskript, Schreibfortschritt und Story Bible")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Weiterschreiben Button */}
            {(recentScenes[0] || scenes[0]) && (
              <button
                type="button"
                onClick={() => onSelectNode(recentScenes[0]?.id || scenes[0]?.id)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>{t("dashboard.continueWriting", "Weiterschreiben")}</span>
              </button>
            )}

            {/* Backup-Status */}
            {isBackupActive ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>{t("dashboard.backupActive", "Datensicherung aktiv")}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 text-xs font-medium">
                <ShieldAlert className="w-4 h-4 text-slate-400" />
                <span>{t("dashboard.backupInactive", "Keine automatische Sicherung")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Projekt-Stammdaten & Kennzahlen */}
        <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>{t("dashboard.projectMetadata", "Projekt-Stammdaten & Kennzahlen")}</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.author", "Autor")}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                {project?.author || t("dashboard.authorNotSet", "Autor nicht festgelegt")}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.language", "Manuskriptsprache")}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mt-0.5">
                {project?.settings?.defaultLanguage || "de-DE"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.updatedAt", "Zuletzt geändert")}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mt-0.5">
                {formatDate(project?.updatedAt)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.estimatedNormpages", "Normseiten")}</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono block mt-0.5">
                ~{estimatedNormpages} <span className="text-[10px] font-normal text-slate-400">à 250 W</span>
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.estimatedBookpages", "Buchseiten")}</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono block mt-0.5">
                ~{estimatedBookpages} <span className="text-[10px] font-normal text-slate-400">à 300 W</span>
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">{t("dashboard.estimatedReadingTime", "Lesezeit")}</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono block mt-0.5">
                ~{estimatedReadingTimeMinutes} {t("dashboard.minutes", "Minuten")}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Haupt-Kennzahlen */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Gesamt-Wortzahl */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>{t("dashboard.totalWords", "Manuskript gesamt")}</span>
              <FileText className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {totalWordCount.toLocaleString()}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${projectProgress}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400">{projectProgress}%</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
              <span>
                {t("dashboard.targetGoal", "Ziel: {{target}} Wörter", {
                  target: targetWords.toLocaleString(),
                })}
              </span>
              {forecast.etaDate && (
                <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                  ETA: {forecast.etaDate}
                </span>
              )}
            </div>
          </div>

          {/* Tagesziel & Streak */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>{t("dashboard.dailyTarget", "Heute geschrieben")}</span>
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {todayWords.toLocaleString()}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${dailyProgress}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400">{dailyProgress}%</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
              <span>
                {t("dashboard.targetGoal", "Ziel: {{target}} Wörter", {
                  target: dailyTarget.toLocaleString(),
                })}
              </span>
              {historyStreak > 0 && (
                <span className="font-semibold text-amber-500">
                  {historyStreak}d Streak 🔥
                </span>
              )}
            </div>
          </div>

          {/* Manuskript-Umfang */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>{t("dashboard.manuscriptScope", "Manuskript-Umfang")}</span>
              <Folder className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {chapters.length}{" "}
              <span className="text-sm font-normal text-slate-400">
                {t("dashboard.chaptersCount", "Kapitel")}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-3 font-mono flex items-center justify-between">
              <span>{scenes.length} {t("dashboard.scenesInManuscript", "Szenen")}</span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                {compileScenesCount} {t("dashboard.scenesInCompile", "im Druck")}
              </span>
            </div>
          </div>

          {/* Story Bible / Atlas */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>{t("dashboard.storyBible", "Story Bible")}</span>
              <Users className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {codexEntries.length}{" "}
              <span className="text-sm font-normal text-slate-400">
                {t("dashboard.codexTotal", "Einträge")}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-3 font-mono">
              {characters.length} {t("binder.charactersCount", "Figuren")} • {locations.length} {t("codex.category.location", "Orte")}
            </div>
          </div>
        </div>

        {/* Atlas- & Story Bible Zusammenfassung */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Globe className="w-4 h-4 text-purple-500" />
              <span>{t("dashboard.atlasSummary", "Atlas & Story Bible Zusammenfassung")}</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              {t("dashboard.storyBibleDesc", "Verknüpfte Entitäten aus Figuren, Schauplätzen und Lore")}
            </span>
          </div>

          {/* Kategorie-Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-purple-500" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">{t("codex.category.character", "Figuren")}</span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono">{characters.length}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-emerald-500" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">{t("codex.category.location", "Orte")}</span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono">{locations.length}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-indigo-500" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">{t("codex.category.faction", "Fraktionen")}</span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono">{factions.length}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2">
              <Scroll className="w-3.5 h-3.5 text-amber-500" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">{t("codex.category.lore", "Wissen & Lore")}</span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono">{loreEntries.length}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2">
              <Sword className="w-3.5 h-3.5 text-rose-500" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block">{t("codex.category.item", "Gegenstände")}</span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono">{itemEntries.length}</span>
              </div>
            </div>
          </div>

          {/* Figuren & Schauplätze Detailspalten */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Wichtigste Figuren */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                {t("dashboard.keyCharacters", "Wichtigste Figuren")}
              </span>
              {keyCharacters.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {keyCharacters.map((c) => {
                    const role = c.fields?.role || "other";
                    const badgeClass = roleBadgeColors[role] || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
                    return (
                      <div
                        key={c.id}
                        onClick={() => onSelectNode(c.id)}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 bg-white dark:bg-slate-900 transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-medium text-xs text-slate-800 dark:text-slate-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 truncate block">
                            {c.name}
                          </span>
                          {c.fields?.occupation && (
                            <span className="text-[10px] text-slate-400 truncate block">
                              {c.fields.occupation}
                            </span>
                          )}
                        </div>
                        {c.fields?.role && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-md border shrink-0 font-medium ${badgeClass}`}>
                            {t(`entities.roles.${role}`, role)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  {t("dashboard.noCharactersYet", "Noch keine Figuren im Codex hinterlegt.")}
                </p>
              )}
            </div>

            {/* Zentrale Schauplätze */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                {t("dashboard.keyLocations", "Zentrale Schauplätze")}
              </span>
              {keyLocations.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {keyLocations.map((loc) => (
                    <div
                      key={loc.id}
                      onClick={() => onSelectNode(loc.id)}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 bg-white dark:bg-slate-900 transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-medium text-xs text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate block">
                          {loc.name}
                        </span>
                        {loc.fields?.locationType && (
                          <span className="text-[10px] text-slate-400 truncate block">
                            {t(`entities.locationTypes.${loc.fields.locationType}`, loc.fields.locationType)}
                          </span>
                        )}
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  {t("dashboard.noLocationsYet", "Noch keine Schauplätze im Weltenbau hinterlegt.")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Status-Verteilung & Zuletzt bearbeitete Szenen */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Status-Verteilung */}
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              <span>{t("dashboard.scenesByStatus", "Szenen nach Status")}</span>
            </h2>
            <div className="space-y-3">
              {project?.statuses.map((status) => {
                const count = statusBreakdown[status.id] || 0;
                const pct = scenes.length > 0 ? Math.round((count / scenes.length) * 100) : 0;
                return (
                  <div key={status.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {status.name}
                      </span>
                      <span className="font-mono text-slate-400">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: status.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Zuletzt bearbeitete Szenen */}
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>{t("dashboard.recentScenes", "Zuletzt bearbeitete Szenen")}</span>
            </h2>
            {recentScenes.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentScenes.map((scene) => (
                  <div
                    key={scene.id}
                    onClick={() => onSelectNode(scene.id)}
                    className="py-2.5 flex items-center justify-between group cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                        {scene.title}
                      </span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                {t("dashboard.noScenesYet", "Noch keine Szenen im Manuskript angelegt.")}
              </p>
            )}
          </div>
        </div>
      </div>
    </ViewLayoutContainer>
  );
};
