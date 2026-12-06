import { describe, it, expect } from "vitest";
import { validateBinderStructure, Binder } from "./project";
import { validatePrintSettings } from "./print";
import { DEFAULT_VIEW_MODES } from "./viewMode";

describe("fix7 Data Models & Validations", () => {
  describe("validateBinderStructure", () => {
    it("approves valid binder trees", () => {
      const validBinder: Binder = {
        nodes: [
          { id: "root_ms", parentId: null, order: 1000, type: "folder", title: "Manuskript", includeInCompile: true },
          { id: "chap_1", parentId: "root_ms", order: 1000, type: "folder", title: "Kapitel 1", includeInCompile: true },
          { id: "scene_1", parentId: "chap_1", order: 1000, type: "text", title: "Szene 1", includeInCompile: true },
        ],
      };
      const result = validateBinderStructure(validBinder);
      expect(result.isValid).toBe(true);
      expect(result.issues).toHaveLength(0);
    });

    it("detects duplicate node IDs", () => {
      const duplicateBinder: Binder = {
        nodes: [
          { id: "same_id", parentId: null, order: 1000, type: "folder", title: "A", includeInCompile: true },
          { id: "same_id", parentId: null, order: 2000, type: "folder", title: "B", includeInCompile: true },
        ],
      };
      const result = validateBinderStructure(duplicateBinder);
      expect(result.isValid).toBe(false);
      expect(result.issues.some((i) => i.type === "duplicate_id")).toBe(true);
    });

    it("detects missing parent nodes", () => {
      const brokenParentBinder: Binder = {
        nodes: [
          { id: "child", parentId: "non_existent_parent", order: 1000, type: "text", title: "Kind", includeInCompile: true },
        ],
      };
      const result = validateBinderStructure(brokenParentBinder);
      expect(result.isValid).toBe(false);
      expect(result.issues.some((i) => i.type === "missing_parent")).toBe(true);
    });

    it("detects hierarchy cycles (ancestor cycles)", () => {
      const cyclicBinder: Binder = {
        nodes: [
          { id: "node_a", parentId: "node_b", order: 1000, type: "folder", title: "A", includeInCompile: true },
          { id: "node_b", parentId: "node_a", order: 2000, type: "folder", title: "B", includeInCompile: true },
        ],
      };
      const result = validateBinderStructure(cyclicBinder);
      expect(result.isValid).toBe(false);
      expect(result.issues.some((i) => i.type === "cycle")).toBe(true);
    });
  });

  describe("validatePrintSettings", () => {
    it("clamps extreme font sizes and margins to safe limits", () => {
      const result = validatePrintSettings({
        fontSizePt: 2, // too small
        lineHeight: 5.0, // too big
        marginsMm: { top: 1, bottom: 200, left: -5, right: 100 },
      });
      expect(result.fontSizePt).toBe(6);
      expect(result.lineHeight).toBe(3.0);
      expect(result.marginsMm.top).toBe(5);
      expect(result.marginsMm.bottom).toBe(80);
      expect(result.marginsMm.left).toBe(5);
      expect(result.marginsMm.right).toBe(80);
    });
  });

  describe("DEFAULT_VIEW_MODES", () => {
    it("contains all 8 standard view modes with valid configurations (dashboard integrated into manuscript)", () => {
      expect(DEFAULT_VIEW_MODES).toHaveLength(8);
      const ids = DEFAULT_VIEW_MODES.map((m) => m.id);
      expect(ids).toContain("editor");
      expect(ids).toContain("composite");
      expect(ids).toContain("corkboard");
      expect(ids).toContain("outliner");
      expect(ids).toContain("codex");
      expect(ids).toContain("timeline");
      expect(ids).toContain("intelligence");
      expect(ids).toContain("atlas");
    });
  });
});
