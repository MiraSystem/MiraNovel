import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import "../i18n/config";
import { DashboardView } from "./DashboardView";
import { BinderNode, Project } from "../types/project";
import { CodexEntry } from "../types/codex";

describe("DashboardView (Manuskript- & Projektübersicht)", () => {
  const mockProject: Project = {
    formatVersion: 1,
    id: "01PROJ_TEST",
    title: "Das Vermächtnis der Schatten",
    subtitle: "Ein epischer Fantasy-Roman",
    author: "Elena Sommer",
    createdAt: "2026-01-01T10:00:00Z",
    updatedAt: "2026-03-15T14:30:00Z",
    settings: {
      defaultLanguage: "de-DE",
      typography: { smartQuotes: "germanDouble", smartDashes: true },
      autoSaveIntervalSeconds: 2,
      backup: { enabled: true, intervalMinutes: 30, maxBackups: 10 },
    },
    labels: [{ id: "l1", name: "Hauptplot", color: "#3b82f6" }],
    statuses: [
      { id: "st1", name: "In Arbeit", color: "#eab308" },
      { id: "st2", name: "Fertig", color: "#22c55e" },
    ],
  };

  const mockNodes: BinderNode[] = [
    { id: "n_ms", parentId: null, order: 1000, type: "folder", title: "Manuskript", includeInCompile: true },
    { id: "chap_1", parentId: "n_ms", order: 1000, type: "folder", title: "Kapitel 1: Der Schattenbeginn", includeInCompile: true },
    { id: "scene_1", parentId: "chap_1", order: 1000, type: "text", title: "Szene 1: Nächtlicher Aufbruch", statusId: "st2", includeInCompile: true },
    { id: "scene_2", parentId: "chap_1", order: 2000, type: "text", title: "Szene 2: Das verlassene Tor", statusId: "st1", includeInCompile: true },
    { id: "chap_2", parentId: "n_ms", order: 2000, type: "folder", title: "Kapitel 2: Der Pakt", includeInCompile: true },
    { id: "scene_3", parentId: "chap_2", order: 1000, type: "text", title: "Szene 3: Im Kerzenlicht", statusId: "st1", includeInCompile: false },
    { id: "n_chars", parentId: null, order: 2000, type: "folder", title: "Figuren & Charaktere", includeInCompile: false },
    { id: "n_world", parentId: null, order: 3000, type: "folder", title: "Weltenbau & Schauplätze", includeInCompile: false },
  ];

  const mockCodexEntries: CodexEntry[] = [
    {
      id: "char_1",
      category: "character",
      name: "Valeria Mondstein",
      aliases: ["Die Klingenmagierin"],
      tags: ["Magiebegabt"],
      fields: { role: "protagonist", occupation: "Arkanistin" },
      body: "Heldin der Geschichte.",
    },
    {
      id: "char_2",
      category: "character",
      name: "Lord Malakor",
      aliases: ["Der Schattenfürst"],
      tags: ["Antimagie"],
      fields: { role: "antagonist", occupation: "Herrscher der Finsternis" },
      body: "Gegenspieler.",
    },
    {
      id: "loc_1",
      category: "location",
      name: "Zitadelle von Aethelgard",
      aliases: [],
      tags: ["Festung"],
      fields: { locationType: "settlement" },
      body: "Uralte Bergfeste.",
    },
    {
      id: "faction_1",
      category: "faction",
      name: "Orden der Silberwächter",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    },
    {
      id: "lore_1",
      category: "lore",
      name: "Die Chronik der Asche",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    },
    {
      id: "item_1",
      category: "item",
      name: "Seelenklinge",
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    },
  ];

  it("renders project title, author, language, and metadata metrics correctly", () => {
    const html = renderToStaticMarkup(
      <DashboardView
        project={mockProject}
        nodes={mockNodes}
        codexEntries={mockCodexEntries}
        totalWordCount={12500}
        onSelectNode={vi.fn()}
      />
    );

    // Header & Basisdaten
    expect(html).toContain("Das Vermächtnis der Schatten");
    expect(html).toContain("Elena Sommer");
    expect(html).toContain("de-DE");
    expect(html).toContain("Datensicherung aktiv");

    // Umfangsschätzungen
    expect(html).toContain("Normseiten");
    expect(html).toContain("~50"); // 12500 / 250
    expect(html).toContain("Buchseiten");
    expect(html).toContain("~42"); // 12500 / 300
    expect(html).toContain("Lesezeit");
    expect(html).toContain("~63"); // 12500 / 200
  });

  it("renders writing statistics, chapters, scenes and progress metrics", () => {
    const html = renderToStaticMarkup(
      <DashboardView
        project={mockProject}
        nodes={mockNodes}
        codexEntries={mockCodexEntries}
        totalWordCount={12500}
        onSelectNode={vi.fn()}
      />
    );

    // Gesamtwortzahl & Tagesziel
    expect(html).toContain("12.500");
    expect(html).toContain("Ziel: 50.000 Wörter");
    expect(html).toContain("Tagesziel");

    // Manuskript-Gliederung
    expect(html).toContain("2"); // 2 Kapitel
    expect(html).toContain("Kapitel");
    expect(html).toContain("3 Szenen");
    expect(html).toContain("2 im Druck"); // 2 included in compile
  });

  it("renders the comprehensive Atlas & Story Bible summary with categories, key characters, and locations", () => {
    const html = renderToStaticMarkup(
      <DashboardView
        project={mockProject}
        nodes={mockNodes}
        codexEntries={mockCodexEntries}
        totalWordCount={12500}
        onSelectNode={vi.fn()}
      />
    );

    // Kategorien
    expect(html).toContain("Atlas &amp; Story Bible Zusammenfassung");
    expect(html).toContain("Valeria Mondstein");
    expect(html).toContain("Arkanistin");
    expect(html).toContain("Lord Malakor");
    expect(html).toContain("Herrscher der Finsternis");
    expect(html).toContain("Zitadelle von Aethelgard");

    // Weiterschreiben Button & Kürzliche Szenen
    expect(html).toContain("Weiterschreiben");
    expect(html).toContain("Szene 1: Nächtlicher Aufbruch");
    expect(html).toContain("Szene 2: Das verlassene Tor");
    expect(html).toContain("Szenen nach Status");
  });
});
