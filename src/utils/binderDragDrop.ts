import { Binder, BinderNode } from "../types/project";
import { isSystemSectionNode } from "./binderOperations";

export type DropPosition = "before" | "after" | "inside";

export const isDescendant = (
  nodes: BinderNode[],
  childId: string,
  ancestorId: string
): boolean => {
  let curr = nodes.find((n) => n.id === childId);
  while (curr?.parentId) {
    if (curr.parentId === ancestorId) return true;
    curr = nodes.find((n) => n.id === curr?.parentId);
  }
  return false;
};

export const moveNodeInBinder = (
  binder: Binder,
  sourceId: string,
  targetId: string,
  position: DropPosition
): Binder => {
  if (sourceId === targetId) return binder;
  const nodes = [...binder.nodes];
  const sourceIndex = nodes.findIndex((n) => n.id === sourceId);
  const target = nodes.find((n) => n.id === targetId);
  if (sourceIndex === -1 || !target) return binder;

  const sourceNode = nodes[sourceIndex];

  // System-Hauptsektionen (Manuskript, Recherche, Papierkorb etc.) dürfen niemals verschoben werden
  if (isSystemSectionNode(sourceNode)) return binder;

  // Vor oder nach einem Wurzelordner (ohne parentId) darf nicht gedroppt werden (nur "inside")
  if (!target.parentId && position !== "inside") return binder;

  // Verhindert das Ziehen eines Ordners in einen seiner eigenen Unterordner (Zyklusschutz)
  if (isDescendant(nodes, targetId, sourceId)) return binder;

  const source = { ...sourceNode };

  const isUnderManuscript = (parentId: string | null): boolean => {
    let curr = nodes.find((n) => n.id === parentId);
    while (curr) {
      if (!curr.parentId && (/manuskript|manuscript|buch|novel|entwurf/i.test(curr.title) || curr.id === "n_ms")) {
        return true;
      }
      curr = nodes.find((n) => n.id === curr?.parentId);
    }
    return false;
  };

  if (target.type === "trash") {
    source.parentId = target.id;
    source.originalParentId = sourceNode.parentId;
    source.originalIncludeInCompile = sourceNode.includeInCompile;
    source.deletedAt = new Date().toISOString();
    source.includeInCompile = false;
    nodes[sourceIndex] = source;
    return { ...binder, nodes };
  }

  if (position === "inside") {
    source.parentId = target.id;
    source.includeInCompile = target.id === "n_ms" || isUnderManuscript(target.id);
    const siblings = nodes.filter((n) => n.parentId === target.id && n.id !== sourceId);
    const maxOrder = siblings.reduce((max, s) => Math.max(max, s.order), 0);
    source.order = maxOrder + 1000;
    nodes[sourceIndex] = source;
    return { ...binder, nodes };
  }

  // "before" oder "after"
  const newParentId = target.parentId;
  source.parentId = newParentId;
  source.includeInCompile = target.includeInCompile;

  const siblings = nodes
    .filter((n) => n.parentId === newParentId && n.id !== sourceId)
    .sort((a, b) => a.order - b.order);

  const targetIdx = siblings.findIndex((s) => s.id === targetId);
  const insertIdx = position === "before" ? targetIdx : targetIdx + 1;
  siblings.splice(insertIdx, 0, source);

  const orderMap = new Map<string, number>();
  siblings.forEach((s, idx) => {
    orderMap.set(s.id, (idx + 1) * 1000);
  });

  const updatedNodes = nodes.map((n) => {
    if (orderMap.has(n.id)) {
      return {
        ...n,
        order: orderMap.get(n.id)!,
        parentId: n.id === sourceId ? newParentId : n.parentId,
        includeInCompile: n.id === sourceId ? target.includeInCompile : n.includeInCompile,
      };
    }
    return n;
  });

  return { ...binder, nodes: updatedNodes };
};
