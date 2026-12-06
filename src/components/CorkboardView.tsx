import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, DocumentMeta, Project } from "../types/project";
import { FileText, Plus, ArrowRight } from "lucide-react";
import { projectApi } from "../api/projectApi";
import { ViewLayoutContainer } from "./ui/ViewLayoutContainer";
import { extractDocumentPreview, DocumentPreview } from "../utils/documentPreview";

interface CorkboardViewProps {
  nodes: BinderNode[];
  activeParentId: string | null;
  onSelectNode: (nodeId: string) => void;
  onAddText: (parentId?: string) => void;
  project: Project | null;
  projectPath?: string | null;
  activeNode?: BinderNode | null;
  docMeta?: DocumentMeta | null;
}

export const CorkboardView: React.FC<CorkboardViewProps> = ({
  nodes,
  activeParentId,
  onSelectNode,
  onAddText,
  project,
  projectPath,
  activeNode,
  docMeta,
}) => {
  const { t } = useTranslation();
  const [synopsisMap, setSynopsisMap] = useState<Record<string, string>>({});
  const [previewMap, setPreviewMap] = useState<Record<string, DocumentPreview>>({});

  // Zeige Kinder des aktuellen Ordners oder alle Hauptknoten, sortiert nach Binder-Reihenfolge
  const childNodes = useMemo(() => {
    return nodes
      .filter((n) =>
        activeParentId ? n.parentId === activeParentId : !n.parentId && n.type !== "trash"
      )
      .sort((a, b) => a.order - b.order);
  }, [nodes, activeParentId]);

  // Keep active docMeta synced
  useEffect(() => {
    if (activeNode?.id && docMeta?.synopsis !== undefined) {
      setSynopsisMap((prev) => ({
        ...prev,
        [activeNode.id]: docMeta.synopsis,
      }));
    }
  }, [activeNode?.id, docMeta?.synopsis]);

  // Load synopses and text preview for cards asynchronously
  useEffect(() => {
    if (!projectPath || childNodes.length === 0) return;
    let isCancelled = false;

    const loadCardContents = async () => {
      for (const node of childNodes) {
        if (isCancelled) break;
        if (node.type !== "text") continue;
        if (synopsisMap[node.id] !== undefined && previewMap[node.id] !== undefined) continue;

        try {
          const [doc, meta] = await projectApi.loadDocument(projectPath, node.id);
          if (isCancelled) break;

          if (meta?.synopsis !== undefined) {
            setSynopsisMap((prev) => ({
              ...prev,
              [node.id]: meta.synopsis,
            }));
          }

          if (doc?.body) {
            const preview = extractDocumentPreview(doc.body);
            setPreviewMap((prev) => ({
              ...prev,
              [node.id]: preview,
            }));
          }
        } catch {
          // ignore error for cards without metadata or doc file
        }
      }
    };

    loadCardContents();

    return () => {
      isCancelled = true;
    };
  }, [projectPath, childNodes]);

  const getLabelColor = (labelId?: string | null) => {
    if (!labelId || !project) return "#94a3b8";
    return project.labels.find((l) => l.id === labelId)?.color || "#94a3b8";
  };

  const getStatus = (statusId?: string | null) => {
    if (!statusId || !project) return null;
    return project.statuses.find((s) => s.id === statusId) || null;
  };

  return (
    <ViewLayoutContainer className="bg-amber-50/40 dark:bg-slate-950">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-slate-100">
            {t("corkboard.title", "Corkboard (Karteikarten)")}
          </h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-slate-800 text-amber-900 dark:text-amber-300 font-mono font-medium">
            {childNodes.length} {childNodes.length === 1 ? t("corkboard.itemSingular", "Element") : t("corkboard.itemPlural", "Elemente")}
          </span>
        </div>
        <button
          onClick={() => onAddText(activeParentId || undefined)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("corkboard.addCard", "Karte hinzufügen")}</span>
        </button>
      </div>

      {childNodes.length === 0 ? (
        <div className="p-12 text-center text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          {t("corkboard.empty", "Keine Dokumente in diesem Bereich vorhanden.")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5 w-full">
          {childNodes.map((node, index) => {
            const labelColor = getLabelColor(node.labelId);
            const status = getStatus(node.statusId);
            const synopsis = synopsisMap[node.id];
            const preview = previewMap[node.id];
            const isLast = index === childNodes.length - 1;

            const hasSynopsis = Boolean(synopsis && synopsis.trim());
            const hasPreviewText = Boolean(preview?.firstParagraph && preview.firstParagraph.trim());

            return (
              <div
                key={node.id}
                onClick={() => onSelectNode(node.id)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col h-60 overflow-hidden group hover:border-indigo-300 dark:hover:border-indigo-700 relative"
              >
                {/* Farbbanner / Label indicator */}
                <div className="h-2 w-full shrink-0" style={{ backgroundColor: labelColor }} />

                {/* Kartenkopf mit Reihenfolge */}
                <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                      #{index + 1}
                    </span>
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">
                      {node.title}
                    </span>
                  </div>

                  {!isLast && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 ml-1 group-hover:text-indigo-400 transition-colors" />
                  )}
                </div>

                {/* Synopsis / Text-Vorschau */}
                <div className="p-3 flex-1 overflow-hidden text-xs leading-relaxed">
                  {hasSynopsis ? (
                    <div className="text-slate-600 dark:text-slate-300 font-serif line-clamp-6">
                      <p className="whitespace-pre-line">{synopsis}</p>
                    </div>
                  ) : hasPreviewText ? (
                    <div className="space-y-1.5 line-clamp-6">
                      {preview.heading && preview.heading.trim() !== node.title.trim() && (
                        <h4 className="font-semibold text-[11px] text-slate-800 dark:text-slate-200 font-sans truncate">
                          {preview.heading}
                        </h4>
                      )}
                      <p className="text-slate-600 dark:text-slate-400 font-serif italic text-[11.5px] leading-relaxed line-clamp-5">
                        {preview.firstParagraph}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 italic text-xs font-serif">
                      {t("corkboard.noSynopsis", "Keine Synopsis vorhanden. Klicke zum Öffnen und Bearbeiten...")}
                    </span>
                  )}
                </div>

                {/* Fußleiste mit Typ und Status */}
                <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between text-[10px] text-slate-400 font-mono shrink-0">
                  <span>{node.type.toUpperCase()}</span>
                  {status && (
                    <span
                      className="px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 flex items-center gap-1 font-sans text-[10px]"
                      style={{ backgroundColor: `${status.color}20` }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
                      {status.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ViewLayoutContainer>
  );
};
