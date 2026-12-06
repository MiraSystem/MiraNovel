import React, { useState, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Folder, FolderPlus, FileText, Trash2, Book, BookOpen, Plus, Edit2, RotateCcw, ExternalLink,
  ChevronRight, ChevronDown, Users, User, Globe, MapPin, Bookmark, Library
} from "lucide-react";
import { BinderNode, Project } from "../types/project";
import {
  getSortedBinderTree, isSystemSectionNode,
} from "../utils/binderOperations";
import { DropPosition } from "../utils/binderDragDrop";
import { useBinderDragAndDrop } from "../hooks/useBinderDragAndDrop";
import { BinderNodeActions } from "./binder/BinderNodeActions-ORG";
import { ContextMenu, type ContextMenuItem } from "./ui/ContextMenu";

interface BinderSidebarProps {
  nodes: BinderNode[];
  activeNodeId: string | null;
  project: Project | null;
  onSelectNode: (nodeId: string) => void;
  onSmartAdd: (targetId?: string | null) => void;
  onAddFolder?: (parentId?: string) => void;
  onRenameNode: (nodeId: string, newTitle: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onMoveNode: (sourceId: string, targetId: string, position: DropPosition) => void;
  onRestoreNode?: (nodeId: string) => void;
  onPermanentlyDeleteNode?: (nodeId: string) => void;
}

interface BinderContextState {
  x: number;
  y: number;
  node: BinderNode;
  isRoot: boolean;
  inTrash: boolean;
}

export const BinderSidebar: React.FC<BinderSidebarProps> = ({
  nodes, activeNodeId, onSelectNode, onSmartAdd, onAddFolder, onRenameNode, onDeleteNode, onMoveNode, project,
  onRestoreNode, onPermanentlyDeleteNode,
}) => {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<BinderContextState | null>(null);
  const treeContainerRef = useRef<HTMLDivElement>(null);

  const {
    draggedNodeId, dragOverTargetId, dropPosition,
    handleDragStart, handleDragOver, handleDragLeave, handleDrop, handleDragEnd,
  } = useBinderDragAndDrop({ onMoveNode, nodes });

  // O(1) indexed maps for high-performance hierarchy and validation
  const { nodeMap, childrenMap, levelMap, rootManuscriptId } = useMemo(() => {
    const nodeMap = new Map<string, BinderNode>();
    const childrenMap = new Map<string, BinderNode[]>();
    let rootManuscriptId: string | null = null;

    for (const n of nodes) {
      nodeMap.set(n.id, n);
      if (!n.parentId && (n.id === "n_ms" || /manuskript|manuscript|buch|novel|entwurf/i.test(n.title || ""))) {
        rootManuscriptId = n.id;
      }
    }

    for (const n of nodes) {
      if (n.parentId) {
        const list = childrenMap.get(n.parentId);
        if (list) list.push(n);
        else childrenMap.set(n.parentId, [n]);
      }
    }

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

    return { nodeMap, childrenMap, levelMap, rootManuscriptId };
  }, [nodes]);

  const sortedNodes = useMemo(() => getSortedBinderTree(nodes), [nodes]);

  const isHidden = (node: BinderNode): boolean => {
    let curr = node;
    while (curr.parentId) {
      if (collapsedIds.has(curr.parentId)) return true;
      const p = nodeMap.get(curr.parentId);
      if (!p) break;
      curr = p;
    }
    return false;
  };

  const isNodeInTrashFast = (node: BinderNode | null | undefined): boolean => {
    if (!node) return false;
    if (node.type === "trash") return true;
    let curr: BinderNode | undefined = node;
    while (curr?.parentId) {
      const parent = nodeMap.get(curr.parentId);
      if (!parent) break;
      if (parent.type === "trash") return true;
      curr = parent;
    }
    return false;
  };

  const isDescendantNode = (childId: string, ancestorId: string): boolean => {
    let curr = nodeMap.get(childId);
    while (curr?.parentId) {
      if (curr.parentId === ancestorId) return true;
      curr = nodeMap.get(curr.parentId);
    }
    return false;
  };

  const canDropOn = (sourceId: string, targetNode: BinderNode): boolean => {
    if (sourceId === targetNode.id) return false;
    const sourceNode = nodeMap.get(sourceId);
    if (!sourceNode || !sourceNode.parentId || sourceNode.type === "trash") return false;
    // Disallow dragging a node into any of its own descendants
    if (isDescendantNode(targetNode.id, sourceId)) return false;
    return true;
  };

  const visibleNodes = useMemo(() => {
    return sortedNodes.filter((node) => !isHidden(node));
  }, [sortedNodes, collapsedIds, nodeMap]);

  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const startRename = (node: BinderNode, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isSystemSectionNode(node)) {
      setEditingId(node.id);
      setEditTitle(node.title);
    }
  };

  const handleFinishRename = (nodeId: string) => {
    if (editTitle.trim()) onRenameNode(nodeId, editTitle.trim());
    setEditingId(null);
  };

  const deleteNodeWithConfirmation = (node: BinderNode) => {
    if (node.type === "folder") {
      const confirmed = window.confirm(
        t(
          "binder.confirmDeleteFolder",
          "Möchtest du den Ordner „{{title}}“ und alle enthaltenen Elemente in den Papierkorb verschieben?",
          { title: node.title }
        )
      );
      if (!confirmed) return;
    }
    onDeleteNode(node.id);
  };

  const permanentlyDeleteWithConfirmation = (node: BinderNode) => {
    if (
      window.confirm(
        t("binder.confirmPermanentDelete", "„{{title}}“ endgültig löschen?", {
          title: node.title,
        })
      )
    ) {
      onPermanentlyDeleteNode?.(node.id);
    }
  };

  const buildContextItems = (state: BinderContextState): ContextMenuItem[] => {
    const { node, isRoot, inTrash } = state;

    if (inTrash) {
      const items: ContextMenuItem[] = [
        {
          id: "restore",
          label: t("tooltip.restore.title", "Wiederherstellen"),
          icon: RotateCcw,
          iconClassName: "text-emerald-500",
          disabled: !onRestoreNode,
          onSelect: () => onRestoreNode?.(node.id),
        },
        {
          id: "permanent-delete",
          label: t("tooltip.permanentDelete.title", "Endgültig löschen"),
          icon: Trash2,
          iconClassName: "text-red-500",
          variant: "danger",
          separatorBefore: true,
          disabled: !onPermanentlyDeleteNode,
          onSelect: () => permanentlyDeleteWithConfirmation(node),
        },
      ];
      return items.filter((item) => !item.disabled);
    }

    const items: ContextMenuItem[] = [
      {
        id: "open",
        label: t("common.open", "Öffnen"),
        icon: ExternalLink,
        iconClassName: "text-indigo-500",
        onSelect: () => onSelectNode(node.id),
      },
    ];

    if (isRoot || node.type === "folder") {
      items.push({
        id: "add-document",
        label: t("binder.newDocument", "Neues Dokument"),
        icon: Plus,
        iconClassName: "text-slate-500",
        onSelect: () => onSmartAdd(node.id),
      });
      if (onAddFolder) {
        items.push({
          id: "add-folder",
          label: t("binder.newFolder", "Neuer Ordner"),
          icon: FolderPlus,
          iconClassName: "text-blue-500",
          onSelect: () => onAddFolder(node.id),
        });
      }
    }

    if (!isSystemSectionNode(node)) {
      items.push(
        {
          id: "rename",
          label: t("tooltip.rename.title", "Umbenennen"),
          icon: Edit2,
          iconClassName: "text-slate-500",
          separatorBefore: true,
          onSelect: () => startRename(node),
        },
        {
          id: "delete",
          label: t("tooltip.delete.title", "In den Papierkorb"),
          icon: Trash2,
          iconClassName: "text-red-500",
          variant: "danger",
          onSelect: () => deleteNodeWithConfirmation(node),
        }
      );
    }

    return items;
  };

  const openContextMenu = (event: React.MouseEvent, node: BinderNode) => {
    event.preventDefault();
    event.stopPropagation();
    if (editingId === node.id) return;

    const inTrash = isNodeInTrashFast(node);
    const isRoot = !node.parentId;
    const state: BinderContextState = {
      x: event.clientX,
      y: event.clientY,
      node,
      isRoot,
      inTrash: inTrash && node.type !== "trash",
    };

    if (node.type === "trash") return;
    if (activeNodeId !== node.id) onSelectNode(node.id);
    setContextMenu(state);
  };

  const getNodeDisplayTitle = (n: BinderNode) => {
    if (n.type === "trash" || n.id === "n_trash") return t("binder.trash");
    if (n.id === "n_ms" || (!n.parentId && /manuskript|manuscript/i.test(n.title))) return t("binder.manuscript");
    if (n.id === "n_chars" || (!n.parentId && /figur|charakt|character/i.test(n.title))) return t("binder.characters");
    if (n.id === "n_world" || (!n.parentId && /welt|schauplatz|world/i.test(n.title))) return t("binder.world");
    return (n.id === "n_res" || n.id === "n_research" || (!n.parentId && (/recherche|notiz|research/i.test(n.title) || n.type === "research"))) ? t("binder.research") : n.title;
  };

  const getNodeIcon = (node: BinderNode) => {
    if (node.type === "trash") return <Trash2 className="w-4 h-4 text-slate-400 shrink-0" />;
    if (!node.parentId) {
      const lt = (node.title || "").toLowerCase();
      if (lt.includes("manuskript") || lt.includes("manuscript") || node.id === "n_ms") return <Book className="w-4 h-4 text-amber-500 shrink-0" />;
      if (/figur|charakt|character/i.test(lt) || node.id === "n_chars") return <Users className="w-4 h-4 text-purple-500 shrink-0" />;
      if (/welt|schauplatz|world/i.test(lt) || node.id === "n_world") return <Globe className="w-4 h-4 text-emerald-500 shrink-0" />;
      if (/recherche|notiz|research/i.test(lt) || node.type === "research" || node.id === "n_res" || node.id === "n_research") return <Bookmark className="w-4 h-4 text-sky-500 shrink-0" />;
      return <Folder className="w-4 h-4 text-blue-500 shrink-0" />;
    }

    const parent = nodeMap.get(node.parentId);
    const isChapter = rootManuscriptId ? node.parentId === rootManuscriptId && (node.type === "folder" || node.type === "text") : false;
    if (isChapter) return <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-500 shrink-0" />;

    const isScene = node.type === "text" && parent && (rootManuscriptId ? parent.parentId === rootManuscriptId : false);
    if (isScene) return <FileText className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />;

    if (parent && (/figur|charakt|character/i.test(parent.title) || parent.id === "n_chars")) return <User className="w-4 h-4 text-purple-400 shrink-0" />;
    if (parent && (/welt|schauplatz|world/i.test(parent.title) || parent.id === "n_world")) return <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (parent && (/recherche|notiz|research/i.test(parent.title) || parent.type === "research" || parent.id === "n_res")) return <Library className="w-4 h-4 text-sky-400 shrink-0" />;
    if (node.type === "folder") return <Folder className="w-4 h-4 text-blue-500/80 dark:text-blue-400 shrink-0" />;
    return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (editingId) return;

    const currentIndex = visibleNodes.findIndex((n) => n.id === activeNodeId);
    const activeNode = activeNodeId ? nodeMap.get(activeNodeId) : null;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (visibleNodes.length === 0) return;
      const nextIdx = currentIndex < visibleNodes.length - 1 ? currentIndex + 1 : 0;
      onSelectNode(visibleNodes[nextIdx].id);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (visibleNodes.length === 0) return;
      const prevIdx = currentIndex > 0 ? currentIndex - 1 : visibleNodes.length - 1;
      onSelectNode(visibleNodes[prevIdx].id);
    } else if (e.key === "ArrowRight") {
      if (activeNode) {
        const hasChildren = (childrenMap.get(activeNode.id)?.length ?? 0) > 0;
        if (hasChildren) {
          if (collapsedIds.has(activeNode.id)) {
            e.preventDefault();
            setCollapsedIds((prev) => {
              const next = new Set(prev);
              next.delete(activeNode.id);
              return next;
            });
          } else if (currentIndex < visibleNodes.length - 1) {
            const firstChild = visibleNodes[currentIndex + 1];
            if (firstChild.parentId === activeNode.id) {
              e.preventDefault();
              onSelectNode(firstChild.id);
            }
          }
        }
      }
    } else if (e.key === "ArrowLeft") {
      if (activeNode) {
        const hasChildren = (childrenMap.get(activeNode.id)?.length ?? 0) > 0;
        if (hasChildren && !collapsedIds.has(activeNode.id)) {
          e.preventDefault();
          setCollapsedIds((prev) => new Set(prev).add(activeNode.id));
        } else if (activeNode.parentId) {
          e.preventDefault();
          onSelectNode(activeNode.parentId);
        }
      }
    } else if (e.key === "F2") {
      if (activeNode && !isSystemSectionNode(activeNode)) {
        e.preventDefault();
        startRename(activeNode);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (activeNode) {
        e.preventDefault();
        onSelectNode(activeNode.id);
      }
    }
  };

  return (
    <aside
      className="w-64 border-r border-[var(--mn-border)] bg-[var(--mn-panel)] flex flex-col h-full select-none focus:outline-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label={t("binder.title", "Projektstruktur")}
    >
      <div className="px-3 py-2 border-b border-[var(--mn-border)] flex items-center min-h-[38px]">
        <div
          className="flex items-center gap-1.5 min-w-0 flex-1"
          title={project ? `${project.title}${project.author ? ` (${project.author})` : ""}` : undefined}
        >
          <span className="font-semibold text-xs text-[var(--mn-text-200)] truncate">
            {project?.title || "Projekt"}
          </span>
          {project?.author && (
            <span className="text-[10px] text-[var(--mn-text-500)] truncate hidden sm:inline">
              ({project.author})
            </span>
          )}
        </div>
      </div>

      <div ref={treeContainerRef} className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {visibleNodes.map((node) => {
          const isActive = node.id === activeNodeId;
          const isRoot = !node.parentId;
          const level = levelMap.get(node.id) ?? 0;
          const hasChildren = (childrenMap.get(node.id)?.length ?? 0) > 0;
          const isCollapsed = collapsedIds.has(node.id);
          const label = node.labelId && project ? project.labels.find((l) => l.id === node.labelId) : null;
          const status = node.statusId && project ? project.statuses.find((s) => s.id === node.statusId) : null;
          const isEditing = editingId === node.id;
          const isDragging = draggedNodeId === node.id;
          const isDragOver = dragOverTargetId === node.id;
          const inTrash = isNodeInTrashFast(node);

          return (
            <div
              key={node.id}
              draggable={!isRoot && !isEditing && node.type !== "trash" && !inTrash}
              onDragStart={(e) => handleDragStart(e, node)}
              onDragOver={(e) => {
                if (draggedNodeId && !canDropOn(draggedNodeId, node)) return;
                handleDragOver(e, node);
              }}
              onDragLeave={(e) => handleDragLeave(e, node.id)}
              onDrop={(e) => {
                if (draggedNodeId && !canDropOn(draggedNodeId, node)) return;
                handleDrop(e, node);
              }}
              onDragEnd={handleDragEnd}
              onClick={() => onSelectNode(node.id)}
              onContextMenu={(e) => openContextMenu(e, node)}
              onDoubleClick={(e) => startRename(node, e)}
              style={{ paddingLeft: `${6 + level * 12}px` }}
              className={`group relative flex items-center gap-1.5 py-1.5 pr-2 rounded-md text-xs transition-all ${
                !isRoot && !isEditing && !inTrash ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
              } ${isDragging ? "opacity-30 bg-slate-300 dark:bg-slate-800" : ""} ${
                isDragOver && dropPosition === "before" ? "border-t-2 border-indigo-500" : ""
              } ${isDragOver && dropPosition === "after" ? "border-b-2 border-indigo-500" : ""} ${
                isDragOver && dropPosition === "inside" ? "ring-2 ring-indigo-500 bg-indigo-50/70 dark:bg-indigo-900/40" : ""
              } ${
                isActive && !isDragOver
                  ? "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-200 font-medium"
                  : "hover:bg-slate-200/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
              } ${isRoot ? "font-semibold text-slate-900 dark:text-slate-100 mt-1" : ""}`}
            >
              {hasChildren ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => toggleCollapse(node.id, e)}
                  className="p-0.5 -ml-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              ) : (
                <span className="w-2.5" />
              )}

              {getNodeIcon(node)}

              {isEditing ? (
                <input
                  type="text"
                  autoFocus
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={() => handleFinishRename(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleFinishRename(node.id);
                    if (e.key === "Escape") setEditingId(null);
                    e.stopPropagation();
                  }}
                  className="flex-1 text-xs px-1 py-0.5 rounded border border-indigo-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                />
              ) : (
                <span className="truncate flex-1">{getNodeDisplayTitle(node)}</span>
              )}

              {!isEditing && (status || label) && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-slate-200/60 dark:bg-slate-800/80 border border-slate-300/40 dark:border-slate-700/60 shrink-0"
                  title={[status ? `Status: ${status.name}` : "", label ? `Label: ${label.name}` : ""].filter(Boolean).join(" • ")}
                >
                  {status && (
                    <span className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20" style={{ backgroundColor: status.color }} />
                  )}
                  {label && (
                    <span className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20" style={{ backgroundColor: label.color }} />
                  )}
                </span>
              )}

              {node.type === "trash" && !isEditing && (
                <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {childrenMap.get(node.id)?.length ?? 0}
                </span>
              )}

              {!isEditing && (
                <BinderNodeActions
                  node={node}
                  isRoot={isRoot}
                  isInTrash={inTrash && node.type !== "trash"}
                  onSmartAdd={onSmartAdd}
                  onStartRename={startRename}
                  onDeleteNode={onDeleteNode}
                  onRestoreNode={onRestoreNode}
                  onPermanentlyDeleteNode={onPermanentlyDeleteNode}
                />
              )}
            </div>
          );
        })}
      </div>

      <ContextMenu
        isOpen={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        items={contextMenu ? buildContextItems(contextMenu) : []}
        onClose={() => setContextMenu(null)}
        ariaLabel={t("binder.contextMenu", "Binder-Aktionen")}
      />
    </aside>
  );
};
