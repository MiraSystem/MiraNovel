import { Binder, DocumentMeta, Project } from "../types/project";
import { CodexEntry } from "../types/codex";
import { SnapshotMeta } from "../types/snapshot";
import { HistorySummary } from "../types/history";

/**
 * Erstellt ein echtes leeres Projekt:
 * - 2 Kapitel, jedes Kapitel mit genau 1 leeren Szene
 * - Keine Figuren
 * - Keine Schauplätze/Orte
 * - Kein vorgegebener Beispieltext
 */
export function createEmptyProjectData(title: string, author?: string) {
  const c1_s1Id = "n_doc_c1_s1";
  const c2_s1Id = "n_doc_c2_s1";

  const project: Project = {
    formatVersion: 1,
    id: "01MN" + Math.random().toString(36).substring(2, 11).toUpperCase(),
    title: title || "Neuer Roman",
    subtitle: "",
    author: author || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    settings: {
      defaultLanguage: "de-DE",
      typography: { smartQuotes: "germanDouble", smartDashes: true },
      autoSaveIntervalSeconds: 2,
      backup: { enabled: true, intervalMinutes: 30, maxBackups: 10 },
      writingGoal: { targetWords: 0, dailyTarget: 0, deadline: null },
    },
    labels: [
      { id: "lbl_idee", name: "Idee", color: "#06b6d4" },
      { id: "lbl_kapitel", name: "Hauptkapitel", color: "#3b82f6" },
      { id: "lbl_nebenplot", name: "Nebenplot", color: "#a855f7" },
    ],
    statuses: [
      { id: "st_angefangen", name: "Angefangen", color: "#ef4444" },
      { id: "st_in_arbeit", name: "In Arbeit", color: "#eab308" },
      { id: "st_fertig", name: "Fertig", color: "#22c55e" },
    ],
  };

  const chapter1Id = "n_chapter_1";
  const chapter2Id = "n_chapter_2";

  const binder: Binder = {
    nodes: [
      { id: "n_ms", parentId: null, order: 1000, type: "folder", title: "Manuskript", icon: "book", includeInCompile: true },
      { id: chapter1Id, parentId: "n_ms", order: 1000, type: "folder", title: "Kapitel 1", icon: "book-open", includeInCompile: true, sectionType: "chapter" },
      { id: c1_s1Id, parentId: chapter1Id, order: 1000, type: "text", title: "Szene 1", icon: "file-text", includeInCompile: true, sectionType: "scene" },
      { id: chapter2Id, parentId: "n_ms", order: 2000, type: "folder", title: "Kapitel 2", icon: "book-open", includeInCompile: true, sectionType: "chapter" },
      { id: c2_s1Id, parentId: chapter2Id, order: 1000, type: "text", title: "Szene 1", icon: "file-text", includeInCompile: true, sectionType: "scene" },
      { id: "n_chars", parentId: null, order: 2000, type: "folder", title: "Figuren & Charaktere", icon: "users", includeInCompile: false },
      { id: "n_world", parentId: null, order: 3000, type: "folder", title: "Weltenbau & Schauplätze", icon: "globe", includeInCompile: false },
      { id: "n_res", parentId: null, order: 4000, type: "folder", title: "Recherche & Notizen", icon: "library", includeInCompile: false },
      { id: "n_trash", parentId: null, order: 999999, type: "trash", title: "Papierkorb", icon: "trash-2", includeInCompile: false },
    ],
  };

  const docs: Record<string, string> = {
    [c1_s1Id]: "",
    [c2_s1Id]: "",
  };

  const metas: Record<string, DocumentMeta> = {
    [c1_s1Id]: {
      nodeId: c1_s1Id,
      synopsis: "",
      notes: "",
      keywords: [],
      targets: {},
      custom: {},
    },
    [c2_s1Id]: {
      nodeId: c2_s1Id,
      synopsis: "",
      notes: "",
      keywords: [],
      targets: {},
      custom: {},
    },
  };

  const codex: CodexEntry[] = [];

  return { project, binder, docs, metas, codex, docId: c1_s1Id };
}

/**
 * Bereitstellung von Beispieldaten ausschließlich für das explizite Demo-Projekt.
 */
export function createDemoProjectData() {
  const s1Id = "n_doc_szene1";
  const s2Id = "n_doc_szene2";
  const s3Id = "n_doc_szene3";
  const s4Id = "n_doc_szene4";
  const s5Id = "n_doc_szene5";

  const project: Project = {
    formatVersion: 1,
    id: "01MN_DEMO",
    title: "Demo-Roman",
    subtitle: "Ein MiraNovel Demo-Projekt",
    author: "Elena Sommer",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    settings: {
      defaultLanguage: "de-DE",
      typography: { smartQuotes: "germanDouble", smartDashes: true },
      autoSaveIntervalSeconds: 2,
      backup: { enabled: true, intervalMinutes: 30, maxBackups: 10 },
      writingGoal: { targetWords: 0, dailyTarget: 0, deadline: null },
    },
    labels: [
      { id: "lbl_idee", name: "Idee", color: "#06b6d4" },
      { id: "lbl_kapitel", name: "Hauptkapitel", color: "#3b82f6" },
      { id: "lbl_nebenplot", name: "Nebenplot", color: "#a855f7" },
    ],
    statuses: [
      { id: "st_angefangen", name: "Angefangen", color: "#ef4444" },
      { id: "st_in_arbeit", name: "In Arbeit", color: "#eab308" },
      { id: "st_fertig", name: "Fertig", color: "#22c55e" },
    ],
  };

  const chapterId = "n_chapter_1";

  const binder: Binder = {
    nodes: [
      { id: "n_ms", parentId: null, order: 1000, type: "folder", title: "Manuskript", icon: "book", includeInCompile: true },
      { id: chapterId, parentId: "n_ms", order: 1000, type: "folder", title: "Kapitel 1: Der Schattenbeginn", icon: "book-open", includeInCompile: true },
      { id: s1Id, parentId: chapterId, order: 1000, type: "text", title: "Szene 1: Nächtlicher Aufbruch", icon: "file-text", includeInCompile: true },
      { id: s2Id, parentId: chapterId, order: 2000, type: "text", title: "Szene 2: Das verlassene Tor", icon: "file-text", includeInCompile: true },
      { id: s3Id, parentId: chapterId, order: 3000, type: "text", title: "Szene 3: Flüstern im Nebel", icon: "file-text", includeInCompile: true },
      { id: s4Id, parentId: chapterId, order: 4000, type: "text", title: "Szene 4: Die Begegnung", icon: "file-text", includeInCompile: true, statusId: "st_in_arbeit", labelId: "lbl_kapitel" },
      { id: s5Id, parentId: chapterId, order: 5000, type: "text", title: "Szene 5: Das Archivgewölbe", icon: "file-text", includeInCompile: true },
      { id: "n_chars", parentId: null, order: 2000, type: "folder", title: "Figuren & Charaktere", icon: "users", includeInCompile: false },
      { id: "n_world", parentId: null, order: 3000, type: "folder", title: "Weltenbau & Schauplätze", icon: "globe", includeInCompile: false },
      { id: "n_res", parentId: null, order: 4000, type: "folder", title: "Recherche & Notizen", icon: "library", includeInCompile: false },
      { id: "n_trash", parentId: null, order: 999999, type: "trash", title: "Papierkorb", icon: "trash-2", includeInCompile: false },
    ],
  };

  const docs: Record<string, string> = {
    [s1Id]: "<p>Der kalte Herbstwind strich durch die verwinkelten Gassen der Altstadt.</p>",
    [s2Id]: "<p>Vor dem rostigen Eisentor hielt Elena inne und horchte in die Stille.</p>",
    [s3Id]: "<p>Ein leises Rascheln ließ sie herumfahren. Nichts zu sehen, nur aufziehender Nebel.</p>",
    [s4Id]: "<p><strong>Kapitel 1 Szene 4:</strong> Elena trat an den Laternenpfahl. Der Informant nickte knapp und überreichte ihr das versiegelte Dokument.</p>",
    [s5Id]: "<p><strong>Kapitel 1 Szene 5:</strong> Die schwere Eichentür zum Archivgewölbe gab nur widerwillig nach. Hier unten lagerte das Wissen dreier Jahrhunderte.</p>",
  };

  const metas: Record<string, DocumentMeta> = {
    [s4Id]: {
      nodeId: s4Id,
      synopsis: "Elena trifft ihren Informanten an der Laterne und erhält das versiegelte Dokument.",
      notes: "Wichtige Schlüsselszene: Lichtstimmung und Nebel betonen.",
      keywords: ["Elena", "Laterne", "Geheimnis"],
      targets: { targetWords: 1200 },
      custom: { pov: "Elena Vance", location: "Marktplatz" },
    },
  };

  const codex: CodexEntry[] = [
    {
      id: "cdx_elena",
      category: "character",
      name: "Elena Vance",
      aliases: ["Die Sucherin"],
      tags: ["Hauptfigur"],
      fields: { Rolle: "Protagonistin", Alter: "28" },
      body: "Protagonistin und Archivarin.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as CodexEntry,
  ];

  return { project, binder, docs, metas, codex, docId: s1Id };
}

// Fallback empty instances
const emptyInit = createEmptyProjectData("Neues Projekt");
export const mockProject: Project = emptyInit.project;
export const mockBinder: Binder = emptyInit.binder;
export const mockDocs: Record<string, string> = emptyInit.docs;
export const mockMetas: Record<string, DocumentMeta> = emptyInit.metas;
export const mockCodex: CodexEntry[] = emptyInit.codex;

export const mockSnapshots: Record<string, { meta: SnapshotMeta; body: string }[]> = {};

export const mockHistorySummary: HistorySummary = {
  totalWordsWritten: 0,
  currentStreakDays: 0,
  todayWords: 0,
  records: [],
};
