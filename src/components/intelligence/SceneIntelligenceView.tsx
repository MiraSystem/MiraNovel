import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  BrainCircuit,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Compass,
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  Users,
  MapPin,
  User,
  Plus,
  X,
  Calendar,
  ExternalLink,
  Lightbulb,
  Check,
} from "lucide-react";
import { Binder, BinderNode, DocumentMeta, Project } from "../../types/project";
import { CodexEntry } from "../../types/codex";
import { ViewMode } from "../../types/viewMode";
import { resolveSceneEntities } from "./entityResolver";
import { getAdjacentScenes, getOrderedManuscriptScenes } from "./sceneNavigation";
import { runContinuityEngine, ContinuityIssue } from "./continuityEngine";
import { migrateDocumentMeta } from "./metaMigration";
import { projectApi } from "../../api/projectApi";
import { ViewLayoutContainer } from "../ui/ViewLayoutContainer";

interface SceneIntelligenceViewProps {
  project: Project | null;
  binder?: Binder | null;
  activeNode: BinderNode | null;
  docBody: string;
  docMeta: DocumentMeta | null;
  codexEntries: CodexEntry[];
  words: number;
  chars: number;
  onSelectNode: (nodeId: string) => void;
  setViewMode: (mode: ViewMode) => void;
  onChangeMeta?: (meta: DocumentMeta) => void;
  onUpdateNode?: (nodePatch: Partial<BinderNode>) => void;
  projectPath?: string | null;
}

export const SceneIntelligenceView: React.FC<SceneIntelligenceViewProps> = ({
  project,
  binder,
  activeNode,
  docBody,
  docMeta,
  codexEntries,
  words,
  chars,
  onSelectNode,
  setViewMode,
  onChangeMeta,
  onUpdateNode: _onUpdateNode,
  projectPath,
}) => {
  const { t } = useTranslation();

  // 1. Debounced Body für flüssige Performance bei großen Texten
  const [debouncedBody, setDebouncedBody] = useState(docBody);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedBody(docBody);
    }, 200);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [docBody]);

  // 2. Migrationssicheres DocumentMeta-Objekt für den aktiven Knoten
  const effectiveMeta = useMemo(() => {
    return migrateDocumentMeta(docMeta, activeNode?.id || "", codexEntries);
  }, [docMeta, activeNode?.id, codexEntries]);

  // 3. Echte Metadaten anderer Szenen für szenenübergreifende Kontinuitätsprüfungen laden
  const [crossSceneMetas, setCrossSceneMetas] = useState<Record<string, DocumentMeta>>({});
  const nodes = useMemo(() => binder?.nodes || [], [binder?.nodes]);
  const orderedManuscriptScenes = useMemo(
    () => getOrderedManuscriptScenes(nodes),
    [nodes]
  );

  useEffect(() => {
    if (!projectPath || orderedManuscriptScenes.length === 0) return;
    let isMounted = true;

    const loadMetas = async () => {
      const results: Record<string, DocumentMeta> = {};
      // Lade Metadaten für Szenen (bis zu 40 Szenen für rasche Initialisierung)
      for (const node of orderedManuscriptScenes.slice(0, 40)) {
        if (node.id === activeNode?.id) continue;
        try {
          const [, loaded] = await projectApi.loadDocument(projectPath, node.id);
          if (loaded) {
            results[node.id] = loaded;
          }
        } catch {
          // Ignoriere Einzelladefehler
        }
      }
      if (isMounted) {
        setCrossSceneMetas((prev) => ({ ...prev, ...results }));
      }
    };

    loadMetas();

    return () => {
      isMounted = false;
    };
  }, [projectPath, orderedManuscriptScenes, activeNode?.id]);

  // Zusammengeführte Metadaten (aktuelle Szene immer mit effectiveMeta)
  const allMetas = useMemo(() => {
    const map = { ...crossSceneMetas };
    if (activeNode) {
      map[activeNode.id] = effectiveMeta;
    }
    return map;
  }, [crossSceneMetas, activeNode, effectiveMeta]);

  // 4. Entitätserkennung & -auflösung (mit Unicode, Aliases & Überlappungsschutz)
  const {
    assignedCharacters,
    detectedCharacters,
    assignedLocations: _assignedLocations,
    detectedLocations,
  } = useMemo(() => {
    return resolveSceneEntities(
      debouncedBody,
      codexEntries,
      effectiveMeta.characterIds,
      effectiveMeta.locationIds
    );
  }, [debouncedBody, codexEntries, effectiveMeta.characterIds, effectiveMeta.locationIds]);

  // 5. Szenennavigation (vorherige & nächste Szene)
  const { prevScene, nextScene, currentIndex, totalScenes } = useMemo(() => {
    return getAdjacentScenes(
      nodes,
      activeNode?.id,
      allMetas,
      codexEntries,
      project
    );
  }, [nodes, activeNode?.id, allMetas, codexEntries, project]);

  // 6. Kontinuitäts-Engine Version 2
  const continuityIssues: ContinuityIssue[] = useMemo(() => {
    if (!activeNode) return [];
    return runContinuityEngine({
      currentNode: activeNode,
      currentMeta: effectiveMeta,
      words,
      chars,
      body: debouncedBody,
      allManuscriptNodes: orderedManuscriptScenes,
      allMetas,
      codexEntries,
      detectedCharacters,
      detectedLocations,
    });
  }, [
    activeNode,
    effectiveMeta,
    words,
    chars,
    debouncedBody,
    orderedManuscriptScenes,
    allMetas,
    codexEntries,
    detectedCharacters,
    detectedLocations,
  ]);

  // Aktionen für Figuren & Metadaten
  const characterEntries = useMemo(
    () => codexEntries.filter((c) => c.category === "character"),
    [codexEntries]
  );
  const locationEntries = useMemo(
    () => codexEntries.filter((c) => c.category === "location"),
    [codexEntries]
  );

  const handleConfirmCharacter = (charId: string) => {
    if (!onChangeMeta) return;
    const existing = effectiveMeta.characterIds || [];
    if (existing.includes(charId)) return;
    const updated = [...existing, charId];
    onChangeMeta({
      ...effectiveMeta,
      characterIds: updated,
      custom: {
        ...(effectiveMeta.custom || {}),
        characterIds: JSON.stringify(updated),
      },
    });
  };

  const handleRemoveCharacter = (charId: string) => {
    if (!onChangeMeta) return;
    const updated = (effectiveMeta.characterIds || []).filter((id) => id !== charId);
    onChangeMeta({
      ...effectiveMeta,
      characterIds: updated,
      custom: {
        ...(effectiveMeta.custom || {}),
        characterIds: JSON.stringify(updated),
      },
    });
  };

  const handleSelectPov = (charId: string) => {
    if (!onChangeMeta) return;
    const char = characterEntries.find((c) => c.id === charId);
    onChangeMeta({
      ...effectiveMeta,
      povCharacterId: char?.id || undefined,
      pov: char?.name || undefined,
      custom: {
        ...(effectiveMeta.custom || {}),
        pov: char?.name || "",
        povCharacterId: char?.id || "",
      },
    });
  };

  const handleSelectSetting = (locId: string) => {
    if (!onChangeMeta) return;
    const loc = locationEntries.find((l) => l.id === locId);
    onChangeMeta({
      ...effectiveMeta,
      settingLocationId: loc?.id || undefined,
      setting: loc?.name || undefined,
      custom: {
        ...(effectiveMeta.custom || {}),
        setting: loc?.name || "",
        settingLocationId: loc?.id || "",
      },
    });
  };

  // Ermittle Kapitelname
  const chapterTitle = useMemo(() => {
    if (!activeNode?.parentId) return null;
    return nodes.find((n) => n.id === activeNode.parentId)?.title || null;
  }, [nodes, activeNode?.parentId]);

  // Aktiver Status
  const activeStatus = project?.statuses.find((s) => s.id === activeNode?.statusId);

  // Zähle Issues nach Schweregrad
  const errors = continuityIssues.filter((i) => i.severity === "error");
  const warnings = continuityIssues.filter((i) => i.severity === "warning");
  const notes = continuityIssues.filter((i) => i.severity === "info" || i.severity === "ok");

  return (
    <ViewLayoutContainer
      className="bg-slate-50 dark:bg-slate-950"
      contentClassName="space-y-6"
    >
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  {t("views.sceneIntelligence", "Szenen-Intelligenz")}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                  v2
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {project?.title || t("app.title", "MiraNovel")} &bull;{" "}
                {activeNode?.title || t("editor.noActiveDocument", "Kein Dokument geöffnet")}
                {currentIndex >= 0 && (
                  <span className="ml-1.5 text-indigo-600 dark:text-indigo-400 font-medium">
                    &bull; {t("intelligence.scenePosition", { current: currentIndex + 1, total: totalScenes })}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setViewMode("editor")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t("views.editor", "Editor")}</span>
          </button>
        </div>

        {/* Szenenkontext-Karte */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" />
                <span>{activeNode?.title || t("editor.noActiveDocument", "Kein Dokument")}</span>
              </h2>
              {chapterTitle && (
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <span>{t("intelligence.chapter", "Kapitel")}:</span>
                  <span className="font-medium text-slate-600 dark:text-slate-300">{chapterTitle}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1 font-mono">
                <Clock className="w-3.5 h-3.5" />
                {words} {t("editor.words", "Wörter")}
              </span>
              <span>&bull;</span>
              <span>{chars} {t("editor.chars", "Zeichen")}</span>
              {activeStatus ? (
                <>
                  <span>&bull;</span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white shadow-xs"
                    style={{ backgroundColor: activeStatus.color }}
                  >
                    {activeStatus.name}
                  </span>
                </>
              ) : effectiveMeta.status ? (
                <>
                  <span>&bull;</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                    {effectiveMeta.status}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {/* Timeline & Story-Zeitangabe */}
          <div className="flex flex-wrap items-center gap-4 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-slate-400">{t("intelligence.storyTimeContext", "Story-Zeit")}:</span>
              {effectiveMeta.storyDate ? (
                <span className="font-medium font-mono">
                  {effectiveMeta.storyDate}
                  {effectiveMeta.storyTime ? ` ${effectiveMeta.storyTime}` : ""}
                </span>
              ) : (
                <span className="italic text-slate-400">{t("intelligence.noStoryTime", "Keine Datumsangabe")}</span>
              )}
            </div>
          </div>

          {effectiveMeta.synopsis && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-indigo-500">
              „{effectiveMeta.synopsis}“
            </div>
          )}
        </div>

        {/* Phase 4: Szenen-Navigation (Vorherige / Nächste Szene) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-indigo-500" />
              <span>{t("intelligence.sceneNavigation", "Szenen-Navigation")}</span>
            </span>
            {currentIndex >= 0 && (
              <span className="text-[10px] font-normal text-slate-400">
                {t("intelligence.scenePosition", { current: currentIndex + 1, total: totalScenes })}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Vorherige Szene */}
            {prevScene ? (
              <button
                type="button"
                onClick={() => onSelectNode(prevScene.id)}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50/60 dark:bg-slate-800/30 text-left transition-all group cursor-pointer flex items-start gap-2.5"
              >
                <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 group-hover:-translate-x-0.5 transition-all shrink-0 mt-0.5" />
                <div className="space-y-1 overflow-hidden flex-1">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {t("intelligence.previousScene", "Vorherige Szene")}
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {prevScene.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                    {prevScene.pov && (
                      <span className="inline-flex items-center gap-1">
                        <User className="w-2.5 h-2.5 text-purple-400" />
                        <span>{prevScene.pov}</span>
                      </span>
                    )}
                    {prevScene.setting && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5 text-emerald-400" />
                        <span>{prevScene.setting}</span>
                      </span>
                    )}
                    {prevScene.wordCount !== undefined && (
                      <span className="font-mono">{prevScene.wordCount} W.</span>
                    )}
                  </div>
                </div>
              </button>
            ) : (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 italic flex items-center justify-center">
                {t("intelligence.noPreviousScene", "Erste Szene im Manuskript")}
              </div>
            )}

            {/* Nächste Szene */}
            {nextScene ? (
              <button
                type="button"
                onClick={() => onSelectNode(nextScene.id)}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50/60 dark:bg-slate-800/30 text-left transition-all group cursor-pointer flex items-start justify-between gap-2.5"
              >
                <div className="space-y-1 overflow-hidden flex-1">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {t("intelligence.nextScene", "Nächste Szene")}
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {nextScene.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                    {nextScene.pov && (
                      <span className="inline-flex items-center gap-1">
                        <User className="w-2.5 h-2.5 text-purple-400" />
                        <span>{nextScene.pov}</span>
                      </span>
                    )}
                    {nextScene.setting && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5 text-emerald-400" />
                        <span>{nextScene.setting}</span>
                      </span>
                    )}
                    {nextScene.wordCount !== undefined && (
                      <span className="font-mono">{nextScene.wordCount} W.</span>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
              </button>
            ) : (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 italic flex items-center justify-center">
                {t("intelligence.noNextScene", "Letzte Szene im Manuskript")}
              </div>
            )}
          </div>
        </div>

        {/* POV & Schauplatz Selektion & Codex-Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* POV-Karte */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                <User className="w-4 h-4" />
                <span>POV (Perspektivfigur)</span>
              </div>
              {effectiveMeta.povCharacterId && (
                <button
                  type="button"
                  onClick={() => setViewMode("codex")}
                  className="text-[11px] text-purple-600 hover:text-purple-700 dark:text-purple-400 flex items-center gap-1 cursor-pointer"
                  title={t("intelligence.viewInCodex", "Im Codex öffnen")}
                >
                  <span>{t("intelligence.viewInCodex", "Im Codex öffnen")}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="space-y-2">
              <select
                value={effectiveMeta.povCharacterId || ""}
                onChange={(e) => handleSelectPov(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="">{t("inspector.noPov", "– Keine POV festgelegt –")}</option>
                {characterEntries.map((char) => (
                  <option key={char.id} value={char.id}>
                    {char.name}
                  </option>
                ))}
              </select>

              {effectiveMeta.pov ? (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 text-xs text-purple-900 dark:text-purple-200">
                  <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span className="font-semibold">{effectiveMeta.pov}</span>
                  <span className="text-[11px] text-purple-600/80 dark:text-purple-400/80 ml-auto font-mono">
                    ID: {effectiveMeta.povCharacterId?.slice(0, 8) || "Name-Fallback"}
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">
                  {t("intelligence.missingPovDesc", "Für diese Szene ist noch keine Perspektivfigur ausgewählt.")}
                </p>
              )}
            </div>
          </div>

          {/* Schauplatz-Karte */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <MapPin className="w-4 h-4" />
                <span>{t("inspector.location", "Schauplatz")}</span>
              </div>
              {effectiveMeta.settingLocationId && (
                <button
                  type="button"
                  onClick={() => setViewMode("codex")}
                  className="text-[11px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1 cursor-pointer"
                  title={t("intelligence.viewInCodex", "Im Codex öffnen")}
                >
                  <span>{t("intelligence.viewInCodex", "Im Codex öffnen")}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="space-y-2">
              <select
                value={effectiveMeta.settingLocationId || ""}
                onChange={(e) => handleSelectSetting(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">{t("inspector.noLocation", "– Kein Schauplatz festgelegt –")}</option>
                {locationEntries.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>

              {effectiveMeta.setting ? (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-200">
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="font-semibold">{effectiveMeta.setting}</span>
                  <span className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 ml-auto font-mono">
                    ID: {effectiveMeta.settingLocationId?.slice(0, 8) || "Name-Fallback"}
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">
                  {t("intelligence.missingSettingDesc", "Der Szene wurde noch kein konkreter Handlungsort zugeordnet.")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Phase 2 & 3: Figurenverwaltung (Zugeordnete vs. Erkannte Figuren) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" />
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {t("intelligence.assignedCharacters", "Zugeordnete & Erkannte Figuren")}
              </h2>
            </div>
            <div className="text-xs text-slate-400">
              {assignedCharacters.length} {t("intelligence.confirmAndAssign", "bestätigt")} &bull;{" "}
              {detectedCharacters.length} {t("intelligence.detectedCharacters", "erkannt")}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Manuell bestätigte Figuren */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-500" />
                  <span>{t("intelligence.assignedCharacters", "Zugeordnete Figuren")} ({assignedCharacters.length})</span>
                </span>
              </div>

              {assignedCharacters.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  {t("intelligence.noAssignedCharacters", "Noch keine Figuren dieser Szene manuell zugeordnet.")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {assignedCharacters.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-800 font-medium shadow-2xs"
                    >
                      <span>{c.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCharacter(c.id)}
                        className="text-purple-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title={t("common.remove", "Entfernen")}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Dropdown zum manuellen Zuordnen unzugeordneter Codex-Figuren */}
              {characterEntries.some((c) => !(effectiveMeta.characterIds || []).includes(c.id)) && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                  <select
                    value=""
                    onChange={(e) => handleConfirmCharacter(e.target.value)}
                    className="w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <option value="">+ {t("intelligence.assignCharacter", "Figur zuordnen...")}</option>
                    {characterEntries
                      .filter((c) => !(effectiveMeta.characterIds || []).includes(c.id))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Im Text erkannte Figuren */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <BrainCircuit className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{t("intelligence.detectedCharacters", "Erkannte Figuren im Text")} ({detectedCharacters.length})</span>
                </span>
              </div>

              {detectedCharacters.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  {t("intelligence.noDetectedCharacters", "Keine weiteren bekannten Figuren im Szenentext erkannt.")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {detectedCharacters.map((d) => {
                    const isAlreadyAssigned = (effectiveMeta.characterIds || []).includes(d.id);
                    return (
                      <span
                        key={d.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                          isAlreadyAssigned
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                            : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800 border-dashed"
                        }`}
                      >
                        <span>{d.name}</span>
                        <span className="px-1 py-0.2 bg-indigo-200/60 dark:bg-indigo-900 text-[10px] rounded-full font-mono">
                          {d.count}×
                        </span>
                        {!isAlreadyAssigned && (
                          <button
                            type="button"
                            onClick={() => handleConfirmCharacter(d.id)}
                            className="ml-1 px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-medium transition-colors cursor-pointer flex items-center gap-0.5"
                            title={t("intelligence.confirmAndAssign", "Bestätigen")}
                          >
                            <Plus className="w-2.5 h-2.5" />
                            <span>{t("intelligence.confirmAndAssign", "Bestätigen")}</span>
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Phase 5: Kontinuitäts-Engine & Story-Bible Prüfung */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {t("intelligence.continuityReport", "Kontinuitäts- & Konsistenzprüfung")}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {errors.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-semibold text-[11px]">
                  {t("intelligence.errorsCount", { count: errors.length })}
                </span>
              )}
              {warnings.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-semibold text-[11px]">
                  {t("intelligence.warningsCount", { count: warnings.length })}
                </span>
              )}
              {notes.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[11px]">
                  {t("intelligence.hintsCount", { count: notes.length })}
                </span>
              )}
            </div>
          </div>

          {continuityIssues.length === 0 ? (
            <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>{t("intelligence.noIssuesFound", "Alle Kontinuitätsprüfungen erfolgreich bestanden. Keine Widersprüche festgestellt.")}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {continuityIssues.map((chk) => (
                <div
                  key={chk.id}
                  className={`p-3.5 rounded-lg border flex items-start gap-3 transition-colors ${
                    chk.severity === "error"
                      ? "border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/20"
                      : chk.severity === "warning"
                      ? "border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20"
                      : chk.severity === "ok"
                      ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/10"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30"
                  }`}
                >
                  {chk.severity === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : chk.severity === "warning" ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : chk.severity === "error" ? (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  ) : (
                    <Compass className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1.5 overflow-hidden flex-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                      <span>{t(chk.titleKey, chk.defaultTitle)}</span>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                      {t(chk.messageKey, {
                        defaultValue: chk.defaultMessage,
                        ...(chk.params || {}),
                      })}
                    </div>

                    {/* Korrekturvorschlag */}
                    {chk.defaultSuggestion && (
                      <div className="flex items-start gap-1.5 p-2 rounded bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-700/60 text-[10px] text-slate-600 dark:text-slate-300">
                        <Lightbulb className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {t("intelligence.suggestion", "Korrekturvorschlag")}:{" "}
                          </span>
                          <span>{t(chk.suggestionKey || "", chk.defaultSuggestion)}</span>
                        </div>
                      </div>
                    )}

                    {/* Betroffene Szenen */}
                    {chk.sceneIds && chk.sceneIds.length > 1 && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 pt-1">
                        <span className="font-medium">{t("intelligence.affectedScenes", "Betroffene Szenen")}:</span>
                        <div className="flex items-center gap-1">
                          {chk.sceneIds.map((scId) => {
                            const node = nodes.find((n) => n.id === scId);
                            return (
                              <button
                                key={scId}
                                type="button"
                                onClick={() => onSelectNode(scId)}
                                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 hover:text-indigo-600 transition-colors cursor-pointer font-mono"
                              >
                                {node?.title || scId.slice(0, 6)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Navigation & Story Bible Shortcuts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setViewMode("codex")}
            className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl transition-all text-left flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 text-indigo-500" />
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t("menu.storyBible", "Story-Bible (Codex)")}
                </div>
                <div className="text-[10px] text-slate-400">
                  {codexEntries.length} {t("binder.itemsCount", "Elemente")}
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl transition-all text-left flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-emerald-500" />
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t("views.timeline", "Timeline")}
                </div>
                <div className="text-[10px] text-slate-400">
                  {t("timeline.subtitle", "Chronologie & Phasen")}
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button
            type="button"
            onClick={() => setViewMode("outliner")}
            className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl transition-all text-left flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-purple-500" />
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t("views.outliner", "Outliner")}
                </div>
                <div className="text-[10px] text-slate-400">
                  {t("outliner.subtitle", "Struktur & Szenenliste")}
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all" />
          </button>
        </div>
      </div>
    </ViewLayoutContainer>
  );
};
