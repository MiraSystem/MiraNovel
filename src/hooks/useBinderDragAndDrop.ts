import { useState, useCallback } from "react";
import { BinderNode } from "../types/project";
import { DropPosition, isDescendant } from "../utils/binderDragDrop";

interface UseBinderDragAndDropProps {
  onMoveNode: (sourceId: string, targetId: string, position: DropPosition) => void;
  nodes?: BinderNode[];
}

export const useBinderDragAndDrop = ({ onMoveNode, nodes }: UseBinderDragAndDropProps) => {
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOverTargetId, setDragOverTargetId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, node: BinderNode) => {
    // Wurzelordner (z.B. Manuskript, Recherche, Papierkorb) dürfen nicht verschoben werden
    if (!node.parentId) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData("text/plain", node.id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedNodeId(node.id);
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, targetNode: BinderNode) => {
      e.preventDefault();
      e.stopPropagation();

      // Nicht auf sich selbst ziehen
      if (!draggedNodeId || draggedNodeId === targetNode.id) {
        e.dataTransfer.dropEffect = "none";
        return;
      }

      // Ungültige Bewegung verhindern: Ein Ordner darf nicht in seinen eigenen Unterordner verschoben werden
      if (nodes && isDescendant(nodes, targetNode.id, draggedNodeId)) {
        e.dataTransfer.dropEffect = "none";
        return;
      }

      e.dataTransfer.dropEffect = "move";

      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      const height = rect.height;

      let pos: DropPosition;

      // Spezialfall Papierkorb oder Wurzelordner: Immer "inside"
      if (targetNode.type === "trash" || !targetNode.parentId) {
        pos = "inside";
      } else if (targetNode.type === "folder") {
        if (offsetY < height * 0.25) {
          pos = "before";
        } else if (offsetY > height * 0.75) {
          pos = "after";
        } else {
          pos = "inside";
        }
      } else {
        // Text-Dokumente: nur davor oder danach
        pos = offsetY < height * 0.5 ? "before" : "after";
      }

      setDragOverTargetId(targetNode.id);
      setDropPosition(pos);
    },
    [draggedNodeId, nodes]
  );

  const handleDragLeave = useCallback(
    (e: React.DragEvent, targetId: string) => {
      e.stopPropagation();

      // Verhindert Flackern: Prüfen, ob der Zeiger wirklich das Ziel-Element verlassen hat
      // und nicht nur über ein inneres Kind-Element (Icon, Text, Chevron) fährt.
      const currentTarget = e.currentTarget as HTMLElement | null;
      const relatedTarget = e.relatedTarget as Node | null;
      if (currentTarget && relatedTarget && currentTarget.contains(relatedTarget)) {
        return;
      }

      if (dragOverTargetId === targetId) {
        setDragOverTargetId(null);
        setDropPosition(null);
      }
    },
    [dragOverTargetId]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, targetNode: BinderNode) => {
      e.preventDefault();
      e.stopPropagation();

      if (
        draggedNodeId &&
        dropPosition &&
        draggedNodeId !== targetNode.id &&
        !(nodes && isDescendant(nodes, targetNode.id, draggedNodeId))
      ) {
        onMoveNode(draggedNodeId, targetNode.id, dropPosition);
      }

      setDraggedNodeId(null);
      setDragOverTargetId(null);
      setDropPosition(null);
    },
    [draggedNodeId, dropPosition, nodes, onMoveNode]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedNodeId(null);
    setDragOverTargetId(null);
    setDropPosition(null);
  }, []);

  return {
    draggedNodeId,
    dragOverTargetId,
    dropPosition,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
  };
};
