import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getLastProject,
  setLastProject,
  getRecentProjects,
  addRecentProject,
  removeRecentProject,
  clearRecentProjects,
  normalizeProjectPath,
  isValidRecentProject,
} from "./recentProjects";

describe("recentProjects manager", () => {
  let store: Record<string, string> = {};
  let originalLocalStorage: any;

  beforeEach(() => {
    store = {};
    clearRecentProjects();
    originalLocalStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, val: string) => {
        store[key] = val;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };
  });

  afterEach(() => {
    clearRecentProjects();
    (globalThis as any).localStorage = originalLocalStorage;
  });

  describe("Base functionality", () => {
    it("returns null when no last project is stored", () => {
      expect(getLastProject()).toBeNull();
      expect(getRecentProjects()).toEqual([]);
    });

    it("stores and retrieves the last project correctly", () => {
      setLastProject("F:/MiraSystems/TestRoman.miranovel", "Test Roman");
      const last = getLastProject();
      expect(last).not.toBeNull();
      expect(last?.path).toBe("F:/MiraSystems/TestRoman.miranovel");
      expect(last?.title).toBe("Test Roman");

      const recents = getRecentProjects();
      expect(recents.length).toBe(1);
      expect(recents[0].path).toBe("F:/MiraSystems/TestRoman.miranovel");
    });

    it("limits recents to max items and brings newer projects to top", () => {
      for (let i = 1; i <= 8; i++) {
        addRecentProject(`F:/MiraSystems/Roman${i}.miranovel`, `Roman ${i}`);
      }
      const recents = getRecentProjects();
      expect(recents.length).toBe(6);
      expect(recents[0].title).toBe("Roman 8");
    });

    it("removes recent project and updates last project", () => {
      setLastProject("F:/MiraSystems/Buch1.miranovel", "Buch 1");
      setLastProject("F:/MiraSystems/Buch2.miranovel", "Buch 2");

      removeRecentProject("F:/MiraSystems/Buch2.miranovel");
      const recents = getRecentProjects();
      expect(recents.length).toBe(1);
      expect(recents[0].title).toBe("Buch 1");
      expect(getLastProject()?.title).toBe("Buch 1");
    });
  });

  describe("Cross-Platform Path Normalization & Deduplication", () => {
    it("normalizes Windows backslashes, trailing slashes and drive letters", () => {
      expect(normalizeProjectPath("c:\\users\\kemal\\roman\\")).toBe("C:/users/kemal/roman");
      expect(normalizeProjectPath("/home/kemal/novel///")).toBe("/home/kemal/novel");
      expect(normalizeProjectPath("  D:/projects/book  ")).toBe("D:/projects/book");
    });

    it("treats paths with different slashes or trailing slashes as identical duplicates", () => {
      addRecentProject("C:\\Books\\Fantasy\\", "Fantasy Roman");
      addRecentProject("c:/Books/Fantasy", "Fantasy Roman Neu");

      const recents = getRecentProjects();
      expect(recents.length).toBe(1);
      expect(recents[0].title).toBe("Fantasy Roman Neu");
      expect(recents[0].path).toBe("C:/Books/Fantasy");
    });
  });

  describe("Schema Validation & Error Handling", () => {
    it("validates recent project object integrity", () => {
      expect(isValidRecentProject({ path: "/a/b", title: "Test" })).toBe(true);
      expect(isValidRecentProject({ path: "", title: "Test" })).toBe(false);
      expect(isValidRecentProject({ path: "/a/b", title: "" })).toBe(false);
      expect(isValidRecentProject(null)).toBe(false);
      expect(isValidRecentProject("not an object")).toBe(false);
    });

    it("handles corrupted JSON in localStorage without throwing", () => {
      store["miranovel_recent_projects"] = "CORRUPTED_JSON{";
      store["miranovel_last_project"] = "CORRUPTED_LAST_PROJECT{";

      expect(getRecentProjects()).toEqual([]);
      expect(getLastProject()).toBeNull();
    });

    it("filters out invalid items in project list", () => {
      store["miranovel_recent_projects"] = JSON.stringify([
        { path: "/valid/path", title: "Valid Title" },
        { path: "", title: "Empty path" },
        null,
        123,
        { path: "/valid2", title: "" }, // empty title
      ]);

      const recents = getRecentProjects();
      expect(recents.length).toBe(1);
      expect(recents[0].path).toBe("/valid/path");
    });

    it("works reliably in memory when localStorage throws errors", () => {
      (globalThis as any).localStorage = {
        getItem: () => {
          throw new Error("QuotaExceeded");
        },
        setItem: () => {
          throw new Error("QuotaExceeded");
        },
        removeItem: () => {
          throw new Error("QuotaExceeded");
        },
      };

      setLastProject("/mem/book.miranovel", "Memory Book");
      expect(getLastProject()?.title).toBe("Memory Book");
      expect(getRecentProjects().length).toBe(1);
      expect(getRecentProjects()[0].title).toBe("Memory Book");
    });
  });
});
