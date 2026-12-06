import { BinderNode, DocumentMeta, Project } from "../../types/project";
import { CodexEntry } from "../../types/codex";
import { getNodeSectionType, isNodeInTrash } from "../../utils/binderOperations";

export interface AdjacentSceneInfo {
  id: string;
  title: string;
  pov?: string;
  setting?: string;
  status?: string;
  statusColor?: string;
  wordCount?: number;
}

export interface SceneNavigationResult {
  orderedManuscriptScenes: BinderNode[];
  currentIndex: number;
  totalScenes: number;
  prevScene: AdjacentSceneInfo | null;
  nextScene: AdjacentSceneInfo | null;
}

/**
 * Durchläuft die hierarchische Binder-Baumstruktur rekursiv nach der echten
 * Binder-Reihenfolge (order-Feld auf jeder Hierarchie-Ebene).
 * Schließt Papierkorb-Inhalte und Ordner aus und liefert die flache Liste aller Manuskript-Szenen.
 */
export function getOrderedManuscriptScenes(nodes: BinderNode[]): BinderNode[] {
  if (!nodes || nodes.length === 0) return [];

  const scenes: BinderNode[] = [];

  function traverse(parentId: string | null) {
    const children = nodes
      .filter((n) => (parentId === null ? !n.parentId : n.parentId === parentId))
      .sort((a, b) => a.order - b.order);

    for (const node of children) {
      if (node.type === "trash" || isNodeInTrash(nodes, node)) {
        continue;
      }

      if (node.type === "text" && getNodeSectionType(nodes, node) === "manuscript") {
        scenes.push(node);
      }

      // Durchsuche Unterknoten (z. B. Ordner, Kapitel)
      traverse(node.id);
    }
  }

  traverse(null);
  return scenes;
}

/**
 * Ermittelt die vorherige und nächste Szene im Verhältnis zur aktiven Szene
 * unter Berücksichtigung der tatsächlichen Binder-Reihenfolge.
 */
export function getAdjacentScenes(
  nodes: BinderNode[],
  activeNodeId: string | null | undefined,
  metas: Record<string, DocumentMeta> = {},
  codexEntries: CodexEntry[] = [],
  project?: Project | null,
  wordCounts: Record<string, number> = {}
): SceneNavigationResult {
  const ordered = getOrderedManuscriptScenes(nodes);
  if (!activeNodeId || ordered.length === 0) {
    return {
      orderedManuscriptScenes: ordered,
      currentIndex: -1,
      totalScenes: ordered.length,
      prevScene: null,
      nextScene: null,
    };
  }

  const currentIndex = ordered.findIndex((n) => n.id === activeNodeId);
  if (currentIndex === -1) {
    return {
      orderedManuscriptScenes: ordered,
      currentIndex: -1,
      totalScenes: ordered.length,
      prevScene: null,
      nextScene: null,
    };
  }

  const characters = codexEntries.filter((c) => c.category === "character");
  const locations = codexEntries.filter((l) => l.category === "location");

  const buildSceneInfo = (node: BinderNode): AdjacentSceneInfo => {
    const meta = metas[node.id];

    // POV-Ermittlung: über ID oder Text-Fallback
    let pov: string | undefined = meta?.pov;
    if (meta?.povCharacterId) {
      const char = characters.find((c) => c.id === meta.povCharacterId);
      if (char) pov = char.name;
    }

    // Schauplatz-Ermittlung
    let setting: string | undefined = meta?.setting;
    if (meta?.settingLocationId) {
      const loc = locations.find((l) => l.id === meta.settingLocationId);
      if (loc) setting = loc.name;
    }

    // Status & Farbmarkierung
    let status = meta?.status;
    let statusColor: string | undefined;

    if (node.statusId && project?.statuses) {
      const st = project.statuses.find((s) => s.id === node.statusId);
      if (st) {
        status = st.name;
        statusColor = st.color;
      }
    }

    const wordCount = wordCounts[node.id];

    return {
      id: node.id,
      title: node.title || "Unbenannte Szene",
      pov,
      setting,
      status,
      statusColor,
      wordCount,
    };
  };

  const prevNode = currentIndex > 0 ? ordered[currentIndex - 1] : null;
  const nextNode = currentIndex < ordered.length - 1 ? ordered[currentIndex + 1] : null;

  return {
    orderedManuscriptScenes: ordered,
    currentIndex,
    totalScenes: ordered.length,
    prevScene: prevNode ? buildSceneInfo(prevNode) : null,
    nextScene: nextNode ? buildSceneInfo(nextNode) : null,
  };
}
