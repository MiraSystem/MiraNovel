import React from "react";
import { useTranslation } from "react-i18next";
import { Plus, Edit2, X, RotateCcw, Trash2, type LucideIcon } from "lucide-react";
import type { BinderNode } from "../../types/project";
import { isSystemSectionNode } from "../../utils/binderOperations";
import { MiraTooltip } from "../ui/MiraTooltip";

/* ------------------------------------------------------------------ */
/* ActionButton                                                        */
/* ------------------------------------------------------------------ */

type ActionVariant = "neutral" | "danger" | "success";

const VARIANT_CLASSES: Record<ActionVariant, string> = {
  neutral:
    "text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700 focus-visible:ring-primary",
  danger:
    "text-red-500 hover:bg-red-100 dark:hover:bg-red-950/60 focus-visible:ring-red-500",
  success:
    "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 focus-visible:ring-emerald-500",
};

interface ActionButtonProps {
  icon: LucideIcon;
  label: string;
  description: string;
  shortcut?: string;
  variant?: ActionVariant;
  disabled?: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Einheitlicher Icon-Button für Binder-Aktionen.
 * Stoppt die Event-Propagation immer selbst, damit ein Klick auf eine
 * Aktion nie zusätzlich den Node selektiert oder öffnet.
 */
const ActionButton: React.FC<ActionButtonProps> = ({
  icon: Icon,
  label,
  description,
  shortcut,
  variant = "neutral",
  disabled = false,
  onClick,
}) => (
  <MiraTooltip title={label} description={description} shortcut={shortcut} placement="top">
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={`p-1 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-1 disabled:opacity-30 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  </MiraTooltip>
);

/* ------------------------------------------------------------------ */
/* BinderNodeActions                                                   */
/* ------------------------------------------------------------------ */

/**
 * Unsichtbar, bis die Zeile gehovert oder fokussiert wird.
 * pointer-events-none verhindert versehentliche Klicks auf unsichtbare Buttons;
 * Tastaturfokus funktioniert trotzdem.
 */
const CONTAINER_CLASSES = [
  "flex items-center gap-0.5 transition-opacity",
  "opacity-0 pointer-events-none",
  "group-hover:opacity-100 group-hover:pointer-events-auto",
  "group-focus-within:opacity-100 group-focus-within:pointer-events-auto",
  "focus-within:opacity-100 focus-within:pointer-events-auto",
].join(" ");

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

  const isSystemNode = isSystemSectionNode(node);
  const isFolder = node.type === "folder";

  const confirmWithTitle = (key: string, fallback: string) =>
    window.confirm(t(key, fallback, { title: node.title }));

  /* ---------- Handler ---------- */

  const handleMoveToTrash = () => {
    // Zweite Absicherung zusätzlich zum Ausblenden der Buttons.
    if (isSystemNode) return;

    if (
      isFolder &&
      !confirmWithTitle(
        "binder.confirmDeleteFolder",
        "Möchtest du den Ordner „{{title}}“ und alle enthaltenen Elemente in den Papierkorb verschieben?"
      )
    ) {
      return;
    }

    onDeleteNode(node.id);
  };

  const handlePermanentDelete = () => {
    if (isSystemNode || !onPermanentlyDeleteNode) return;

    const confirmed = isFolder
      ? confirmWithTitle(
          "binder.confirmPermanentDeleteFolder",
          "Ordner „{{title}}“ mit allen enthaltenen Elementen endgültig löschen? Das lässt sich nicht rückgängig machen."
        )
      : confirmWithTitle(
          "binder.confirmPermanentDelete",
          "„{{title}}“ endgültig löschen? Das lässt sich nicht rückgängig machen."
        );

    if (confirmed) onPermanentlyDeleteNode(node.id);
  };

  /* ---------- Papierkorb ---------- */

  if (isInTrash) {
    // Der Papierkorb-Root selbst darf weder wiederhergestellt noch gelöscht werden.
    if (isSystemNode) return null;

    return (
      <div className={CONTAINER_CLASSES}>
        <ActionButton
          icon={RotateCcw}
          variant="success"
          label={t("tooltip.restore.title", "Wiederherstellen")}
          description={t(
            "tooltip.restore.description",
            "Stellt das Element an seinem ursprünglichen Ort wieder her."
          )}
          disabled={!onRestoreNode}
          onClick={() => onRestoreNode?.(node.id)}
        />
        <ActionButton
          icon={Trash2}
          variant="danger"
          label={t("tooltip.permanentDelete.title", "Endgültig löschen")}
          description={t(
            "tooltip.permanentDelete.description",
            "Löscht das Element unwiderruflich aus dem Projekt."
          )}
          disabled={!onPermanentlyDeleteNode}
          onClick={handlePermanentDelete}
        />
      </div>
    );
  }

  /* ---------- Normaler Binder ---------- */

  const canAdd = isFolder || isRoot;
  const canEdit = !isSystemNode;

  if (!canAdd && !canEdit) return null;

  return (
    <div className={CONTAINER_CLASSES}>
      {canAdd && (
        <ActionButton
          icon={Plus}
          label={t("tooltip.addDocument.title", "Neues Dokument anlegen")}
          description={t(
            "tooltip.addDocument.description",
            "Fügt ein neues Dokument in diesen Ordner ein."
          )}
          onClick={() => onSmartAdd(node.id)}
        />
      )}

      {canEdit && (
        <>
          <ActionButton
            icon={Edit2}
            shortcut="F2"
            label={t("tooltip.rename.title", "Umbenennen")}
            description={t("tooltip.rename.description", "Titel des Dokuments oder Ordners ändern.")}
            onClick={(e) => onStartRename(node, e)}
          />
          <ActionButton
            icon={X}
            variant="danger"
            label={t("tooltip.delete.title", "In den Papierkorb")}
            description={t("tooltip.delete.description", "Verschiebt das Element in den Papierkorb.")}
            onClick={handleMoveToTrash}
          />
        </>
      )}
    </div>
  );
};
