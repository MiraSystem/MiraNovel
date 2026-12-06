import { describe, it, expect } from "vitest";
import {
  renameNodeInBinder,
  moveNodeToTrashInBinder,
  permanentlyDeleteNode,
  restoreNodeFromTrash,
  updateNodeInBinder,
  isSystemSectionNode,
  isManuscriptRootNode,
} from "./binderOperations";
import { moveNodeInBinder } from "./binderDragDrop";
import { Binder, BinderNode } from "../types/project";

describe("System Sections Protection (Manuscript, Characters, World, Research, Trash)", () => {
  const initialNodes: BinderNode[] = [
    { id: "n_ms", parentId: null, order: 100, type: "folder", title: "Manuskript", includeInCompile: true },
    { id: "n_chars", parentId: null, order: 200, type: "folder", title: "Figuren & Charaktere", includeInCompile: false },
    { id: "n_world", parentId: null, order: 300, type: "folder", title: "Weltenbau & Schauplätze", includeInCompile: false },
    { id: "n_res", parentId: null, order: 400, type: "folder", title: "Recherche & Notizen", includeInCompile: false },
    { id: "n_trash", parentId: null, order: 999, type: "trash", title: "Papierkorb", includeInCompile: false },
    { id: "n_c1", parentId: "n_ms", order: 1000, type: "folder", title: "Kapitel 1", includeInCompile: true },
    { id: "n_s1", parentId: "n_c1", order: 2000, type: "text", title: "Szene 1", includeInCompile: true },
    { id: "n_s2_draft", parentId: "n_c1", order: 3000, type: "text", title: "Szene 2 (Entwurf)", includeInCompile: false },
  ];

  const binder: Binder = { nodes: initialNodes };

  it("identifies all 5 system root sections as protected", () => {
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_ms"))).toBe(true);
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_chars"))).toBe(true);
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_world"))).toBe(true);
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_res"))).toBe(true);
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_trash"))).toBe(true);

    // Regular chapter and scene are not protected
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_c1"))).toBe(false);
    expect(isSystemSectionNode(binder.nodes.find((n) => n.id === "n_s1"))).toBe(false);
  });

  it("does not classify nested folders in system sections as system root sections", () => {
    const subFolder: BinderNode = {
      id: "sub_res",
      parentId: "n_res",
      order: 100,
      type: "folder",
      title: "Notizen & Recherche",
      includeInCompile: false,
    };
    expect(isSystemSectionNode(subFolder)).toBe(false);
  });

  it("prevents renaming of any system root section", () => {
    const afterRenameMs = renameNodeInBinder(binder, "n_ms", "Mein Neuer Roman");
    expect(afterRenameMs.nodes.find((n) => n.id === "n_ms")?.title).toBe("Manuskript");

    const afterRenameChars = renameNodeInBinder(binder, "n_chars", "Akteure");
    expect(afterRenameChars.nodes.find((n) => n.id === "n_chars")?.title).toBe("Figuren & Charaktere");

    const afterRenameWorld = renameNodeInBinder(binder, "n_world", "Universum");
    expect(afterRenameWorld.nodes.find((n) => n.id === "n_world")?.title).toBe("Weltenbau & Schauplätze");

    const afterRenameRes = renameNodeInBinder(binder, "n_res", "Notizen");
    expect(afterRenameRes.nodes.find((n) => n.id === "n_res")?.title).toBe("Recherche & Notizen");

    const afterRenameTrash = renameNodeInBinder(binder, "n_trash", "Abfall");
    expect(afterRenameTrash.nodes.find((n) => n.id === "n_trash")?.title).toBe("Papierkorb");

    // Regular scene CAN be renamed
    const afterRenameScene = renameNodeInBinder(binder, "n_s1", "Prolog am Hafen");
    expect(afterRenameScene.nodes.find((n) => n.id === "n_s1")?.title).toBe("Prolog am Hafen");
  });

  it("prevents moving any system root section to trash", () => {
    const afterDeleteMs = moveNodeToTrashInBinder(binder, "n_ms");
    expect(afterDeleteMs.nodes.find((n) => n.id === "n_ms")?.parentId).toBeNull();
    expect(afterDeleteMs.nodes.find((n) => n.id === "n_ms")?.deletedAt).toBeUndefined();

    const afterDeleteChars = moveNodeToTrashInBinder(binder, "n_chars");
    expect(afterDeleteChars.nodes.find((n) => n.id === "n_chars")?.parentId).toBeNull();

    const afterDeleteWorld = moveNodeToTrashInBinder(binder, "n_world");
    expect(afterDeleteWorld.nodes.find((n) => n.id === "n_world")?.parentId).toBeNull();

    const afterDeleteRes = moveNodeToTrashInBinder(binder, "n_res");
    expect(afterDeleteRes.nodes.find((n) => n.id === "n_res")?.parentId).toBeNull();

    // Regular scene CAN be moved to trash
    const afterDeleteScene = moveNodeToTrashInBinder(binder, "n_s1");
    expect(afterDeleteScene.nodes.find((n) => n.id === "n_s1")?.parentId).toBe("n_trash");
    expect(afterDeleteScene.nodes.find((n) => n.id === "n_s1")?.deletedAt).toBeDefined();
    expect(afterDeleteScene.nodes.find((n) => n.id === "n_s1")?.originalParentId).toBe("n_c1");
    expect(afterDeleteScene.nodes.find((n) => n.id === "n_s1")?.originalIncludeInCompile).toBe(true);
  });

  it("prevents permanent deletion of any system root section", () => {
    const afterPermMs = permanentlyDeleteNode(binder, "n_ms");
    expect(afterPermMs.nodes.some((n) => n.id === "n_ms")).toBe(true);

    const afterPermChars = permanentlyDeleteNode(binder, "n_chars");
    expect(afterPermChars.nodes.some((n) => n.id === "n_chars")).toBe(true);

    const afterPermWorld = permanentlyDeleteNode(binder, "n_world");
    expect(afterPermWorld.nodes.some((n) => n.id === "n_world")).toBe(true);

    const afterPermRes = permanentlyDeleteNode(binder, "n_res");
    expect(afterPermRes.nodes.some((n) => n.id === "n_res")).toBe(true);

    // Regular scene CAN be permanently deleted
    const afterPermScene = permanentlyDeleteNode(binder, "n_s1");
    expect(afterPermScene.nodes.some((n) => n.id === "n_s1")).toBe(false);
  });

  it("prevents moving system root sections via drag-and-drop", () => {
    // Cannot move manuscript inside characters
    const res1 = moveNodeInBinder(binder, "n_ms", "n_chars", "inside");
    expect(res1.nodes.find((n) => n.id === "n_ms")?.parentId).toBeNull();

    // Cannot move trash inside manuscript
    const res2 = moveNodeInBinder(binder, "n_trash", "n_ms", "inside");
    expect(res2.nodes.find((n) => n.id === "n_trash")?.parentId).toBeNull();
  });

  it("prevents dropping nodes before or after root sections", () => {
    const resBefore = moveNodeInBinder(binder, "n_c1", "n_ms", "before");
    expect(resBefore).toBe(binder);

    const resAfter = moveNodeInBinder(binder, "n_c1", "n_chars", "after");
    expect(resAfter).toBe(binder);
  });

  it("prevents circular hierarchy when dragging an ancestor into its child", () => {
    const resCycle = moveNodeInBinder(binder, "n_c1", "n_s1", "inside");
    expect(resCycle).toBe(binder);
  });

  it("protects system root sections against direct updateNodeInBinder mutations", () => {
    const updated = updateNodeInBinder(binder, "n_ms", {
      parentId: "n_trash",
      title: "Hacked Manuskript",
      type: "text",
      deletedAt: new Date().toISOString(),
    });

    const ms = updated.nodes.find((n) => n.id === "n_ms")!;
    expect(ms.parentId).toBeNull();
    expect(ms.title).toBe("Manuskript");
    expect(ms.type).toBe("folder");
    expect(ms.deletedAt).toBeUndefined();

    // Regular node CAN be updated
    const updatedRegular = updateNodeInBinder(binder, "n_s1", {
      title: "Neue Szene 1",
      includeInCompile: false,
    });
    const s1 = updatedRegular.nodes.find((n) => n.id === "n_s1")!;
    expect(s1.title).toBe("Neue Szene 1");
    expect(s1.includeInCompile).toBe(false);
  });

  it("preserves original includeInCompile status across trash and restore", () => {
    // Trashing n_s2_draft (which had includeInCompile: false)
    const trashed = moveNodeToTrashInBinder(binder, "n_s2_draft");
    const trashedNode = trashed.nodes.find((n) => n.id === "n_s2_draft")!;
    expect(trashedNode.includeInCompile).toBe(false);
    expect(trashedNode.originalIncludeInCompile).toBe(false);

    // Restoring n_s2_draft
    const restored = restoreNodeFromTrash(trashed, "n_s2_draft");
    const restoredNode = restored.nodes.find((n) => n.id === "n_s2_draft")!;
    expect(restoredNode.includeInCompile).toBe(false);
    expect(restoredNode.parentId).toBe("n_c1");

    // Trashing and restoring n_s1 (which had includeInCompile: true)
    const trashedS1 = moveNodeToTrashInBinder(binder, "n_s1");
    expect(trashedS1.nodes.find((n) => n.id === "n_s1")?.includeInCompile).toBe(false);
    expect(trashedS1.nodes.find((n) => n.id === "n_s1")?.originalIncludeInCompile).toBe(true);

    const restoredS1 = restoreNodeFromTrash(trashedS1, "n_s1");
    expect(restoredS1.nodes.find((n) => n.id === "n_s1")?.includeInCompile).toBe(true);
    expect(restoredS1.nodes.find((n) => n.id === "n_s1")?.parentId).toBe("n_c1");
  });

  it("restores to manuscript root if original parent was permanently deleted", () => {
    const trashed = moveNodeToTrashInBinder(binder, "n_s1");
    // Simulate permanent deletion of chapter n_c1
    const binderWithoutC1: Binder = {
      nodes: trashed.nodes.filter((n) => n.id !== "n_c1"),
    };
    const restored = restoreNodeFromTrash(binderWithoutC1, "n_s1");
    const s1 = restored.nodes.find((n) => n.id === "n_s1")!;
    expect(s1.parentId).toBe("n_ms");
    expect(s1.deletedAt).toBeUndefined();
  });

  describe("isManuscriptRootNode", () => {
    it("correctly identifies the manuscript root folder", () => {
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_ms"))).toBe(true);
      expect(isManuscriptRootNode(binder.nodes, { id: "n_manuscript", parentId: null, order: 0, type: "folder", title: "Manuskript", includeInCompile: true })).toBe(true);
      expect(isManuscriptRootNode(binder.nodes, { id: "custom_root", parentId: null, order: 0, type: "folder", title: "Mein Roman-Manuskript", includeInCompile: true })).toBe(true);
    });

    it("returns false for non-manuscript nodes or child nodes", () => {
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_c1"))).toBe(false); // chapter folder
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_s1"))).toBe(false); // scene text
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_chars"))).toBe(false); // characters folder
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_world"))).toBe(false); // world folder
      expect(isManuscriptRootNode(binder.nodes, binder.nodes.find((n) => n.id === "n_trash"))).toBe(false); // trash
      expect(isManuscriptRootNode(binder.nodes, null)).toBe(false);
      expect(isManuscriptRootNode(binder.nodes, undefined)).toBe(false);
    });
  });
});
