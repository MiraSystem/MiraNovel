import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Trash2,
  RotateCcw,
  FileText,
  Folder,
  ArrowLeft,
  Search,
  CheckSquare,
  Square,
  AlertTriangle,
  FolderTree,
  CornerDownRight,
} from "lucide-react";
import { BinderNode } from "../../types/project";

interface TrashViewProps {
  nodes: BinderNode[];
  activeNode: BinderNode;
  docBody?: string;
  onSelectNode: (nodeId: string) => void;
  onRestoreNode: (nodeId: string) => void;
  onPermanentlyDeleteNode: (nodeId: string) => void;
  onEmptyTrash: () => void;
}

export const TrashView: React.FC<TrashViewProps> = ({
  nodes,
  activeNode,
  docBody = "",
  onSelectNode,
  onRestoreNode,
  onPermanentlyDeleteNode,
  onEmptyTrash,
}) => {
  const { t, i18n } = useTranslation();
  const trashRoot = nodes.find((n) => n.type === "trash");
  const trashRootId = trashRoot?.id || "n_trash";
  const isRootTrash = activeNode.type === "trash";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Collect all nodes in trash hierarchy (including recursive descendants)
  const allTrashNodes = useMemo(() => {
    const trashIds = new Set<string>();
    const queue = [trashRootId];

    while (queue.length > 0) {
      const pId = queue.shift()!;
      for (const node of nodes) {
        if (node.parentId === pId && node.id !== trashRootId) {
          if (!trashIds.has(node.id)) {
            trashIds.add(node.id);
            if (node.type === "folder") {
              queue.push(node.id);
            }
          }
        }
      }
    }

    return nodes.filter((n) => trashIds.has(n.id));
  }, [nodes, trashRootId]);

  // Format deletion date
  const formatDeletedAt = (isoString?: string | null) => {
    if (!isoString) return t("trash.recent", "Kürzlich");
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return t("trash.recent", "Kürzlich");
    return d.toLocaleString(i18n.language, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Check original location and target destination
  const getOriginalLocationInfo = (node: BinderNode) => {
    if (!node.originalParentId) {
      return {
        name: t("trash.rootLocation", "Hauptverzeichnis"),
        exists: true,
        willFallback: false,
      };
    }

    const orig = nodes.find((n) => n.id === node.originalParentId);
    if (!orig || orig.type === "trash" || allTrashNodes.some((tn) => tn.id === orig.id)) {
      return {
        name: t("trash.originalDeleted", "Ursprungsordner gelöscht → Manuskript"),
        exists: false,
        willFallback: true,
      };
    }

    if (orig.id === "n_ms") return { name: t("binder.manuscript", "Manuskript"), exists: true, willFallback: false };
    if (orig.id === "n_chars") return { name: t("binder.characters", "Charaktere"), exists: true, willFallback: false };
    if (orig.id === "n_world") return { name: t("binder.world", "Weltenbau"), exists: true, willFallback: false };
    if (orig.id === "n_res" || orig.id === "n_research") return { name: t("binder.research", "Recherche"), exists: true, willFallback: false };

    return { name: orig.title, exists: true, willFallback: false };
  };

  // Filtered nodes
  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return allTrashNodes;
    const q = searchQuery.toLowerCase();
    return allTrashNodes.filter((item) => {
      const loc = getOriginalLocationInfo(item).name.toLowerCase();
      return item.title.toLowerCase().includes(q) || loc.includes(q);
    });
  }, [allTrashNodes, searchQuery]);

  // Multi-select actions
  const handleToggleSelectAll = () => {
    if (selectedIds.size === filteredNodes.length && filteredNodes.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNodes.map((n) => n.id)));
    }
  };

  const handleToggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBatchRestore = () => {
    if (selectedIds.size === 0) return;
    const confirmMsg = t(
      "trash.confirmBatchRestore",
      "Möchtest du die {{count}} ausgewählten Einträge wiederherstellen?",
      { count: selectedIds.size }
    );
    if (window.confirm(confirmMsg)) {
      selectedIds.forEach((id) => onRestoreNode(id));
      setSelectedIds(new Set());
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;
    const confirmMsg = t(
      "trash.confirmBatchDelete",
      "Möchtest du die {{count}} ausgewählten Einträge endgültig löschen? Dieser Schritt kann nicht rückgängig gemacht werden.",
      { count: selectedIds.size }
    );
    if (window.confirm(confirmMsg)) {
      selectedIds.forEach((id) => onPermanentlyDeleteNode(id));
      setSelectedIds(new Set());
    }
  };

  const handleConfirmEmpty = () => {
    if (allTrashNodes.length === 0) return;
    if (window.confirm(t("trash.confirmEmpty", { count: allTrashNodes.length }))) {
      setSelectedIds(new Set());
      onEmptyTrash();
    }
  };

  const handleConfirmPermanentDelete = (node: BinderNode, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (window.confirm(t("trash.confirmDelete", { title: node.title }))) {
      onPermanentlyDeleteNode(node.id);
    }
  };

  // Previewing a single deleted document inside trash
  if (!isRootTrash) {
    const locInfo = getOriginalLocationInfo(activeNode);
    return (
      <div className="flex-1 flex flex-col h-full bg-slate-50/50 dark:bg-slate-900 overflow-hidden">
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                {t("trash.bannerText", "Dieses Dokument befindet sich im Papierkorb (schreibgeschützt)")}
              </div>
              <div className="text-[11px] text-amber-700/80 dark:text-amber-400/80 flex items-center gap-2">
                <span>
                  {t("trash.deletedAt", "Gelöscht am")}:{" "}
                  <strong className="font-medium">{formatDeletedAt(activeNode.deletedAt)}</strong>
                </span>
                <span>•</span>
                <span>
                  {t("trash.originalLocation", "Ursprünglicher Ort")}:{" "}
                  <strong className="font-medium">{locInfo.name}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {trashRoot && (
              <button
                type="button"
                onClick={() => onSelectNode(trashRoot.id)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t("trash.overview", "Zurück zur Papierkorbübersicht")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onRestoreNode(activeNode.id)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t("trash.restore", "Wiederherstellen")}</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleConfirmPermanentDelete(activeNode, e)}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t("trash.permanentDelete", "Endgültig löschen")}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="w-full bg-white dark:bg-slate-950 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">
              {activeNode.title}
            </h1>
            <div className="prose prose-slate dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed text-sm">
              {docBody || <span className="italic text-slate-400">{t("trash.noContent", "Kein Textinhalt vorhanden.")}</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Root Trash View
  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
      {/* Top Header */}
      <div className="px-6 py-4 sm:px-8 sm:py-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              {t("trash.title", "Papierkorb")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {allTrashNodes.length === 0
                ? t("trash.emptyCount", "Keine gelöschten Elemente")
                : t("trash.itemsCount", "{{count}} gelöschte Elemente (inkl. Unterordner)", {
                    count: allTrashNodes.length,
                  })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allTrashNodes.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmEmpty}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t("trash.emptyAction", "Papierkorb leeren")}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Batch Actions Toolbar */}
      {allTrashNodes.length > 0 && (
        <div className="px-6 py-2.5 sm:px-8 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={t("trash.searchPlaceholder", "Gelöschte Elemente filtern...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {selectedIds.size === filteredNodes.length && filteredNodes.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{t("common.selectAll", "Alle")}</span>
            </button>

            {selectedIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleBatchRestore}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("trash.restoreSelected", "Wiederherstellen ({{count}})", { count: selectedIds.size })}</span>
                </button>
                <button
                  type="button"
                  onClick={handleBatchDelete}
                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t("trash.deleteSelected", "Löschen ({{count}})", { count: selectedIds.size })}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        {allTrashNodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-4">
              <Trash2 className="w-8 h-8" />
            </div>
            <h2 className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("trash.emptyTitle", "Der Papierkorb ist leer")}
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
              {t("trash.emptyDesc", "Gelöschte Kapitel, Szenen und Ordner werden hier zwischengespeichert und können jederzeit wiederhergestellt werden.")}
            </p>
          </div>
        ) : filteredNodes.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            {t("trash.noSearchResults", "Keine gelöschten Elemente für „{{query}}“ gefunden.", { query: searchQuery })}
          </div>
        ) : (
          <div className="w-full space-y-2">
            {/* Header row (Desktop) */}
            <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider select-none">
              <div className="col-span-5">{t("trash.colFile", "Element")}</div>
              <div className="col-span-3">{t("trash.colLocation", "Ursprünglicher Ort")}</div>
              <div className="col-span-2">{t("trash.colDate", "Gelöscht am")}</div>
              <div className="col-span-2 text-right">{t("trash.colActions", "Aktionen")}</div>
            </div>

            {filteredNodes.map((item) => {
              const isSelected = selectedIds.has(item.id);
              const locInfo = getOriginalLocationInfo(item);
              const isNested = item.parentId !== trashRootId;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectNode(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectNode(item.id);
                    }
                  }}
                  className={`flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3 rounded-xl border transition cursor-pointer group ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40"
                  }`}
                >
                  {/* File Column */}
                  <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => handleToggleSelect(item.id, e)}
                      aria-label={t("common.selectItem", "Auswählen")}
                      className="text-slate-400 hover:text-indigo-500 shrink-0 cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-500" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>

                    <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-slate-500">
                      {item.type === "folder" ? (
                        <Folder className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isNested && (
                          <span title={t("trash.nestedSubItem", "Untergeordnetes Element")} className="inline-flex">
                            <CornerDownRight className="w-3 h-3 text-slate-400 shrink-0" />
                          </span>
                        )}
                        <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {item.title}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <span>{item.type === "folder" ? t("trash.typeFolder", "Ordner") : t("trash.typeDocument", "Dokument")}</span>
                        {isNested && <span className="font-mono text-[9px] text-indigo-500">• {t("trash.nested", "In Unterordner")}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Location Column */}
                  <div className="sm:col-span-3 text-xs text-slate-600 dark:text-slate-400 truncate flex items-center gap-1.5">
                    {locInfo.willFallback ? (
                      <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1 text-[11px]" title={locInfo.name}>
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{locInfo.name}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 truncate">
                        <FolderTree className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{locInfo.name}</span>
                      </span>
                    )}
                  </div>

                  {/* Date Column */}
                  <div className="sm:col-span-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDeletedAt(item.deletedAt)}
                  </div>

                  {/* Actions Column */}
                  <div className="sm:col-span-2 flex items-center justify-end gap-1.5 pt-1 sm:pt-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRestoreNode(item.id);
                      }}
                      title={t("trash.restore", "Wiederherstellen")}
                      className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleConfirmPermanentDelete(item, e)}
                      title={t("trash.permanentDelete", "Endgültig löschen")}
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
