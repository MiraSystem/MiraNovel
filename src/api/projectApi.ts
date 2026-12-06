import { invoke } from "@tauri-apps/api/core";
import { Binder, BinderNode, DocumentFrontmatter, DocumentMeta, Project } from "../types/project";
import { CodexEntry } from "../types/codex";
import { CompileOptions, CompileResult } from "../types/compile";
import { SnapshotMeta } from "../types/snapshot";
import { DailyWordRecord, HistorySummary } from "../types/history";
import { createEmptyProjectData, createDemoProjectData, mockSnapshots, mockHistorySummary } from "./mockData";
import { getCachedSystemFonts, setCachedSystemFonts, DEFAULT_SYSTEM_FONTS } from "../utils/fontUtils";
import { computeCompilePreview, downloadCompiledFile } from "../utils/compileEngine";

import { isTauri, isTauriRuntime } from "../utils/isTauri";
import { BetaExportResult, BetaFeedbackBatch, BetaImportReport } from "../types/beta";
export { isTauri, isTauriRuntime };

export interface SearchResult { node_id: string; title: string; snippet: string; }
interface LocalStore { project: Project; binder: Binder; docs: Record<string, string>; metas: Record<string, DocumentMeta>; codex: CodexEntry[]; }

const memoryProjects = new Map<string, LocalStore>();

function getStore(dir: string, title?: string, author?: string): LocalStore {
  if (memoryProjects.has(dir)) return memoryProjects.get(dir)!;
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(`miranovel_data_${dir}`) : null;
    if (raw) { const parsed = JSON.parse(raw); memoryProjects.set(dir, parsed); return parsed; }
  } catch {}
  const cleanTitle = title || dir.split(/[/\\]/).pop()?.replace(/\.miranovel$/, "") || "Neues Projekt";
  const isDemo = /demo/i.test(dir) || /demo/i.test(cleanTitle);
  const data = isDemo ? createDemoProjectData() : createEmptyProjectData(cleanTitle, author);
  const store: LocalStore = { project: data.project, binder: data.binder, docs: data.docs, metas: data.metas, codex: data.codex };
  memoryProjects.set(dir, store); saveStore(dir, store);
  return store;
}

function saveStore(dir: string, store: LocalStore): void {
  try { if (typeof localStorage !== "undefined") localStorage.setItem(`miranovel_data_${dir}`, JSON.stringify(store)); } catch {}
}

export const projectApi = {
  async pickProjectFile(title: string, defaultPath?: string): Promise<string | null> {
    if (!isTauri()) return null;
    try {
      return await invoke<string | null>("pick_project_file", { title, defaultPath });
    } catch {
      return await invoke<string | null>("plugin:dialog|open", {
        options: {
          directory: false,
          multiple: false,
          title,
          defaultPath,
          filters: [{ name: "MiraNovel", extensions: ["miranovel", "json"] }],
        },
      });
    }
  },

  async pickFolder(title: string, defaultPath?: string): Promise<string | null> {
    if (!isTauri()) return null;
    try {
      return await invoke<string | null>("pick_folder", { title, defaultPath });
    } catch {
      return await invoke<string | null>("plugin:dialog|open", {
        options: { directory: true, multiple: false, title, defaultPath },
      });
    }
  },

  async pickProject(title: string, defaultPath?: string): Promise<string | null> {
    if (!isTauri()) return null;
    try {
      return await invoke<string | null>("pick_project", { title, defaultPath });
    } catch {
      return this.pickFolder(title, defaultPath);
    }
  },

  async pickExportFile(
    title: string,
    defaultFileName: string,
    defaultDir: string | undefined,
    extension: string
  ): Promise<string | null> {
    if (!isTauri()) return null;
    try {
      return await invoke<string | null>("pick_export_file", {
        title,
        defaultFileName,
        defaultDir: defaultDir || null,
        extension,
      });
    } catch {
      const defaultPath = defaultDir
        ? `${defaultDir.replace(/[\\/]+$/, "")}/${defaultFileName}`
        : defaultFileName;
      return await invoke<string | null>("plugin:dialog|save", {
        options: {
          title,
          defaultPath,
          filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
        },
      });
    }
  },

  async createProject(parentDir: string, title: string, author?: string, asContainer?: boolean): Promise<string> {
    if (!isTauri()) {
      const path = `${parentDir.replace(/[\\/]+$/, "")}/${title}.miranovel`;
      const empty = createEmptyProjectData(title, author);
      const store: LocalStore = { project: empty.project, binder: empty.binder, docs: empty.docs, metas: empty.metas, codex: empty.codex };
      memoryProjects.set(path, store); saveStore(path, store);
      return path;
    }
    return await invoke<string>("create_project", { parentDir, title, author, asContainer: asContainer ?? null });
  },

  async openProject(projectDir: string): Promise<[Project, Binder, string]> {
    if (!isTauri()) { const s = getStore(projectDir); return [s.project, s.binder, projectDir]; }
    const res = await invoke<[Project, Binder, string]>("open_project", { projectDir });
    return [res[0], res[1], res[2] || projectDir];
  },

  async saveProject(projectDir: string, project: Project, binder: Binder): Promise<void> {
    if (!isTauri()) { const s = getStore(projectDir); s.project = project; s.binder = binder; saveStore(projectDir, s); return; }
    await invoke<void>("save_project", { projectDir, project, binder });
  },

  async loadDocument(projectDir: string, nodeId: string): Promise<[{ frontmatter: DocumentFrontmatter; body: string }, DocumentMeta]> {
    if (!isTauri()) {
      const s = getStore(projectDir); const body = s.docs[nodeId] ?? "";
      const meta = s.metas[nodeId] || { nodeId, synopsis: "", notes: "", keywords: [], targets: {}, custom: {} };
      const words = body.trim().length > 0 ? body.trim().split(/\s+/).length : 0;
      return [{ frontmatter: { id: nodeId, language: s.project.settings.defaultLanguage, updatedAt: new Date().toISOString(), wordCount: words, charCount: body.length }, body }, meta];
    }
    const [doc, rawMeta] = await invoke<[{ frontmatter: DocumentFrontmatter; body: string }, DocumentMeta | null]>("load_document", { projectDir, nodeId });
    const meta: DocumentMeta = rawMeta || {
      nodeId,
      synopsis: "",
      notes: "",
      keywords: [],
      targets: {},
      custom: {},
    };
    return [doc, meta];
  },

  async saveDocument(projectDir: string, nodeId: string, frontmatter: DocumentFrontmatter, body: string, meta?: DocumentMeta): Promise<void> {
    if (!isTauri()) { const s = getStore(projectDir); s.docs[nodeId] = body; if (meta) s.metas[nodeId] = meta; saveStore(projectDir, s); return; }
    await invoke<void>("save_document", { projectDir, nodeId, frontmatter, body, meta });
  },

  async listCodexEntries(projectDir: string): Promise<CodexEntry[]> {
    if (!isTauri()) return [...getStore(projectDir).codex];
    return await invoke<CodexEntry[]>("list_codex_entries", { projectDir });
  },

  async saveCodexEntry(projectDir: string, entry: CodexEntry): Promise<void> {
    if (!isTauri()) {
      const s = getStore(projectDir); const idx = s.codex.findIndex((c) => c.id === entry.id);
      if (idx >= 0) s.codex[idx] = entry; else s.codex.push(entry);
      saveStore(projectDir, s); return;
    }
    await invoke<void>("save_codex_entry", { projectDir, entry });
  },

  async deleteCodexEntry(projectDir: string, id: string): Promise<void> {
    if (!isTauri()) { const s = getStore(projectDir); s.codex = s.codex.filter((c) => c.id !== id); saveStore(projectDir, s); return; }
    await invoke<void>("delete_codex_entry", { projectDir, id });
  },

  async importScrivenerProject(scrivPath: string, targetParentDir: string): Promise<string> {
    if (!isTauri()) {
      const title = scrivPath.split(/[/\\]/).pop()?.replace(/\.scriv$/, "") || "ScrivenerImport";
      return this.createProject(targetParentDir, title);
    }
    return await invoke<string>("import_scrivener_project", { scrivPath, targetParentDir });
  },

  async previewCompile(projectDir: string, options: CompileOptions, maxSections?: number, nodes?: BinderNode[], docs?: Record<string, string>): Promise<CompileResult> {
    if (!isTauri()) { const s = getStore(projectDir); return computeCompilePreview(nodes || s.binder.nodes, docs || s.docs, options, maxSections); }
    return await invoke<CompileResult>("preview_compile", { projectDir, options, maxSections });
  },

  async compileProject(projectDir: string, options: CompileOptions, outputFile: string, nodes?: BinderNode[], docs?: Record<string, string>): Promise<CompileResult> {
    if (!isTauri()) {
      // Browser-Modus: Im Browser kann kein nativer Rust-Compiler für Binärformate ausgeführt werden.
      // Reine Textformate (Markdown / TXT) werden unterstützt; für Binärformate wird ein klarer Fehler geworfen.
      const isPlainMarkdown = options.format === "markdown";
      if (!isPlainMarkdown) {
        throw new Error(
          `EXPORT_FORMAT_UNSUPPORTED: Der Export nach ${options.format.toUpperCase()} benötigt die MiraNovel Desktop-App (Tauri 2 / Rust). Im Browser-Vorschaumodus ist ausschließlich reiner Text- und Markdown-Export möglich.`
        );
      }
      const s = getStore(projectDir);
      const res = computeCompilePreview(nodes || s.binder.nodes, docs || s.docs, options);
      if (res.raw_content) {
        const ext = outputFile.split(".").pop() || "md";
        const fn = outputFile.split(/[/\\]/).pop() || `export.${ext}`;
        downloadCompiledFile(res.raw_content, fn, ext === "md" ? "text/markdown" : "text/plain");
      }
      return res;
    }
    return await invoke<CompileResult>("compile_project", { projectDir, options, outputFile });
  },

  async createSnapshot(projectDir: string, nodeId: string, description?: string): Promise<SnapshotMeta> {
    if (!isTauri()) {
      const timestamp = new Date().toISOString().replace(/[-:.]/g, ""); const doc = getStore(projectDir).docs[nodeId] || "";
      const meta: SnapshotMeta = { nodeId, timestamp, description, wordCount: doc.split(/\s+/).filter(Boolean).length };
      if (!mockSnapshots[nodeId]) mockSnapshots[nodeId] = [];
      mockSnapshots[nodeId].unshift({ meta, body: doc });
      return meta;
    }
    return await invoke<SnapshotMeta>("create_snapshot", { projectDir, nodeId, description });
  },

  async listSnapshots(projectDir: string, nodeId: string): Promise<SnapshotMeta[]> {
    if (!isTauri()) return (mockSnapshots[nodeId] || []).map((s) => s.meta);
    return await invoke<SnapshotMeta[]>("list_snapshots", { projectDir, nodeId });
  },

  async readSnapshot(projectDir: string, nodeId: string, timestamp: string): Promise<string> {
    if (!isTauri()) { const e = (mockSnapshots[nodeId] || []).find((s) => s.meta.timestamp === timestamp); return e ? e.body : ""; }
    return await invoke<string>("read_snapshot", { projectDir, nodeId, timestamp });
  },

  async restoreSnapshot(projectDir: string, nodeId: string, timestamp: string): Promise<void> {
    if (!isTauri()) {
      const body = await this.readSnapshot(projectDir, nodeId, timestamp);
      if (body) { const s = getStore(projectDir); s.docs[nodeId] = body; saveStore(projectDir, s); }
      return;
    }
    await invoke<void>("restore_snapshot", { projectDir, nodeId, timestamp });
  },

  async searchProject(projectDir: string, query: string): Promise<SearchResult[]> {
    if (!isTauri()) {
      const s = getStore(projectDir); const q = query.toLowerCase(); const results: SearchResult[] = [];
      for (const [nodeId, text] of Object.entries(s.docs)) {
        if (text.toLowerCase().includes(q)) {
          const idx = text.toLowerCase().indexOf(q); const start = Math.max(0, idx - 30); const end = Math.min(text.length, idx + q.length + 30);
          const title = s.binder.nodes.find((n) => n.id === nodeId)?.title || "Dokument";
          results.push({ node_id: nodeId, title, snippet: `...${text.substring(start, idx)}<b>${text.substring(idx, idx + q.length)}</b>${text.substring(idx + q.length, end)}...` });
        }
      }
      return results;
    }
    return await invoke<SearchResult[]>("search_project", { projectDir, query });
  },

  async recordWritingSession(projectDir: string, wordsDelta: number, minutesDelta: number, targetWords?: number): Promise<DailyWordRecord> {
    if (!isTauri()) {
      const today = new Date().toISOString().substring(0, 10);
      let rec = mockHistorySummary.records.find((r) => r.date === today);
      if (!rec) { rec = { date: today, wordsWritten: 0, netChange: 0, writingMinutes: 0, targetWords: targetWords ?? 1000 }; mockHistorySummary.records.push(rec); }
      rec.wordsWritten += Math.max(0, wordsDelta); rec.netChange += wordsDelta; rec.writingMinutes += minutesDelta;
      mockHistorySummary.todayWords = rec.wordsWritten; return rec;
    }
    return await invoke<DailyWordRecord>("record_writing_session", { projectDir, wordsDelta, minutesDelta, targetWords });
  },

  async getHistorySummary(projectDir: string): Promise<HistorySummary> {
    if (!isTauri()) return { ...mockHistorySummary };
    return await invoke<HistorySummary>("get_history_summary", { projectDir });
  },

  async createBackup(projectDir: string, backupDir?: string, maxBackups?: number): Promise<string> {
    if (!isTauri()) {
      const s = getStore(projectDir);
      const backupData = {
        version: "2.0.0",
        timestamp: new Date().toISOString(),
        project: s.project,
        binder: s.binder,
        docs: s.docs,
        metas: s.metas,
        codex: s.codex,
      };
      return JSON.stringify(backupData);
    }
    return await invoke<string>("create_backup", {
      projectDir,
      backupDir: backupDir || null,
      maxBackups: maxBackups || null,
    });
  },

  async restoreBackup(zipPathOrContent: string, targetParentDir: string): Promise<string> {
    if (!isTauri()) {
      try {
        const parsed = JSON.parse(zipPathOrContent);
        if (parsed.project && parsed.binder) {
          const newDir = `${targetParentDir}/${parsed.project.title || "Restored_Project"}`;
          saveStore(newDir, {
            project: parsed.project,
            binder: parsed.binder,
            docs: parsed.docs || {},
            metas: parsed.metas || {},
            codex: parsed.codex || [],
          });
          return newDir;
        }
      } catch (err) {
        throw new Error("Ungültiges Backup-Format: " + err);
      }
      throw new Error("Konnte Backup-Daten nicht parsen.");
    }
    return await invoke<string>("restore_backup", {
      zipPath: zipPathOrContent,
      targetParentDir,
    });
  },

  async getSystemFonts(): Promise<string[]> {
    const cached = getCachedSystemFonts();
    if (cached && cached.length > 0) return cached;
    let fonts: string[] = [];
    if (isTauri()) {
      try { fonts = await invoke<string[]>("get_system_fonts"); } catch {}
    } else if (typeof window !== "undefined" && "queryLocalFonts" in window) {
      try { const available = await (window as any).queryLocalFonts(); fonts = Array.from(new Set(available.map((f: any) => f.family))) as string[]; } catch {}
    }
    if (!fonts || fonts.length === 0) fonts = DEFAULT_SYSTEM_FONTS;
    const unique = Array.from(new Set(fonts)).sort((a, b) => a.localeCompare(b));
    setCachedSystemFonts(unique); return unique;
  },

  async checkCrashedSessions(): Promise<Array<{ workDir: string; containerPath: string; openedAt: string; lastSavedAt: string; hasUnsavedChanges: boolean }>> {
    if (!isTauri()) return [];
    try {
      return await invoke("check_crashed_sessions");
    } catch {
      return [];
    }
  },

  async recoverSession(workDir: string, projectTitle: string): Promise<string> {
    return await invoke<string>("recover_session", { workDir, projectTitle });
  },

  async discardCrashedSession(workDir: string): Promise<void> {
    await invoke("discard_crashed_session", { workDir });
  },

  async getManuscriptStats(projectDir: string): Promise<{
    totalWords: number;
    totalChars: number;
    scenes: number;
    chapters: number;
    todayWords: number;
  }> {
    if (!isTauri()) {
      const s = getStore(projectDir);
      let totalWords = 0;
      let totalChars = 0;
      let scenes = 0;
      let chapters = 0;
      for (const node of s.binder.nodes) {
        if (node.type === "folder") chapters++;
        else if (node.type === "text") {
          scenes++;
          const body = s.docs[node.id] || "";
          totalWords += body.trim() ? body.trim().split(/\s+/).length : 0;
          totalChars += body.length;
        }
      }
      return { totalWords, totalChars, scenes, chapters, todayWords: 0 };
    }
    return await invoke("get_manuscript_stats", { projectDir });
  },

  async exportBetaPackage(
    projectDir: string,
    options: CompileOptions,
    outputFile: string,
    readerName?: string
  ): Promise<BetaExportResult> {
    if (!isTauri()) {
      throw new Error("Beta-Paket-Export ist nur in der Desktop-App verfügbar.");
    }
    return await invoke<BetaExportResult>("export_beta_package", {
      projectDir,
      options,
      outputFile,
      readerName,
    });
  },

  async importBetaFeedback(
    projectDir: string,
    feedbackPath: string
  ): Promise<BetaImportReport> {
    if (!isTauri()) {
      throw new Error("Feedback-Import ist nur in der Desktop-App verfügbar.");
    }
    return await invoke<BetaImportReport>("import_beta_feedback", {
      projectDir,
      feedbackPath,
    });
  },

  async listBetaFeedback(projectDir: string): Promise<BetaFeedbackBatch[]> {
    if (!isTauri()) return [];
    return await invoke<BetaFeedbackBatch[]>("list_beta_feedback", { projectDir });
  },
};
