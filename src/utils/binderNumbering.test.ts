import { describe, it, expect } from "vitest";
import { Binder, BinderNode } from "../types/project";
import {
  smartAddNode,
  isChapterNode,
  isSceneNode,
  nextSequentialNumber,
  getNodeSectionType,
  CHAPTER_ICON,
  SCENE_ICON,
} from "./binderOperations";
import { moveNodeInBinder } from "./binderDragDrop";

const node = (
  over: Partial<BinderNode> & { id: string; title: string; type: BinderNode["type"] }
): BinderNode => ({
  parentId: null,
  order: 1000,
  includeInCompile: true,
  ...over,
});

const manuscript = node({ id: "n_ms", title: "Manuskript", type: "folder", icon: "book" });
const chapter1 = node({ id: "c1", title: "Kapitel 1", type: "folder", parentId: "n_ms", icon: CHAPTER_ICON });
const chapter3 = node({ id: "c3", title: "Kapitel 3", type: "folder", parentId: "n_ms", order: 3000, icon: CHAPTER_ICON });
const scene1 = node({ id: "s1", title: "Szene 1", type: "text", parentId: "c1", icon: SCENE_ICON });
const scene2 = node({ id: "s2", title: "Szene 2", type: "text", parentId: "c1", order: 2000, icon: SCENE_ICON });

describe("Kapitel-/Szenen-Erkennung", () => {
  it("Ordner direkt unter Manuskript ist ein Kapitel", () => {
    const nodes = [manuscript, chapter1, scene1];
    expect(isChapterNode(nodes, chapter1)).toBe(true);
    expect(isChapterNode(nodes, scene1)).toBe(false);
    expect(isChapterNode(nodes, manuscript)).toBe(false);
  });

  it("Textknoten in einem Kapitel ist eine Szene", () => {
    const nodes = [manuscript, chapter1, scene1];
    expect(isSceneNode(nodes, scene1)).toBe(true);
    expect(isSceneNode(nodes, chapter1)).toBe(false);
  });

  it("Ordner in anderen Bereichen (Recherche) ist kein Kapitel", () => {
    const research = node({ id: "n_res", title: "Recherche & Notizen", type: "folder" });
    const researchFolder = node({ id: "r1", title: "Notizen", type: "folder", parentId: "n_res" });
    const nodes = [manuscript, research, researchFolder];
    expect(isChapterNode(nodes, researchFolder)).toBe(false);
  });

  it("aeltere Projekte: Kapitel als Textknoten unter Manuskript bleiben Kapitel", () => {
    const legacyChapter = node({ id: "legacy", title: "Kapitel 1", type: "text", parentId: "n_ms" });
    const nodes = [manuscript, legacyChapter];
    expect(isChapterNode(nodes, legacyChapter)).toBe(true);
    expect(isSceneNode(nodes, legacyChapter)).toBe(false);
  });
});

describe("Fortlaufende Nummerierung", () => {
  it("vergibt die Nummer nach der hoechsten vergebenen", () => {
    const nodes = [manuscript, chapter1, chapter3];
    expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(4);
  });

  it("startet bei 1 wenn noch nichts nummeriert ist", () => {
    const nodes = [manuscript, node({ id: "x", title: "Entwurf", type: "folder", parentId: "n_ms" })];
    expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(1);
  });

  it("verhindert Doppelnummern nach dem Loeschen", () => {
    const nodes = [manuscript, chapter1, chapter3];
    expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(4);
  });

  it("zählt Szenen je Kapitel getrennt", () => {
    const nodes = [manuscript, chapter1, scene1, scene2];
    expect(nextSequentialNumber(nodes, "c1", "Szene")).toBe(3);
    expect(nextSequentialNumber(nodes, "c3", "Szene")).toBe(1);
  });

  describe("Umbenannte Kapitel & Titel ohne Nummern", () => {
    it("ignoriert unnummerierte Titel und zählt bestehende Nummern weiter", () => {
      const prologue = node({ id: "p0", title: "Prolog: Der Anfang", type: "folder", parentId: "n_ms" });
      const nodes = [manuscript, prologue, chapter1, chapter3];
      expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(4);
    });

    it("vergibt 1 wenn ein Kapitel von 'Kapitel 1' zu 'Prolog' umbenannt wurde und keine Nummer mehr existiert", () => {
      const renamed = node({ id: "c1", title: "Prolog", type: "folder", parentId: "n_ms" });
      const nodes = [manuscript, renamed];
      expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(1);
    });

    it("berücksichtigt Lücken in der Nummerierung (z.B. Kapitel 10, Kapitel 25)", () => {
      const c10 = node({ id: "c10", title: "Kapitel 10", type: "folder", parentId: "n_ms" });
      const c25 = node({ id: "c25", title: "Kapitel 25", type: "folder", parentId: "n_ms" });
      const nodes = [manuscript, c10, c25];
      expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(26);
    });
  });

  describe("Gelöschte & verschobene Kapitel/Szenen", () => {
    it("zählt in den Papierkorb verschobene Kapitel nicht mehr unter dem Manuskript", () => {
      // Wenn Kapitel 3 gelöscht wird (parentId -> "n_trash")
      const trashedC3 = { ...chapter3, parentId: "n_trash" };
      const nodes = [manuscript, chapter1, trashedC3];
      // Nun existiert unter n_ms nur Kapitel 1 -> nächste Nummer ist 2
      expect(nextSequentialNumber(nodes, "n_ms", "Kapitel")).toBe(2);
    });

    it("aktualisiert die Zählung korrekt nach Verschieben einer Szene in ein anderes Kapitel", () => {
      const binder: Binder = {
        nodes: [manuscript, chapter1, chapter3, scene1, scene2],
      };
      // Szene 2 von Kapitel 1 nach Kapitel 3 verschieben
      const moved = moveNodeInBinder(binder, "s2", "c3", "inside");
      expect(nextSequentialNumber(moved.nodes, "c1", "Szene")).toBe(2);
      // c3 enthält nun 'Szene 2', die nächste neue Szene in c3 erhält folglich 'Szene 3'
      expect(nextSequentialNumber(moved.nodes, "c3", "Szene")).toBe(3);
    });
  });

  describe("Mehrsprachigkeit (Internationalisierung)", () => {
    it("unterstützt englische Nummerierung ('Chapter 1', 'Scene 1')", () => {
      const enChapter1 = node({ id: "ec1", title: "Chapter 1", type: "folder", parentId: "n_ms" });
      const enChapter2 = node({ id: "ec2", title: "Chapter 2", type: "folder", parentId: "n_ms" });
      const enScene1 = node({ id: "es1", title: "Scene 1", type: "text", parentId: "ec1" });
      const nodes = [manuscript, enChapter1, enChapter2, enScene1];

      expect(nextSequentialNumber(nodes, "n_ms", "Chapter")).toBe(3);
      expect(nextSequentialNumber(nodes, "ec1", "Scene")).toBe(2);
    });

    it("unterstützt französische Nummerierung ('Chapitre 1')", () => {
      const frChapter = node({ id: "fc1", title: "Chapitre 1", type: "folder", parentId: "n_ms" });
      const nodes = [manuscript, frChapter];
      expect(nextSequentialNumber(nodes, "n_ms", "Chapitre")).toBe(2);
    });

    it("unterstützt spanische Nummerierung ('Capítulo 1')", () => {
      const esChapter = node({ id: "es1", title: "Capítulo 1", type: "folder", parentId: "n_ms" });
      const nodes = [manuscript, esChapter];
      expect(nextSequentialNumber(nodes, "n_ms", "Capítulo")).toBe(2);
    });
  });
});

describe("smartAddNode", () => {
  const charactersRoot = node({ id: "n_chars", title: "Figuren & Charaktere", type: "folder" });
  const worldRoot = node({ id: "n_world", title: "Weltenbau & Schauplätze", type: "folder" });
  const researchRoot = node({ id: "n_res", title: "Recherche & Notizen", type: "folder" });

  const binder: Binder = {
    nodes: [manuscript, chapter1, chapter3, scene1, scene2, charactersRoot, worldRoot, researchRoot],
  };

  it("neues Kapitel bekommt Kapitel-Icon und fortlaufende Nummer", () => {
    const { newNode } = smartAddNode(binder, "n_ms");
    expect(newNode.title).toBe("Kapitel 4");
    expect(newNode.type).toBe("folder");
    expect(newNode.icon).toBe(CHAPTER_ICON);
    expect(newNode.icon).not.toBe("folder");
  });

  it("neue Szene bekommt Szenen-Icon und fortlaufende Nummer", () => {
    const { newNode } = smartAddNode(binder, "c1");
    expect(newNode.title).toBe("Szene 3");
    expect(newNode.type).toBe("text");
    expect(newNode.icon).toBe(SCENE_ICON);
    expect(newNode.icon).not.toBe(CHAPTER_ICON);
  });

  it("Szene hinter einer bestehenden Szene landet mit nächster Nummer im selben Kapitel", () => {
    const { newNode } = smartAddNode(binder, "s2");
    expect(newNode.title).toBe("Szene 3");
    expect(newNode.parentId).toBe("c1");
  });

  it("erzeugt neue Figur im Figuren-Bereich mit user-Icon", () => {
    const { newNode } = smartAddNode(binder, "n_chars");
    expect(newNode.title).toBe("Neue Figur 1");
    expect(newNode.parentId).toBe("n_chars");
    expect(newNode.icon).toBe("user");
  });

  it("erzeugt neuen Schauplatz im Weltenbau-Bereich mit map-pin-Icon", () => {
    const { newNode } = smartAddNode(binder, "n_world");
    expect(newNode.title).toBe("Neuer Schauplatz 1");
    expect(newNode.parentId).toBe("n_world");
    expect(newNode.icon).toBe("map-pin");
  });

  it("erzeugt neue Notiz im Recherche-Bereich mit library-Icon", () => {
    const { newNode } = smartAddNode(binder, "n_res");
    expect(newNode.title).toBe("Neue Recherche 1");
    expect(newNode.parentId).toBe("n_res");
    expect(newNode.icon).toBe("library");
  });

  it("ermittelt den Bereichsknotentyp korrekt mit getNodeSectionType", () => {
    expect(getNodeSectionType(binder.nodes, chapter1)).toBe("manuscript");
    expect(getNodeSectionType(binder.nodes, charactersRoot)).toBe("characters");
    expect(getNodeSectionType(binder.nodes, worldRoot)).toBe("world");
    expect(getNodeSectionType(binder.nodes, researchRoot)).toBe("research");
  });
});
