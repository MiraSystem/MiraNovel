import { Binder, BinderNode, NodeType } from "../types/project";

export const generateNodeId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return "01JF" + crypto.randomUUID().replace(/-/g, "").substring(0, 8).toUpperCase();
  }
  const rand = Math.floor(Math.random() * 0xfffffffff).toString(36).toUpperCase();
  return "01JF" + rand.padStart(8, "0").substring(0, 8);
};

export const createNode = (
  type: NodeType,
  title: string,
  parentId?: string | null,
  includeInCompile = false,
  icon?: string
): BinderNode => ({
  id: generateNodeId(),
  parentId: parentId || null,
  order: Date.now(),
  type,
  title,
  icon,
  includeInCompile,
});

export const appendNodeToBinder = (binder: Binder, node: BinderNode): Binder => ({
  ...binder,
  nodes: [...binder.nodes, node],
});

export const CHAPTER_ICON = "book-open";
export const SCENE_ICON = "file-text";

const MANUSCRIPT_ROOT_PATTERN = /manuskript|manuscript|buch|novel|entwurf/i;

export const getManuscriptRootId = (nodes: BinderNode[]): string | null => {
  const manuscript = nodes.find(
    (n) => !n.parentId && n.type === "folder" && MANUSCRIPT_ROOT_PATTERN.test(n.title || "")
  );
  if (manuscript) return manuscript.id;
  const fallback = nodes.find((n) => !n.parentId && n.type === "folder" && !isSystemSectionNode(n));
  return fallback ? fallback.id : null;
};

/**
 * Prüft, ob ein BinderNode der Manuskript-Hauptordner (Wurzelordner) ist.
 */
export const isManuscriptRootNode = (
  nodes: BinderNode[],
  node: BinderNode | null | undefined
): boolean => {
  if (!node || node.parentId !== null) return false;
  if (node.id === "n_ms" || node.id === "n_manuscript") return true;
  const rootId = getManuscriptRootId(nodes);
  if (rootId && node.id === rootId) return true;
  return node.type === "folder" && MANUSCRIPT_ROOT_PATTERN.test(node.title || "");
};

// Kapitel = Ordner direkt unter dem Manuskript-Wurzelordner.
// Textknoten direkt unter dem Manuskript stammen aus aelteren Projekten,
// in denen Kapitel noch Textknoten waren.
export const isChapterNode = (nodes: BinderNode[], node: BinderNode | null | undefined): boolean => {
  if (!node || !node.parentId) return false;
  if (node.type !== "folder" && node.type !== "text") return false;
  const rootId = getManuscriptRootId(nodes);
  return !!rootId && node.parentId === rootId;
};

// Szene = Textknoten innerhalb eines Kapitels
export const isSceneNode = (nodes: BinderNode[], node: BinderNode | null | undefined): boolean => {
  if (!node || node.type !== "text" || !node.parentId) return false;
  const parent = nodes.find((n) => n.id === node.parentId);
  return !!parent && isChapterNode(nodes, parent);
};

// Fortlaufende Nummer: hoechste vergebene Nummer + 1 (verhindert Doppelungen nach Loeschungen)
export const nextSequentialNumber = (
  nodes: BinderNode[],
  parentId: string | null,
  prefix: string
): number => {
  const pattern = new RegExp(`^${prefix}\\s+(\\d+)`, "i");
  let max = 0;
  let numbered = 0;
  for (const node of nodes) {
    if (node.parentId !== parentId) continue;
    const match = pattern.exec((node.title || "").trim());
    if (!match) continue;
    const value = parseInt(match[1], 10);
    if (Number.isFinite(value)) {
      max = Math.max(max, value);
      numbered += 1;
    }
  }
  return max > 0 ? max + 1 : numbered + 1;
};

export const isSystemSectionNode = (node: BinderNode | null | undefined): boolean => {
  if (!node || node.parentId) return false;
  const lt = (node.title || "").toLowerCase();
  return (
    node.type === "trash" ||
    node.id === "n_trash" ||
    node.id === "n_ms" ||
    node.id === "n_chars" ||
    node.id === "n_world" ||
    node.id === "n_res" ||
    node.id === "n_research" ||
    node.type === "research" ||
    /manuskript|manuscript|papierkorb|trash|figur|charakt|character|welt|schauplatz|world|recherche|notiz|research/i.test(
      lt
    )
  );
};

export const renameNodeInBinder = (binder: Binder, nodeId: string, newTitle: string): Binder => {
  const target = binder.nodes.find((n) => n.id === nodeId);
  if (isSystemSectionNode(target)) return binder;
  return { ...binder, nodes: binder.nodes.map((n) => (n.id === nodeId ? { ...n, title: newTitle } : n)) };
};

export const moveNodeToTrashInBinder = (binder: Binder, nodeId: string): Binder => {
  const target = binder.nodes.find((n) => n.id === nodeId);
  if (isSystemSectionNode(target)) return binder;
  const trashNode = binder.nodes.find((n) => n.type === "trash");
  const now = new Date().toISOString();
  return {
    ...binder,
    nodes: binder.nodes.map((n) =>
      n.id === nodeId
        ? {
            ...n,
            originalParentId: n.parentId,
            originalIncludeInCompile: n.includeInCompile,
            parentId: trashNode ? trashNode.id : null,
            deletedAt: now,
            includeInCompile: false,
          }
        : n
    ),
  };
};

export const restoreNodeFromTrash = (binder: Binder, nodeId: string): Binder => {
  const node = binder.nodes.find((n) => n.id === nodeId);
  if (!node) return binder;
  const msNode = binder.nodes.find(
    (n) => !n.parentId && (/manuskript|manuscript|buch|novel|entwurf/i.test(n.title) || n.id === "n_ms")
  );
  const targetParent =
    node.originalParentId && binder.nodes.some((n) => n.id === node.originalParentId && n.type !== "trash")
      ? node.originalParentId
      : (msNode ? msNode.id : null);

  const restoredIds = new Set<string>();
  const collectChildren = (id: string) => {
    restoredIds.add(id);
    binder.nodes.filter((n) => n.parentId === id).forEach((c) => collectChildren(c.id));
  };
  collectChildren(nodeId);

  return {
    ...binder,
    nodes: binder.nodes.map((n) => {
      if (n.id === nodeId) {
        const origCompile =
          typeof n.originalIncludeInCompile === "boolean" ? n.originalIncludeInCompile : n.type === "text";
        return {
          ...n,
          parentId: targetParent,
          deletedAt: undefined,
          originalParentId: undefined,
          originalIncludeInCompile: undefined,
          includeInCompile: origCompile,
        };
      }
      if (restoredIds.has(n.id)) {
        const origCompile =
          typeof n.originalIncludeInCompile === "boolean" ? n.originalIncludeInCompile : n.type === "text";
        return {
          ...n,
          deletedAt: undefined,
          originalParentId: undefined,
          originalIncludeInCompile: undefined,
          includeInCompile: origCompile,
        };
      }
      return n;
    }),
  };
};

export const permanentlyDeleteNode = (binder: Binder, nodeId: string): Binder => {
  const target = binder.nodes.find((n) => n.id === nodeId);
  if (isSystemSectionNode(target)) return binder;
  const idsToDelete = new Set<string>();
  const collect = (id: string) => {
    idsToDelete.add(id);
    binder.nodes.filter((n) => n.parentId === id).forEach((c) => collect(c.id));
  };
  collect(nodeId);
  return { ...binder, nodes: binder.nodes.filter((n) => !idsToDelete.has(n.id)) };
};

export const emptyTrashInBinder = (binder: Binder): Binder => {
  const trashNode = binder.nodes.find((n) => n.type === "trash");
  if (!trashNode) return binder;
  const idsToDelete = new Set<string>();
  const collect = (parentId: string) => {
    binder.nodes.filter((n) => n.parentId === parentId).forEach((c) => {
      idsToDelete.add(c.id);
      collect(c.id);
    });
  };
  collect(trashNode.id);
  return {
    ...binder,
    nodes: binder.nodes.filter((n) => !idsToDelete.has(n.id)),
  };
};

export const isNodeInTrash = (nodes: BinderNode[], node: BinderNode | null): boolean => {
  if (!node) return false;
  if (node.type === "trash") return true;
  let curr: BinderNode | undefined = node;
  while (curr?.parentId) {
    const parent: BinderNode | undefined = nodes.find((n) => n.id === curr!.parentId);
    if (!parent) break;
    if (parent.type === "trash") return true;
    curr = parent;
  }
  return false;
};

export const updateNodeInBinder = (
  binder: Binder,
  nodeId: string,
  updatedFields: Partial<BinderNode>
): Binder => {
  const target = binder.nodes.find((n) => n.id === nodeId);
  if (target && isSystemSectionNode(target)) {
    // Systemsektionen vor Überschreiben kritischer Hierarchiefelder schützen
    const safeUpdates = { ...updatedFields };
    delete safeUpdates.parentId;
    delete safeUpdates.deletedAt;
    delete safeUpdates.originalParentId;
    delete safeUpdates.originalIncludeInCompile;
    if (!target.parentId) {
      delete safeUpdates.title;
      delete safeUpdates.type;
    }
    return {
      ...binder,
      nodes: binder.nodes.map((n) => (n.id === nodeId ? { ...n, ...safeUpdates } : n)),
    };
  }
  return {
    ...binder,
    nodes: binder.nodes.map((n) => (n.id === nodeId ? { ...n, ...updatedFields } : n)),
  };
};

export const getNodeLevel = (nodes: BinderNode[], node: BinderNode): number => {
  let level = 0;
  let curr = node;
  while (curr.parentId) {
    level++;
    const parent = nodes.find((n) => n.id === curr.parentId);
    if (!parent) break;
    curr = parent;
  }
  return level;
};

export const ensureStandardSections = (binder: Binder): Binder => {
  let updated = { ...binder, nodes: [...binder.nodes] };
  const hasMs = updated.nodes.some(
    (n) => !n.parentId && (n.id === "n_ms" || /manuskript|manuscript|buch|novel|entwurf/i.test(n.title))
  );
  if (!hasMs) {
    updated.nodes.unshift({
      id: "n_ms",
      parentId: null,
      order: 0,
      type: "folder",
      title: "Manuskript",
      icon: "book",
      includeInCompile: true,
    });
  }
  const hasChars = updated.nodes.some(
    (n) => !n.parentId && (n.id === "n_chars" || /figur|charakt|character/i.test(n.title))
  );
  if (!hasChars) {
    updated.nodes.push({
      id: "n_chars",
      parentId: null,
      order: 1000,
      type: "folder",
      title: "Figuren & Charaktere",
      icon: "users",
      includeInCompile: false,
    });
  }
  const hasWorld = updated.nodes.some(
    (n) => !n.parentId && (n.id === "n_world" || /welt|schauplatz|world/i.test(n.title))
  );
  if (!hasWorld) {
    updated.nodes.push({
      id: "n_world",
      parentId: null,
      order: 2000,
      type: "folder",
      title: "Weltenbau & Schauplätze",
      icon: "globe",
      includeInCompile: false,
    });
  }
  const hasRes = updated.nodes.some(
    (n) => !n.parentId && (n.id === "n_res" || n.id === "n_research" || /recherche|notiz|research/i.test(n.title))
  );
  if (!hasRes) {
    updated.nodes.push({
      id: "n_res",
      parentId: null,
      order: 3000,
      type: "folder",
      title: "Recherche & Notizen",
      icon: "library",
      includeInCompile: false,
    });
  }
  const hasTrash = updated.nodes.some((n) => !n.parentId && (n.type === "trash" || n.id === "n_trash"));
  if (!hasTrash) {
    updated.nodes.push({
      id: "n_trash",
      parentId: null,
      order: 9999,
      type: "trash",
      title: "Papierkorb",
      icon: "trash-2",
      includeInCompile: false,
    });
  }
  return updated;
};

export const getSortedBinderTree = (nodes: BinderNode[]): BinderNode[] => {
  const result: BinderNode[] = [];
  const build = (parentId: string | null) => {
    const children = nodes
      .filter((n) => (parentId === null ? !n.parentId : n.parentId === parentId))
      .sort((a, b) => a.order - b.order);
    for (const child of children) {
      result.push(child);
      build(child.id);
    }
  };
  build(null);
  return result;
};


export const smartAddNode = (
  binder: Binder,
  activeNodeId: string | null
): { binder: Binder; newNode: BinderNode } => {
  const nodes = binder.nodes;
  let active = nodes.find((n) => n.id === activeNodeId) || null;
  const ms =
    nodes.find((n) => !n.parentId && (/manuskript/i.test(n.title) || n.id === "n_ms")) ||
    nodes[0];
  if (!active) active = ms;

  let root = active;
  while (root.parentId) {
    const p = nodes.find((n) => n.id === root.parentId);
    if (!p) break;
    root = p;
  }

  const rt = (root.title || "").toLowerCase();
  let newNode: BinderNode;

  if (rt.includes("manuskript") || root.id === "n_ms") {
    if (active.id === root.id) {
      const chapters = nodes.filter((n) => n.parentId === root.id);
      const maxOrder = chapters.reduce((max, n) => Math.max(max, n.order), 0);
      const number = nextSequentialNumber(nodes, root.id, "Kapitel");
      newNode = createNode("folder", `Kapitel ${number}`, root.id, true, CHAPTER_ICON);
      newNode.order = maxOrder + 1000;
    } else if (active.type === "folder") {
      const scenes = nodes.filter((n) => n.parentId === active.id && n.type === "text");
      const maxOrder = scenes.reduce((max, n) => Math.max(max, n.order), 0);
      const number = nextSequentialNumber(nodes, active.id, "Szene");
      newNode = createNode("text", `Szene ${number}`, active.id, true, SCENE_ICON);
      newNode.order = maxOrder + 1000;
    } else {
      const parentId = active.parentId || root.id;
      const number = nextSequentialNumber(nodes, parentId, "Szene");
      newNode = createNode("text", `Szene ${number}`, parentId, true, SCENE_ICON);
      newNode.order = (active.order || 0) + 100;
    }
  } else if (/figur|charakt/i.test(rt)) {
    const parentId = active.type === "folder" ? active.id : active.parentId || root.id;
    const items = nodes.filter((n) => n.parentId === parentId);
    newNode = createNode("text", `Neue Figur ${items.length + 1}`, parentId, false, "user");
  } else if (/welt|schauplatz/i.test(rt)) {
    const parentId = active.type === "folder" ? active.id : active.parentId || root.id;
    const items = nodes.filter((n) => n.parentId === parentId);
    newNode = createNode("text", `Neuer Schauplatz ${items.length + 1}`, parentId, false, "map-pin");
  } else if (/recherche|notiz/i.test(rt) || root.type === "research") {
    const parentId = active.type === "folder" ? active.id : active.parentId || root.id;
    const items = nodes.filter((n) => n.parentId === parentId);
    newNode = createNode("text", `Neue Recherche ${items.length + 1}`, parentId, false, "library");
  } else {
    newNode = createNode("text", "Neuer Text", root.id, false, "file-text");
  }

  return { binder: appendNodeToBinder(binder, newNode), newNode };
};

export type BinderSectionType = "manuscript" | "characters" | "world" | "research" | "trash";

export const getNodeSectionType = (nodes: BinderNode[], node: BinderNode | null): BinderSectionType => {
  if (!node) return "manuscript";
  let curr = node;
  while (curr.parentId) {
    const parent = nodes.find((n) => n.id === curr.parentId);
    if (!parent) break;
    curr = parent;
  }
  const t = (curr.title || "").toLowerCase();
  if (curr.type === "trash" || curr.id === "n_trash" || t.includes("papierkorb") || t.includes("trash"))
    return "trash";
  if (curr.id === "n_ms" || /manuskript|manuscript/i.test(t)) return "manuscript";
  if (curr.id === "n_chars" || /figur|charakt|character/i.test(t)) return "characters";
  if (curr.id === "n_world" || /welt|schauplatz|world/i.test(t)) return "world";
  if (
    curr.id === "n_res" ||
    curr.id === "n_research" ||
    curr.type === "research" ||
    /recherche|notiz|research/i.test(t)
  )
    return "research";
  return "manuscript";
};
