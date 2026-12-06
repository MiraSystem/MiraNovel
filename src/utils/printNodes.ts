import { BinderNode } from "../types/project";
import { PrintScope } from "../types/print";
import { getSortedBinderTree, isNodeInTrash } from "./binderOperations";

/** Führt geladene Dokumente mit dem aktuellen Editorinhalt zusammen. */
export function mergePrintDocs(
  docs: Record<string, string> | undefined,
  activeNodeId: string | null,
  activeBody: string,
): Record<string, string> {
  return { ...(docs ?? {}), ...(activeNodeId ? { [activeNodeId]: activeBody } : {}) };
}

function descendantsOf(sorted: BinderNode[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  sorted.forEach((n) => {
    if (n.parentId && ids.has(n.parentId)) ids.add(n.id);
  });
  return ids;
}

export function collectPrintNodes(
  allNodes: BinderNode[],
  scope: PrintScope,
  activeNodeId: string | null,
  customNodeIds?: Set<string>,
): BinderNode[] {
  const sorted = getSortedBinderTree(allNodes).filter((n) => !isNodeInTrash(allNodes, n));
  const active = allNodes.find((n) => n.id === activeNodeId);

  if (scope === "current_scene") {
    if (!active) return [];
    if (active.type === "text") return [active];
    return sorted.filter((n) => descendantsOf(sorted, active.id).has(n.id));
  }
  if (scope === "current_chapter") {
    if (!active) return [];
    const chapterId = active.type === "folder" ? active.id : active.parentId || active.id;
    if (!allNodes.some((n) => n.id === chapterId)) return [];
    const ids = descendantsOf(sorted, chapterId);
    return sorted.filter((n) => ids.has(n.id));
  }
  if (scope === "custom" && customNodeIds) {
    return sorted.filter((n) => customNodeIds.has(n.id));
  }
  // Ganzes Manuskript: auch Unterelemente eines ausgeschlossenen Ordners bleiben draußen.
  const excluded = new Set<string>();
  sorted.forEach((n) => {
    if (!n.includeInCompile || (n.parentId && excluded.has(n.parentId))) excluded.add(n.id);
  });
  return sorted.filter((n) => !excluded.has(n.id) && n.type !== "trash");
}
