import { BinderNode } from "../types/project";
import { CompileOptions, CompileResult } from "../types/compile";
import { isNodeInTrash } from "./binderOperations";

export interface CompiledSection {
  id: string;
  title: string;
  formattedHeading: string;
  content: string;
  wordCount: number;
  pageBreakBefore: boolean;
  sectionType?: string;
}

export function escapeHtml(text: string): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildCompiledSections(
  nodes: BinderNode[],
  docs: Record<string, string>,
  options: CompileOptions
): CompiledSection[] {
  const sections: CompiledSection[] = [];
  let chapterCounter = 0;

  function traverse(parentId: string | null, depth: number) {
    const children = nodes
      .filter((n) => (parentId === null ? !n.parentId : n.parentId === parentId))
      .sort((a, b) => a.order - b.order);

    for (const node of children) {
      // 1. Papierkorb-Inhalte grundsätzlich ausschließen
      if (node.type === "trash" || isNodeInTrash(nodes, node)) continue;

      // 2. Filterkriterien anwenden
      if (options.filter_included_only && !node.includeInCompile) continue;
      if (options.excluded_node_ids && options.excluded_node_ids.includes(node.id)) continue;

      const titleLower = (node.title || "").toLowerCase();
      const isRootContainer =
        depth === 0 &&
        node.type === "folder" &&
        ["manuskript", "manuscript", "buch", "novel", "entwurf"].includes(titleLower);

      if (isRootContainer) {
        traverse(node.id, depth + 1);
        continue;
      }

      // Kapitel-Erkennung: Bevorzugt expliziten sectionType, sonst Ordner oder Root-Texte
      const isChapter =
        node.sectionType === "chapter" ||
        node.type === "folder" ||
        (depth <= 1 && node.type === "text" && node.sectionType !== "scene");

      if (isChapter) {
        chapterCounter += 1;
      }

      // Titel mit eigener Zählung (z.B. "Kapitel 3") erhalten kein doppeltes Prefix
      const hasOwnNumber = /^(kapitel|chapter|teil)\s+\d/i.test((node.title || "").trim());
      const formattedHeading =
        isChapter && !hasOwnNumber ? `Kapitel ${chapterCounter}: ${node.title}` : node.title;
      const content = (docs[node.id] || "").trim();
      const wordCount = content.length > 0 ? content.split(/\s+/).filter(Boolean).length : 0;

      const shouldInclude = content.length > 0 || isChapter || node.type === "folder";

      if (shouldInclude) {
        sections.push({
          id: node.id,
          title: node.title,
          formattedHeading,
          content,
          wordCount,
          pageBreakBefore: isChapter,
          sectionType: node.sectionType || (isChapter ? "chapter" : "scene"),
        });
      }

      traverse(node.id, depth + 1);
    }
  }

  traverse(null, 0);
  return sections;
}

export function calculateCompileStats(sections: CompiledSection[]): {
  totalWords: number;
  estimatedPages: number;
} {
  const totalWords = sections.reduce((sum, s) => sum + s.wordCount, 0);
  const estimatedPages = totalWords === 0 ? 0 : Math.ceil(totalWords / 250);
  return { totalWords, estimatedPages };
}

export function formatSectionContent(content: string): string {
  if (!content) return "";
  // Prüfen, ob der Inhalt strukturierter Editor-HTML-Content ist (beginnt mit Block-Tags)
  const isEditorHtml = /^\s*<(p|h[1-6]|ul|ol|blockquote|div)[\s>]/i.test(content);
  if (!isEditorHtml) {
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    return paragraphs
      .map(
        (p) =>
          `<p class="leading-relaxed mb-3">${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`
      )
      .join("");
  }

  // HTML-Inhalt aus dem Editor:
  // 1. Listenelemente sauber in lesbaren Fließtext mit Aufzählungszeichen überführen
  let cleaned = content.replace(
    /<li[^>]*>\s*(?:<p[^>]*>)?([\s\S]*?)(?:<\/p>)?\s*<\/li>/gi,
    "<p>• $1</p>"
  );

  // 2. Steuerelemente und Inline-Formatierungen entfernen (strong, em, b, i, span, etc.),
  // sodass nur Textabsätze und Überschriften erhalten bleiben
  cleaned = cleaned.replace(
    /<\/?(strong|b|em|i|u|s|strike|span|code|mark|a|font|ul|ol|table|thead|tbody|tr|td|th)[^>]*>/gi,
    ""
  );

  // 3. Typografie und Absatz-Klassen vereinheitlichen
  cleaned = cleaned.replace(/<p(?:\s+[^>]*)?>/gi, `<p class="leading-relaxed mb-3">`);
  cleaned = cleaned.replace(/<h1(?:\s+[^>]*)?>/gi, `<h1 class="text-2xl font-bold mt-6 mb-3">`);
  cleaned = cleaned.replace(/<h2(?:\s+[^>]*)?>/gi, `<h2 class="text-xl font-bold mt-5 mb-3">`);
  cleaned = cleaned.replace(/<h3(?:\s+[^>]*)?>/gi, `<h3 class="text-lg font-semibold mt-4 mb-2">`);
  cleaned = cleaned.replace(/<h4(?:\s+[^>]*)?>/gi, `<h4 class="text-base font-semibold mt-3 mb-2">`);
  cleaned = cleaned.replace(/<p>\s*<p/gi, "<p").replace(/<\/p>\s*<\/p>/gi, "</p>");

  return cleaned;
}

export function renderCompileHtmlPreview(
  sections: CompiledSection[],
  options: CompileOptions,
  maxSections: number = 3
): string {
  const title = escapeHtml(options.metadata.title || "Ohne Titel");
  const author = escapeHtml(options.metadata.author || "Autor");
  const subtitle = options.metadata.subtitle ? escapeHtml(options.metadata.subtitle) : "";
  const separator = escapeHtml(options.scene_separator || "* * *");

  let html = `<div class="compile-preview-doc font-serif"><div class="text-center my-8"><h1 class="text-3xl font-bold mb-2">${title}</h1>`;
  if (subtitle) html += `<p class="text-base text-muted-foreground mb-1 italic">${subtitle}</p>`;
  html += `<p class="text-lg text-muted-foreground">von ${author}</p></div>`;

  const previewSections = sections.slice(0, maxSections);
  if (previewSections.length === 0) {
    html += `<div class="text-center py-12 text-muted-foreground italic text-xs">Keine kompilierbaren Sektionen ausgewählt.</div></div>`;
    return html;
  }

  for (let i = 0; i < previewSections.length; i++) {
    const s = previewSections[i];
    if (i > 0 && !s.pageBreakBefore) {
      html += `<div class="text-center my-4 opacity-50 font-mono text-xs">${separator}</div>`;
    }
    html += `<div class="my-6">`;
    const escapedHeading = escapeHtml(s.formattedHeading);
    if (s.pageBreakBefore) {
      html += `<h2 class="text-2xl font-bold text-center mb-4">${escapedHeading}</h2>`;
    } else {
      html += `<h3 class="text-lg font-semibold mb-2">${escapedHeading}</h3>`;
    }
    html += formatSectionContent(s.content);
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

export function computeCompilePreview(
  nodes: BinderNode[],
  docs: Record<string, string>,
  options: CompileOptions,
  maxSections: number = 3
): CompileResult {
  const sections = buildCompiledSections(nodes, docs, options);
  const { totalWords, estimatedPages } = calculateCompileStats(sections);
  const previewHtml = renderCompileHtmlPreview(sections, options, maxSections);

  let markdown = `# ${options.metadata.title}\n\n`;
  if (options.metadata.subtitle) markdown += `*${options.metadata.subtitle}*\n\n`;
  markdown += `*von ${options.metadata.author}*\n\n---\n\n`;
  for (const s of sections) {
    const isHtml = /<[a-z][\s\S]*>/i.test(s.content);
    const textContent = isHtml
      ? s.content
          .replace(/<li[^>]*>\s*(?:<p[^>]*>)?([\s\S]*?)(?:<\/p>)?\s*<\/li>/gi, "- $1\n")
          .replace(/<\/?(strong|b)[^>]*>/gi, "**")
          .replace(/<\/?(em|i)[^>]*>/gi, "*")
          .replace(/<\/?(code)[^>]*>/gi, "`")
          .replace(/<\/?(h[1-6]|p|div|ul|ol|blockquote)[^>]*>/gi, "\n\n")
          .replace(/<[^>]*>/g, "")
          .trim()
      : s.content;
    markdown += `## ${s.formattedHeading}\n\n${textContent}\n\n`;
  }

  return {
    total_words: totalWords,
    estimated_pages: estimatedPages,
    sections_count: sections.length,
    preview_html: previewHtml,
    raw_content: markdown,
  };
}

export function downloadCompiledFile(
  content: string,
  filename: string,
  mimeType: string = "text/plain"
) {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
