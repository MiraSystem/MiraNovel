import { describe, it, expect } from "vitest";
import {
  getPrintPresetSettings,
  interpolatePlaceholders,
  getSceneBreakHtml,
  collectPrintNodes,
  generatePrintPages,
  mergePrintDocs,
  estimatePageWordCapacity,
  PAGE_DIMENSIONS_MM,
} from "./printEngine";
import { BinderNode, Project } from "../types/project";
import { DEFAULT_PRINT_SETTINGS, PrintSettings } from "../types/print";

const mockProject: Project = {
  formatVersion: 1,
  id: "p1",
  title: "Test Roman",
  author: "Kemal",
  createdAt: "2026-10-21",
  updatedAt: "2026-10-21",
  settings: {
    defaultLanguage: "de-DE",
    typography: { smartQuotes: "germanDouble", smartDashes: true },
    autoSaveIntervalSeconds: 2,
    backup: { enabled: true, intervalMinutes: 30, maxBackups: 10 },
  },
  labels: [],
  statuses: [],
};

const mockNodes: BinderNode[] = [
  { id: "n_c1", parentId: null, order: 1000, type: "folder", title: "Kapitel 1", includeInCompile: true },
  { id: "n_s1", parentId: "n_c1", order: 1000, type: "text", title: "Szene 1", includeInCompile: true },
  { id: "n_s2", parentId: "n_c1", order: 2000, type: "text", title: "Szene 2", includeInCompile: false },
  { id: "n_c2", parentId: null, order: 2000, type: "folder", title: "Kapitel 2", includeInCompile: true },
  { id: "n_s3", parentId: "n_c2", order: 1000, type: "text", title: "Szene 3", includeInCompile: true },
  { id: "n_trash", parentId: null, order: 9999, type: "trash", title: "Papierkorb", includeInCompile: false },
];

describe("printEngine", () => {
  describe("Presets & Layout Dimensions", () => {
    it("resolves preset configurations correctly", () => {
      const norm = getPrintPresetSettings("normseite");
      expect(norm.fontSizePt).toBe(12);
      expect(norm.marginsMm?.top).toBe(30);

      const proof = getPrintPresetSettings("proof");
      expect(proof.lineNumbers).toBe(true);
      expect(proof.marginsMm?.right).toBe(50);

      const paperback = getPrintPresetSettings("paperback");
      expect(paperback.pageSize).toBe("A5");
      expect(paperback.chapterBreak).toBe("recto");
      expect(paperback.duplexMode).toBe(true);
    });

    it("has accurate page dimensions for A4, A5, B5, Letter and Pocket", () => {
      expect(PAGE_DIMENSIONS_MM.A4).toEqual({ width: 210, height: 297 });
      expect(PAGE_DIMENSIONS_MM.A5).toEqual({ width: 148, height: 210 });
      expect(PAGE_DIMENSIONS_MM.B5).toEqual({ width: 176, height: 250 });
      expect(PAGE_DIMENSIONS_MM.Letter).toEqual({ width: 215.9, height: 279.4 });
    });

    it("estimates page word capacity accurately according to page size", () => {
      const a4Settings: PrintSettings = { ...DEFAULT_PRINT_SETTINGS, pageSize: "A4" };
      const a5Settings: PrintSettings = { ...DEFAULT_PRINT_SETTINGS, pageSize: "A5" };

      const a4Words = estimatePageWordCapacity(a4Settings);
      const a5Words = estimatePageWordCapacity(a5Settings);

      expect(a4Words).toBeGreaterThan(a5Words);
      expect(a5Words).toBeLessThanOrEqual(300);
    });
  });

  describe("Placeholders & Scene Breaks", () => {
    it("interpolates placeholders properly", () => {
      const str = "{{author}} - {{title}} (S. {{page}}/{{totalPages}})";
      const res = interpolatePlaceholders(str, {
        author: "Kemal",
        title: "Der Schatten",
        page: 3,
        totalPages: 10,
      });
      expect(res).toBe("Kemal - Der Schatten (S. 3/10)");
    });

    it("generates scene break HTML for various styles", () => {
      expect(getSceneBreakHtml("blank", 0)).toContain("h-6");
      expect(getSceneBreakHtml("asterisks", 0)).toContain("* * *");
      expect(getSceneBreakHtml("ornament", 0)).toContain("✦ ✦ ✦");
      expect(getSceneBreakHtml("numbered", 2)).toContain("~ 3 ~");
    });
  });

  describe("Scope Filtering", () => {
    it("filters printable nodes based on scope", () => {
      const manuscript = collectPrintNodes(mockNodes, "manuscript", null);
      expect(manuscript.map((n) => n.id)).toEqual(["n_c1", "n_s1", "n_c2", "n_s3"]);

      const scene = collectPrintNodes(mockNodes, "current_scene", "n_s2");
      expect(scene.map((n) => n.id)).toEqual(["n_s2"]);

      const chapter = collectPrintNodes(mockNodes, "current_chapter", "n_s1");
      expect(chapter.map((n) => n.id)).toEqual(["n_c1", "n_s1", "n_s2"]);
    });
  });

  describe("Pagination & Multi-Page Scenes", () => {
    it("splits long scenes across multiple printed pages", () => {
      // 10 paragraphs of 80 words = 800 words -> on A5 (~250 words) should yield ~3 to 4 pages
      const longParagraph = "Wort ".repeat(80).trim();
      const longText = Array.from({ length: 10 }, () => longParagraph).join("\n\n");

      const docs = { n_s1: longText };
      const a5Settings: PrintSettings = {
        ...DEFAULT_PRINT_SETTINGS,
        pageSize: "A5",
        fontSizePt: 10.5,
        lineHeight: 1.35,
      };

      const pages = generatePrintPages({
        project: mockProject,
        nodes: [mockNodes[0], mockNodes[1]], // Kapitel 1, Szene 1
        docs,
        settings: a5Settings,
      });

      expect(pages.length).toBeGreaterThan(1);
      expect(pages[0].pageNumber).toBe(1);
      expect(pages[1].pageNumber).toBe(2);
      expect(pages[0].totalPages).toBe(pages.length);
      expect(pages[0].isChapterStart).toBe(true);
      expect(pages[1].isChapterStart).toBe(false);
    });

    it("handles recto chapter breaks in duplex mode by inserting blank verso pages", () => {
      // Scene 1 has exactly 1 page (e.g. short text)
      // Chapter 2 would then be on page 2 (verso)
      // With chapterBreak = 'recto', it must insert a blank verso page so Chapter 2 starts on page 3 (recto)
      const docs = {
        n_s1: "Ein kurzer Text für Seite 1.",
        n_s3: "Erster Text in Kapitel 2.",
      };

      const duplexSettings: PrintSettings = {
        ...DEFAULT_PRINT_SETTINGS,
        chapterBreak: "recto",
        duplexMode: true,
      };

      const pages = generatePrintPages({
        project: mockProject,
        nodes: mockNodes.filter((n) => n.id !== "n_s2" && n.id !== "n_trash"),
        docs,
        settings: duplexSettings,
      });

      // Page 1: Kapitel 1 / Szene 1 (recto / odd)
      expect(pages[0].pageNumber).toBe(1);
      expect(pages[0].isRightPage).toBe(true);

      // Page 2: Blank page inserted before Kapitel 2 (verso / even)
      expect(pages[1].pageNumber).toBe(2);
      expect(pages[1].isRightPage).toBe(false);
      expect(pages[1].contentHtml).toBe("");

      // Page 3: Kapitel 2 / Szene 3 starts on recto (odd)
      expect(pages[2].pageNumber).toBe(3);
      expect(pages[2].isRightPage).toBe(true);
      expect(pages[2].isChapterStart).toBe(true);
    });
  });

  describe("HTML Escaping & Security", () => {
    it("escapes user content and metadata to prevent XSS during print generation", () => {
      const maliciousDocs = {
        n_s1: "Gefahr <script>alert(1)</script> & <b>Fett</b>",
      };
      const maliciousMetas = {
        n_s1: {
          nodeId: "n_s1",
          synopsis: "Synopsis <img src=x onerror=evil() />",
          notes: "Notizen <iframe src=evil.com></iframe>",
          keywords: [],
          targets: {},
          custom: {},
        },
      };

      const pages = generatePrintPages({
        project: mockProject,
        nodes: [mockNodes[0], mockNodes[1]],
        docs: maliciousDocs,
        metas: maliciousMetas,
        settings: { ...DEFAULT_PRINT_SETTINGS, includeMetadata: true },
      });

      const html = pages[0].contentHtml;
      expect(html).not.toContain("<script>");
      expect(html).not.toContain("onerror");
      expect(html).not.toContain("<iframe");
      expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    });
  });

  describe("mergePrintDocs", () => {
    it("uebernimmt den aktuellen Editorinhalt auch ohne gespeicherte docs", () => {
      expect(mergePrintDocs(undefined, "n_s1", "Noch nicht gespeichert")).toEqual({
        n_s1: "Noch nicht gespeichert",
      });
    });

    it("ueberschreibt nur das aktive Dokument, andere bleiben erhalten", () => {
      const docs = { n_s1: "alt", n_s2: "Szene 2" };
      expect(mergePrintDocs(docs, "n_s1", "neu getippt")).toEqual({
        n_s1: "neu getippt",
        n_s2: "Szene 2",
      });
    });

    it("laesst geladene Dokumente unveraendert, wenn kein Dokument aktiv ist", () => {
      const docs = { n_s1: "Szene 1" };
      expect(mergePrintDocs(docs, null, "ignoriert")).toEqual({ n_s1: "Szene 1" });
    });

    it("funktioniert mit leeren Dokumenten", () => {
      expect(mergePrintDocs({}, "n_s1", "")).toEqual({ n_s1: "" });
    });
  });
});
