import { describe, it, expect } from "vitest";
import { isSystemSectionNode } from "../../utils/binderOperations";
import { BinderNode } from "../../types/project";

describe("BinderNodeActions Protection", () => {
  it("recognizes system section root nodes to protect them from deletion", () => {
    const manuscriptRoot: BinderNode = {
      id: "n_manuscript",
      parentId: null,
      title: "Manuskript",
      type: "folder",
      order: 0,
      includeInCompile: true,
    };
    expect(isSystemSectionNode(manuscriptRoot)).toBe(true);

    const charactersRoot: BinderNode = {
      id: "n_chars",
      parentId: null,
      title: "Figuren",
      type: "folder",
      order: 1,
      includeInCompile: false,
    };
    expect(isSystemSectionNode(charactersRoot)).toBe(true);

    const customFolder: BinderNode = {
      id: "folder_1",
      title: "Kapitel 1",
      type: "folder",
      parentId: "n_manuscript",
      order: 0,
      includeInCompile: true,
    };
    expect(isSystemSectionNode(customFolder)).toBe(false);

    const customScene: BinderNode = {
      id: "scene_1",
      title: "Szene 1",
      type: "text",
      parentId: "folder_1",
      order: 0,
      includeInCompile: true,
    };
    expect(isSystemSectionNode(customScene)).toBe(false);
  });
});
