import React from "react";
import { useTranslation } from "react-i18next";
import { Plus, Edit2, X, RotateCcw, Trash2 } from "lucide-react";
import { BinderNode } from "../../types/project";
import { isSystemSectionNode } from "../../utils/binderOperations";
import { MiraTooltip } from "../ui/MiraTooltip";

interface BinderNodeActionsProps {
  node: BinderNode;
  isRoot: boolean;
  isInTrash: boolean;
  onSmartAdd: (targetId?: string | null) => void;
  onStartRename: (node: BinderNode, e: React.MouseEvent) => void;
  onDeleteNode: (nodeId: string) => void;
  onRestoreNode?: (nodeId: string) => void;
  onPermanentlyDeleteNode?: (nodeId: string) => void;
}

export const BinderNodeActions: React.FC<BinderNodeActionsProps> = ({
  node,
  isRoot,
  isInTrash,
  onSmartAdd,
  onStartRename,
  onDeleteNode,
  onRestoreNode,
  onPermanentlyDeleteNode,
}) => {
  const { t } = useTranslation();

  const handleDeleteWithConfirmation = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDeleteNode) return;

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

  if (isInTrash) {
    return (
      <div className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 transition-opacity">
        <MiraTooltip
          title={t("tooltip.restore.title", "Wiederherstellen")}
          description={t("tooltip.restore.description", "Stellt das Dokument an seinem ursprünglichen Ort wieder her.")}
          placement="top"
        >
          <button
            type="button"
            disabled={!onRestoreNode}
            onClick={(e) => {
              e.stopPropagation();
              onRestoreNode?.(node.id);
            }}
            className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={t("tooltip.restore.title", "Wiederherstellen")}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </MiraTooltip>
        <MiraTooltip
          title={t("tooltip.permanentDelete.title", "Endgültig löschen")}
          description={t("tooltip.permanentDelete.description", "Löscht das Dokument unwiderruflich aus dem Projekt.")}
          placement="top"
        >
          <button
            type="button"
            disabled={!onPermanentlyDeleteNode}
            onClick={(e) => {
              e.stopPropagation();
              if (
                window.confirm(
                  t("binder.confirmPermanentDelete", "„{{title}}“ endgültig löschen?", {
                    title: node.title,
                  })
                )
              ) {
                onPermanentlyDeleteNode?.(node.id);
              }
            }}
            className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/60 text-red-500 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={t("tooltip.permanentDelete.title", "Endgültig löschen")}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </MiraTooltip>
      </div>
    );
  }

  return (
    <div className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 transition-opacity">
      {(node.type === "folder" || isRoot) && (
        <MiraTooltip
          title={t("tooltip.addText.title", "Neue Szene anlegen")}
          description={t("tooltip.addText.description", "Fügt ein neues Dokument an aktueller Position im Binder ein.")}
          placement="top"
        >
          <button
            type="button"
            disabled={!onSmartAdd}
            onClick={(e) => {
              e.stopPropagation();
              onSmartAdd(node.id);
            }}
            className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-500 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={t("tooltip.addText.title", "Neue Szene anlegen")}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </MiraTooltip>
      )}
      {!isSystemSectionNode(node) && (
        <>
          <MiraTooltip
            title={t("tooltip.rename.title", "Umbenennen")}
            description={t("tooltip.rename.description", "Titel des Dokuments oder Ordners ändern.")}
            shortcut="F2"
            placement="top"
          >
            <button
              type="button"
              disabled={!onStartRename}
              onClick={(e) => onStartRename(node, e)}
              className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-500 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label={t("tooltip.rename.title", "Umbenennen")}
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </MiraTooltip>
          <MiraTooltip
            title={t("tooltip.delete.title", "In den Papierkorb")}
            description={t("tooltip.delete.description", "Verschiebt das Element in den Papierkorb.")}
            placement="top"
          >
            <button
              type="button"
              disabled={!onDeleteNode}
              onClick={handleDeleteWithConfirmation}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/60 text-red-500 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label={t("tooltip.delete.title", "In den Papierkorb")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </MiraTooltip>
        </>
      )}
    </div>
  );
};
