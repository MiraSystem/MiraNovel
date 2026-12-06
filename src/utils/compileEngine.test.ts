import { describe, it, expect } from "vitest";
import {
  buildCompiledSections,
  calculateCompileStats,
  computeCompilePreview,
  renderCompileHtmlPreview,
  escapeHtml,
} from "./compileEngine";
import { BinderNode } from "../types/project";
import { CompileOptions } from "../types/compile";

describe("compileEngine", () => {
  const testNodes: BinderNode[] = [
    { id: "n_root", parentId: null, order: 1000, type: "folder", title: "Manuskript", includeInCompile: true },
    { id: "n_c1", parentId: "n_root", order: 1000, type: "folder", title: "Erstes Kapitel", includeInCompile: true },
    { id: "n_s1", parentId: "n_c1", order: 1000, type: "text", title: "Szene 1", includeInCompile: true },
    { id: "n_s2", parentId: "n_c1", order: 2000, type: "text", title: "Szene 2", includeInCompile: false },
    { id: "n_c2", parentId: "n_root", order: 2000, type: "folder", title: "Kapitel 2: Der Aufbruch", includeInCompile: true },
    { id: "n_s3", parentId: "n_c2", order: 1000, type: "text", title: "Szene 3", includeInCompile: true },
    { id: "n_trash", parentId: null, order: 9999, type: "trash", title: "Papierkorb", includeInCompile: false },
    { id: "n_trashed_scene", parentId: "n_trash", order: 1000, type: "text", title: "Gelöschte Szene", includeInCompile: true },
    { id: "n_trashed_subfolder", parentId: "n_trash", order: 2000, type: "folder", title: "Gelöschter Ordner", includeInCompile: true },
    { id: "n_nested_trashed", parentId: "n_trashed_subfolder", order: 1000, type: "text", title: "Tief gelöscht", includeInCompile: true },
  ];

  const testDocs: Record<string, string> = {
    n_s1: "Dies sind genau fünf Wörter.", // 5 words
    n_s2: "Diese Szene soll nicht im Compile erscheinen.", // 7 words, excluded by includeInCompile=false
    n_s3: "Hier sind noch einmal sechs schöne Wörter.", // 7 words
    n_trashed_scene: "Geheime Wörter im Papierkorb.",
    n_nested_trashed: "Sehr geheime Wörter tief im Papierkorb.",
  };

  const defaultOptions: CompileOptions = {
    format: "markdown",
    preset: "clean_markdown",
    metadata: { title: "Mein Buch", author: "Testautor", language: "de", year: "2026" },
    filter_included_only: true,
    excluded_node_ids: [],
    scene_separator: "* * *",
  };

  describe("HTML Escaping", () => {
    it("escapes all HTML special characters properly", () => {
      expect(escapeHtml("")).toBe("");
      expect(escapeHtml("Normaler Text 123")).toBe("Normaler Text 123");
      expect(escapeHtml('<script>alert("XSS")</script> & \'test\'')).toBe(
        "&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt; &amp; &#39;test&#39;"
      );
    });

    it("escapes metadata and user content in HTML preview to prevent XSS", () => {
      const maliciousOptions: CompileOptions = {
        ...defaultOptions,
        metadata: {
          title: "Buch <script>alert(1)</script>",
          subtitle: "Untertitel <img src=x onerror=alert(2) />",
          author: "Autor & Co <bold>",
          language: "de",
        },
        scene_separator: "<hr class='danger'>",
      };

      const maliciousNodes: BinderNode[] = [
        { id: "n_root", parentId: null, order: 1000, type: "folder", title: "Manuskript", includeInCompile: true },
        { id: "n_s1", parentId: "n_root", order: 1000, type: "text", title: "Titel <tag>", includeInCompile: true },
      ];
      const maliciousDocs: Record<string, string> = {
        n_s1: "Gefährlicher Absatz <script>evil()</script> & <b>bold</b>",
      };

      const html = renderCompileHtmlPreview(
        buildCompiledSections(maliciousNodes, maliciousDocs, maliciousOptions),
        maliciousOptions
      );

      expect(html).not.toContain("<script>");
      expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
      expect(html).toContain("&lt;img src=x onerror=alert(2) /&gt;");
      expect(html).toContain("Autor &amp; Co &lt;bold&gt;");
      expect(html).toContain("&lt;tag&gt;");
      expect(html).toContain("&lt;script&gt;evil()&lt;/script&gt; &amp; &lt;b&gt;bold&lt;/b&gt;");
    });
  });

  describe("Paperkorb & Exclusions", () => {
    it("strictly excludes nodes residing in or under the trash folder", () => {
      // Even with filter_included_only = false
      const allIncludedOptions: CompileOptions = { ...defaultOptions, filter_included_only: false };
      const sections = buildCompiledSections(testNodes, testDocs, allIncludedOptions);
      const sectionIds = sections.map((s) => s.id);

      expect(sectionIds).not.toContain("n_trash");
      expect(sectionIds).not.toContain("n_trashed_scene");
      expect(sectionIds).not.toContain("n_trashed_subfolder");
      expect(sectionIds).not.toContain("n_nested_trashed");
    });

    it("respects excluded_node_ids", () => {
      const optionsWithExclusion: CompileOptions = {
        ...defaultOptions,
        excluded_node_ids: ["n_s1"],
      };
      const sections = buildCompiledSections(testNodes, testDocs, optionsWithExclusion);
      expect(sections.map((s) => s.id)).not.toContain("n_s1");
      expect(sections.map((s) => s.id)).toContain("n_s3");
    });
  });

  describe("Section Building & Chapter Numbering", () => {
    it("formats chapter headings correctly without duplicate prefixes", () => {
      const sections = buildCompiledSections(testNodes, testDocs, defaultOptions);
      // n_c1 had title "Erstes Kapitel" -> auto prefixed: "Kapitel 1: Erstes Kapitel"
      expect(sections.find((s) => s.id === "n_c1")?.formattedHeading).toBe("Kapitel 1: Erstes Kapitel");
      // n_c2 had title "Kapitel 2: Der Aufbruch" -> already numbered, preserved as-is
      expect(sections.find((s) => s.id === "n_c2")?.formattedHeading).toBe("Kapitel 2: Der Aufbruch");
    });

    it("skips root 'Manuskript' folder from becoming a chapter section", () => {
      const sections = buildCompiledSections(testNodes, testDocs, defaultOptions);
      const titles = sections.map((s) => s.formattedHeading);
      expect(titles.some((t) => t.includes("Manuskript"))).toBe(false);
    });

    it("respects explicit sectionType='chapter' on text nodes", () => {
      const textChapterNodes: BinderNode[] = [
        { id: "n_root", parentId: null, order: 1000, type: "folder", title: "Manuskript", includeInCompile: true },
        { id: "n_tc", parentId: "n_root", order: 1000, type: "text", sectionType: "chapter", title: "Prolog", includeInCompile: true },
      ];
      const sections = buildCompiledSections(textChapterNodes, { n_tc: "Im Anfang war..." }, defaultOptions);
      expect(sections[0].formattedHeading).toBe("Kapitel 1: Prolog");
      expect(sections[0].pageBreakBefore).toBe(true);
    });
  });

  describe("Stats Calculation", () => {
    it("calculates accurate word count skipping excluded nodes", () => {
      const sections = buildCompiledSections(testNodes, testDocs, defaultOptions);
      const { totalWords, estimatedPages } = calculateCompileStats(sections);

      // n_s1 (5 words) + n_s3 (7 words) = 12 words (n_s2 excluded)
      expect(totalWords).toBe(12);
      expect(estimatedPages).toBe(1);
    });

    it("returns 0 pages for 0 words and calculates 250 words per page", () => {
      expect(calculateCompileStats([]).estimatedPages).toBe(0);
      expect(calculateCompileStats([{ wordCount: 250 } as any]).estimatedPages).toBe(1);
      expect(calculateCompileStats([{ wordCount: 251 } as any]).estimatedPages).toBe(2);
      expect(calculateCompileStats([{ wordCount: 500 } as any]).estimatedPages).toBe(2);
      expect(calculateCompileStats([{ wordCount: 501 } as any]).estimatedPages).toBe(3);
    });
  });

  describe("Full Preview Generation", () => {
    it("generates full preview result with html and stats", () => {
      const result = computeCompilePreview(testNodes, testDocs, defaultOptions);
      expect(result.total_words).toBe(12);
      expect(result.estimated_pages).toBe(1);
      expect(result.preview_html).toContain("Mein Buch");
      expect(result.preview_html).toContain("von Testautor");
      expect(result.preview_html).toContain("Kapitel 1: Erstes Kapitel");
      expect(result.raw_content).toContain("# Mein Buch");
    });

    it("renders empty preview message when no sections are compiled", () => {
      const emptyResult = computeCompilePreview([], {}, defaultOptions);
      expect(emptyResult.preview_html).toContain("Keine kompilierbaren Sektionen ausgewählt");
      expect(emptyResult.total_words).toBe(0);
    });
  });
});
