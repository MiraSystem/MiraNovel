import { describe, it, expect } from "vitest";
import { isDescendant, moveNodeInBinder } from "./binderDragDrop";
import { Binder, BinderNode } from "../types/project";

const sampleNodes: BinderNode[] = [
  { id: "root_ms", title: "Manuskript", type: "folder", parentId: null, order: 1000, includeInCompile: true },
  { id: "chap_1", title: "Kapitel 1", type: "folder", parentId: "root_ms", order: 1000, includeInCompile: true },
  { id: "scene_1", title: "Szene 1", type: "text", parentId: "chap_1", order: 1000, includeInCompile: true },
  { id: "scene_2", title: "Szene 2", type: "text", parentId: "chap_1", order: 2000, includeInCompile: true },
  { id: "chap_2", title: "Kapitel 2", type: "folder", parentId: "root_ms", order: 2000, includeInCompile: true },
  { id: "trash", title: "Papierkorb", type: "trash", parentId: null, order: 9000, includeInCompile: false },
];

const sampleBinder: Binder = {
  nodes: sampleNodes,
};

describe("binderDragDrop utilities", () => {
  it("accurately identifies descendant relationships", () => {
    // scene_1 is a descendant of chap_1 and root_ms
    expect(isDescendant(sampleNodes, "scene_1", "chap_1")).toBe(true);
    expect(isDescendant(sampleNodes, "scene_1", "root_ms")).toBe(true);

    // chap_1 is NOT a descendant of scene_1
    expect(isDescendant(sampleNodes, "chap_1", "scene_1")).toBe(false);

    // chap_2 is NOT a descendant of chap_1
    expect(isDescendant(sampleNodes, "chap_2", "chap_1")).toBe(false);
  });

  it("prevents moving an ancestor folder into its own descendant", () => {
    // Attempting to move chap_1 into scene_1 must return the binder untouched
    const result = moveNodeInBinder(sampleBinder, "chap_1", "scene_1", "inside");
    expect(result).toBe(sampleBinder);
    const moved = result.nodes.find((n) => n.id === "chap_1");
    expect(moved?.parentId).toBe("root_ms");
  });

  it("moves a node into another folder cleanly", () => {
    const result = moveNodeInBinder(sampleBinder, "scene_2", "chap_2", "inside");
    const moved = result.nodes.find((n) => n.id === "scene_2");
    expect(moved?.parentId).toBe("chap_2");
  });

  it("moves a node to trash cleanly", () => {
    const result = moveNodeInBinder(sampleBinder, "scene_1", "trash", "inside");
    const moved = result.nodes.find((n) => n.id === "scene_1");
    expect(moved?.parentId).toBe("trash");
    expect(moved?.includeInCompile).toBe(false);
  });
});
