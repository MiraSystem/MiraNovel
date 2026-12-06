import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, Project } from "../types/project";
import { isChapterNode, getSortedBinderTree } from "../utils/binderOperations";
import { FileText, Folder, Book, BookOpen, Trash2, Check, Minus } from "lucide-react";
import { ViewLayoutContainer } from "./ui/ViewLayoutContainer";

interface OutlinerViewProps {
  nodes: BinderNode[];
  onSelectNode: (nodeId: string) => void;
  project: Project | null;
  onToggleCompile?: (nodeId: string, include: boolean) => void;
}

export const OutlinerView: React.FC<OutlinerViewProps> = ({
  nodes,
  onSelectNode,
  project,
  onToggleCompile,
}) => {
  const { t } = useTranslation();

  const { sortedNodes, levelMap } = useMemo(() => {
    const sorted = getSortedBinderTree(nodes);
    const nodeMap = new Map<string, BinderNode>(nodes.map((n) => [n.id, n]));
    const levelMap = new Map<string, number>();

    for (const n of nodes) {
      let lvl = 0;
      let curr = n;
      while (curr.parentId) {
        lvl++;
        const p = nodeMap.get(curr.parentId);
        if (!p) break;
        curr = p;
      }
      levelMap.set(n.id, lvl);
    }

    return { sortedNodes: sorted, levelMap };
  }, [nodes]);

  const getNodeIcon = (node: BinderNode) => {
    switch (node.type) {
      case "folder":
        if (node.title === "Manuskript" || node.id === "n_ms") return <Book className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
        if (isChapterNode(nodes, node)) return <BookOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
        return <Folder className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
      case "trash":
        return <Trash2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
    }
  };

  const getLabel = (labelId?: string | null) => {
    if (!labelId || !project) return null;
    return project.labels.find((l) => l.id === labelId);
  };

  const getStatus = (statusId?: string | null) => {
    if (!statusId || !project) return null;
    return project.statuses.find((s) => s.id === statusId);
  };

  return (
    <ViewLayoutContainer className="bg-white dark:bg-slate-900">
      <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-slate-100 mb-6">
        {t("outliner.title", "Outliner (Gliederung)")}
      </h2>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-xs w-full">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">{t("outliner.columnTitle", "Titel")}</th>
                <th className="py-3 px-4 w-28">{t("outliner.columnType", "Typ")}</th>
                <th className="py-3 px-4 w-36">{t("outliner.columnStatus", "Status")}</th>
                <th className="py-3 px-4 w-36">{t("outliner.columnLabel", "Label")}</th>
                <th className="py-3 px-4 w-28 text-center">{t("outliner.columnCompile", "Compile")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedNodes.map((node) => {
                const label = getLabel(node.labelId);
                const status = getStatus(node.statusId);
                const level = levelMap.get(node.id) ?? 0;

                return (
                  <tr
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div
                        className="flex items-center gap-2"
                        style={{ paddingLeft: `${level * 16}px` }}
                      >
                        {getNodeIcon(node)}
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {node.title}
                        </span>
                      </div>
                    </td>

                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 capitalize">{node.type}</td>

                    <td className="py-2.5 px-4">
                      {status ? (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium text-white shadow-xs"
                          style={{ backgroundColor: status.color }}
                        >
                          {status.name}
                        </span>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-4">
                      {label ? (
                        <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <span className="w-2 h-2 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: label.color }} />
                          <span className="truncate">{label.name}</span>
                        </span>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>

                    <td
                      className="py-2.5 px-4 text-center"
                      onClick={(e) => {
                        if (onToggleCompile) {
                          e.stopPropagation();
                          onToggleCompile(node.id, !node.includeInCompile);
                        }
                      }}
                    >
                      {onToggleCompile ? (
                        <input
                          type="checkbox"
                          checked={node.includeInCompile}
                          onChange={(e) => {
                            e.stopPropagation();
                            onToggleCompile(node.id, e.target.checked);
                          }}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                        />
                      ) : node.includeInCompile ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full"
                          title={t("outliner.includedInCompile", "Im Compile enthalten")}
                        >
                          <Check className="w-3 h-3" />
                          <span>{t("common.yes", "Ja")}</span>
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full"
                          title={t("outliner.excludedFromCompile", "Vom Compile ausgeschlossen")}
                        >
                          <Minus className="w-3 h-3" />
                          <span>{t("common.no", "Nein")}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
    </ViewLayoutContainer>
  );
};
