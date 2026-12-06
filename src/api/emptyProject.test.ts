import { describe, it, expect } from "vitest";
import { createEmptyProjectData } from "./mockData";
import { projectApi } from "./projectApi";

describe("createEmptyProjectData (Leeres Projekt)", () => {
  it("erstellt genau 2 Kapitel mit je 1 leeren Szene, ohne Figuren und ohne Orte", () => {
    const data = createEmptyProjectData("Mein Roman", "Autor Name");

    expect(data.project.title).toBe("Mein Roman");
    expect(data.project.subtitle).toBe("");
    expect(data.project.author).toBe("Autor Name");

    const manuscript = data.binder.nodes.find((n) => n.id === "n_ms");
    expect(manuscript).toBeDefined();

    // 2 Kapitel im Manuskript
    const chapters = data.binder.nodes.filter((n) => n.parentId === "n_ms" && n.type === "folder");
    expect(chapters).toHaveLength(2);
    expect(chapters[0].title).toBe("Kapitel 1");
    expect(chapters[1].title).toBe("Kapitel 2");

    // In jedem Kapitel genau 1 Szene
    const scenesChap1 = data.binder.nodes.filter((n) => n.parentId === chapters[0].id);
    expect(scenesChap1).toHaveLength(1);
    expect(scenesChap1[0].title).toBe("Szene 1");
    expect(scenesChap1[0].type).toBe("text");

    const scenesChap2 = data.binder.nodes.filter((n) => n.parentId === chapters[1].id);
    expect(scenesChap2).toHaveLength(1);
    expect(scenesChap2[0].title).toBe("Szene 1");
    expect(scenesChap2[0].type).toBe("text");

    // Beide Szenen müssen absolut leer sein
    expect(data.docs[scenesChap1[0].id]).toBe("");
    expect(data.docs[scenesChap2[0].id]).toBe("");

    // Keine Figuren im Binder
    const charsFolder = data.binder.nodes.find((n) => n.id === "n_chars");
    expect(charsFolder).toBeDefined();
    const charsChildren = data.binder.nodes.filter((n) => n.parentId === charsFolder?.id);
    expect(charsChildren).toHaveLength(0);

    // Keine Schauplätze/Orte im Binder
    const worldFolder = data.binder.nodes.find((n) => n.id === "n_world");
    expect(worldFolder).toBeDefined();
    const worldChildren = data.binder.nodes.filter((n) => n.parentId === worldFolder?.id);
    expect(worldChildren).toHaveLength(0);

    // Codex muss komplett leer sein (keine Figuren, keine Orte)
    expect(data.codex).toHaveLength(0);
  });

  it("projectApi.createProject liefert im Web-Fallback ein leeres Projekt mit 2 Kapiteln und leeren Szenen", async () => {
    const projectPath = await projectApi.createProject("/tmp", "TestRoman");
    const [project, binder] = await projectApi.openProject(projectPath);

    expect(project.title).toBe("TestRoman");
    expect(project.subtitle).toBe("");

    const chapters = binder.nodes.filter((n) => n.parentId === "n_ms" && n.type === "folder");
    expect(chapters).toHaveLength(2);

    const scenes1 = binder.nodes.filter((n) => n.parentId === chapters[0].id);
    expect(scenes1).toHaveLength(1);

    const [doc] = await projectApi.loadDocument(projectPath, scenes1[0].id);
    expect(doc.body).toBe("");

    const codex = await projectApi.listCodexEntries(projectPath);
    expect(codex).toHaveLength(0);
  });
});
