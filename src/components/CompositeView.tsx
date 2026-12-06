import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode } from "../types/project";
import { TipTapEditor } from "./TipTapEditor";
import { projectApi } from "../api/projectApi";
import { getNodeSectionType, getSortedBinderTree, isNodeInTrash } from "../utils/binderOperations";
import { sanitizeHtml } from "../utils/sanitizeHtml";
import { ViewLayoutContainer } from "./ui/ViewLayoutContainer";

interface CompositeViewProps {
  nodes: BinderNode[];
  activeNode: BinderNode | null;
  body: string;
  onChangeBody: (newBody: string, words: number, chars: number) => void;
  onSelectNode: (nodeId: string) => void;
  wordCount: number;
  charCount: number;
  projectPath?: string | null;
}

export const CompositeView: React.FC<CompositeViewProps> = ({
  nodes,
  activeNode,
  body,
  onChangeBody,
  onSelectNode,
  projectPath,
}) => {
  const { t } = useTranslation();
  const [sceneContents, setSceneContents] = useState<Record<string, string>>({});
  const [loadingScenes, setLoadingScenes] = useState<Record<string, boolean>>({});

  // Filter relevant manuscript scenes in binder hierarchy order
  const manuscriptScenes = useMemo(() => {
    const sorted = getSortedBinderTree(nodes);
    const msOnly = sorted.filter(
      (n) => n.type === "text" && getNodeSectionType(nodes, n) === "manuscript" && !isNodeInTrash(nodes, n)
    );
    // If no manuscript-specific scenes found, fallback to any text nodes not in trash
    return msOnly.length > 0 ? msOnly : sorted.filter((n) => n.type === "text" && !isNodeInTrash(nodes, n));
  }, [nodes]);

  // Keep sceneContents updated for the active node
  useEffect(() => {
    if (activeNode?.id) {
      setSceneContents((prev) => {
        if (prev[activeNode.id] === body) return prev;
        return { ...prev, [activeNode.id]: body };
      });
    }
  }, [activeNode?.id, body]);

  // Load content for missing scenes on demand
  useEffect(() => {
    if (!projectPath || manuscriptScenes.length === 0) return;
    let isCancelled = false;

    const loadMissing = async () => {
      for (const scene of manuscriptScenes) {
        if (isCancelled) break;
        if (scene.id === activeNode?.id) continue;
        if (sceneContents[scene.id] !== undefined || loadingScenes[scene.id]) continue;

        setLoadingScenes((prev) => ({ ...prev, [scene.id]: true }));
        try {
          const [doc] = await projectApi.loadDocument(projectPath, scene.id);
          if (!isCancelled) {
            setSceneContents((prev) => ({
              ...prev,
              [scene.id]: doc?.body || "",
            }));
          }
        } catch (err) {
          console.warn(`[CompositeView] Failed to load body for node ${scene.id}:`, err);
          if (!isCancelled) {
            setSceneContents((prev) => ({
              ...prev,
              [scene.id]: "",
            }));
          }
        } finally {
          if (!isCancelled) {
            setLoadingScenes((prev) => ({ ...prev, [scene.id]: false }));
          }
        }
      }
    };

    loadMissing();

    return () => {
      isCancelled = true;
    };
  }, [projectPath, manuscriptScenes, activeNode?.id]);

  return (
    <ViewLayoutContainer
      className="bg-slate-50/50 dark:bg-slate-950"
      contentClassName="space-y-6"
    >
      {manuscriptScenes.length === 0 ? (
        <div className="p-12 text-center text-slate-400 dark:text-slate-500 font-serif">
          {t("composite.noScenes", "Keine Manuskriptszenen vorhanden.")}
        </div>
      ) : (
        <div className="w-full space-y-6">
          {manuscriptScenes.map((node, index) => {
            const isCurrent = node.id === activeNode?.id;
            const content = isCurrent ? body : sceneContents[node.id];
            const isLoading = !isCurrent && loadingScenes[node.id];

            return (
              <div
                key={node.id}
                onClick={() => {
                  if (!isCurrent) {
                    onSelectNode(node.id);
                  }
                }}
                className={`p-6 rounded-xl bg-white dark:bg-slate-900 border transition-all ${
                  isCurrent
                    ? "border-indigo-400 dark:border-indigo-600 shadow-md ring-1 ring-indigo-400/20"
                    : "border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
                }`}
              >
                {/* Sektionstrenner mit Sequenznummer & Titel */}
                <div className="flex items-center gap-3 mb-6 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                    #{index + 1} • {node.title}
                  </span>
                  <div className="flex-1 border-t border-dashed border-slate-200 dark:border-slate-800" />
                  {isCurrent && (
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded">
                      {t("composite.active", "Aktiv")}
                    </span>
                  )}
                </div>

                {isCurrent ? (
                  <TipTapEditor
                    title={node.title}
                    initialContent={body}
                    documentId={node.id}
                    onChange={onChangeBody}
                    isCompositionMode={false}
                    onToggleComposition={() => {}}
                    isTypewriterMode={false}
                    onToggleTypewriter={() => {}}
                  />
                ) : isLoading ? (
                  <div className="animate-pulse space-y-2 py-4">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                  </div>
                ) : content && content.trim() ? (
                  <div
                    className="prose dark:prose-invert max-w-none font-serif text-sm leading-relaxed text-slate-800 dark:text-slate-200"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
                  />
                ) : (
                  <p className="font-serif text-slate-400 dark:text-slate-500 italic text-sm py-4">
                    {t("composite.emptyScene", "Leere Szene (Klicken zum Bearbeiten)...")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ViewLayoutContainer>
  );
};
