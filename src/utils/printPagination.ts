import { BinderNode, DocumentMeta, Project } from "../types/project";
import { PrintPageData, PrintSettings } from "../types/print";
import { sanitizeHtml } from "./sanitizeHtml";
import { computePageMetrics, PageMetrics } from "./printLayout";
import { escapeHtml, getSceneBreakHtml, htmlToPrintParagraphs, PrintParagraph } from "./printHtml";

interface PageDraft {
  html: string;
  lines: number;
  chapterTitle: string;
  sceneTitle: string;
  isChapterStart: boolean;
}

const P_CLASS = "mb-3 text-justify";
const NUMBER_CLASS = "inline-block w-8 text-[10px] text-slate-400 select-none mr-2 not-italic font-normal";

/** Baut Seiten fortlaufend: Szenen laufen weiter, statt jede auf einer neuen Seite zu beginnen. */
function createPageBuilder(metrics: PageMetrics) {
  const pages: PrintPageData[] = [];
  let page: PageDraft = { html: "", lines: 0, chapterTitle: "", sceneTitle: "", isChapterStart: false };
  const gapLines = 3.2 / metrics.lineMm; // mb-3 ≈ 3,2 mm

  const flush = () => {
    if (!page.html) return;
    pages.push({
      pageNumber: pages.length + 1,
      totalPages: 1,
      chapterTitle: page.chapterTitle,
      sceneTitle: page.sceneTitle,
      isChapterStart: page.isChapterStart,
      isRightPage: (pages.length + 1) % 2 === 1,
      contentHtml: sanitizeHtml(page.html),
    });
    page = { html: "", lines: 0, chapterTitle: page.chapterTitle, sceneTitle: "", isChapterStart: false };
  };

  const pushBlank = (chapterTitle: string) => {
    pages.push({ pageNumber: pages.length + 1, totalPages: 1, chapterTitle, sceneTitle: "", isChapterStart: false, isRightPage: false, contentHtml: "" });
  };

  const remaining = () => metrics.linesPerPage - page.lines;

  const add = (html: string, lines: number, sceneTitle: string) => {
    if (page.lines > 0 && lines > remaining()) flush();
    if (!page.sceneTitle) page.sceneTitle = sceneTitle;
    page.html += html;
    page.lines += lines;
  };

  return {
    pages,
    flush,
    pushBlank,
    remaining,
    add,
    gapLines,
    isEmpty: () => page.lines === 0,
    startChapter: (title: string) => {
      page.chapterTitle = title;
      page.isChapterStart = page.lines === 0;
    },
  };
}

type Builder = ReturnType<typeof createPageBuilder>;

function paragraphLines(text: string, metrics: PageMetrics): number {
  return Math.max(1, Math.ceil(text.length / metrics.charsPerLine));
}

/** Absatz einfügen; zu lange Absätze werden an Wortgrenzen auf mehrere Seiten verteilt. */
function addParagraph(b: Builder, para: PrintParagraph, prefix: string, metrics: PageMetrics, scene: string) {
  const lines = paragraphLines(para.text, metrics);
  if (lines + b.gapLines <= Math.max(b.remaining(), metrics.linesPerPage)) {
    b.add(`<p class="${P_CLASS}">${prefix}${para.html}</p>`, lines + b.gapLines, scene);
    return;
  }
  // Länger als eine ganze Seite: als reinen Text teilen (Formatierung dieses Absatzes geht dabei verloren).
  const words = para.text.split(/\s+/);
  let part: string[] = [];
  let first = true;
  const emit = () => {
    const text = part.join(" ");
    b.add(`<p class="${P_CLASS}">${first ? prefix : ""}${escapeHtml(text)}</p>`, paragraphLines(text, metrics) + b.gapLines, scene);
    first = false;
    part = [];
  };
  for (const word of words) {
    const budget = (b.isEmpty() ? metrics.linesPerPage : Math.max(2, b.remaining())) - b.gapLines;
    if (part.length > 0 && paragraphLines([...part, word].join(" "), metrics) > budget) emit();
    part.push(word);
  }
  if (part.length) emit();
}

function metadataBlock(node: BinderNode, meta: DocumentMeta | undefined): string {
  if (!meta || (!meta.synopsis && !meta.notes)) return "";
  return `<div class="mb-4 p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
    <div class="font-bold text-slate-800">${escapeHtml(node.title)} (Metadaten)</div>
    ${meta.synopsis ? `<div><strong>Synopsis:</strong> ${escapeHtml(meta.synopsis)}</div>` : ""}
    ${meta.notes ? `<div><strong>Notizen:</strong> ${escapeHtml(meta.notes)}</div>` : ""}
  </div>`;
}

export function generatePrintPages(opts: {
  project: Project | null;
  nodes: BinderNode[];
  docs: Record<string, string>;
  metas?: Record<string, DocumentMeta>;
  settings: PrintSettings;
}): PrintPageData[] {
  const { project, nodes, docs, metas, settings } = opts;
  const metrics = computePageMetrics(settings);
  const b = createPageBuilder(metrics);
  const fallbackChapter = project?.title || "Manuskript";
  let pendingChapter: string | null = null;
  let chapterTitle = fallbackChapter;
  let scenesInChapter = 0;
  let paragraphNo = 0;

  for (const node of nodes) {
    if (node.type === "folder") {
      pendingChapter = node.title;
      continue;
    }
    const paragraphs = htmlToPrintParagraphs(docs[node.id] || "");
    const meta = settings.includeMetadata ? metadataBlock(node, metas?.[node.id]) : "";
    if (paragraphs.length === 0 && !meta) continue;

    if (pendingChapter !== null) {
      chapterTitle = pendingChapter;
      pendingChapter = null;
      scenesInChapter = 0;
      if (settings.chapterBreak !== "continuous") {
        b.flush();
        // "recto": Kapitel beginnt rechts (ungerade Seite); sonst Leerseite einfügen.
        if (settings.chapterBreak === "recto" && b.pages.length % 2 === 1) b.pushBlank(chapterTitle);
      }
      b.startChapter(chapterTitle);
    } else if (scenesInChapter > 0) {
      const breakLines = settings.sceneBreak === "blank" ? 6.35 / metrics.lineMm : 12.7 / metrics.lineMm + 1;
      b.add(getSceneBreakHtml(settings.sceneBreak, scenesInChapter - 1), breakLines, node.title);
    }
    scenesInChapter++;

    if (meta) b.add(meta, Math.ceil(meta.length / metrics.charsPerLine / 2) + 3, node.title);
    for (const para of paragraphs) {
      paragraphNo++;
      const prefix = settings.lineNumbers ? `<span class="${NUMBER_CLASS}">${paragraphNo}</span>` : "";
      addParagraph(b, para, prefix, metrics, node.title);
    }
  }
  b.flush();

  const pages = b.pages;
  if (pages.length === 0) {
    pages.push({
      pageNumber: 1,
      totalPages: 1,
      chapterTitle: fallbackChapter,
      sceneTitle: "",
      isChapterStart: false,
      isRightPage: true,
      contentHtml: '<p class="text-slate-400 italic">Keine druckbaren Texte für diesen Auswahlbereich gefunden.</p>',
    });
  }
  pages.forEach((p) => {
    p.totalPages = pages.length;
    if (!p.chapterTitle) p.chapterTitle = fallbackChapter;
  });
  return pages;
}
