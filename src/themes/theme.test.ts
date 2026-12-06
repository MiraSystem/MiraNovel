import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { applyTheme, getThemeMode, toggleThemeMode } from "./themeManager";

describe("Theme Management System", () => {
  let originalDocument: any;
  let mockDocEl: any;
  let mockBody: any;
  let mockStyles: any;

  beforeEach(() => {
    originalDocument = (globalThis as any).document;
    const createClassList = () => {
      const set = new Set<string>();
      return {
        add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
        remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
        contains: (c: string) => set.has(c),
      };
    };

    mockDocEl = { classList: createClassList() };
    mockBody = { classList: createClassList() };
    mockStyles = null as any;

    (globalThis as any).document = {
      documentElement: mockDocEl,
      body: mockBody,
      getElementById: (id: string) => (mockStyles && mockStyles.id === id ? mockStyles : null),
      createElement: (_tag: string) => {
        mockStyles = { id: "", textContent: "" };
        return mockStyles;
      },
      head: {
        appendChild: () => {},
      },
    };
  });

  afterEach(() => {
    (globalThis as any).document = originalDocument;
  });

  it("determines correct mode for classic and family themes", () => {
    expect(getThemeMode("dark")).toBe("dark");
    expect(getThemeMode("obsidian")).toBe("dark");
    expect(getThemeMode("sepia")).toBe("light");
    expect(getThemeMode("light")).toBe("light");
    expect(getThemeMode("nord")).toBe("dark");

    expect(getThemeMode("feuer-dark")).toBe("dark");
    expect(getThemeMode("feuer-light")).toBe("light");
    expect(getThemeMode("wasser-dark")).toBe("dark");
    expect(getThemeMode("wasser-light")).toBe("light");
  });

  it("toggles theme mode accurately", () => {
    expect(toggleThemeMode("feuer-dark")).toBe("feuer-light");
    expect(toggleThemeMode("feuer-light")).toBe("feuer-dark");
    expect(toggleThemeMode("dark")).toBe("light");
    expect(toggleThemeMode("obsidian")).toBe("light");
    expect(toggleThemeMode("sepia")).toBe("dark");
    expect(toggleThemeMode("light")).toBe("dark");
  });

  it("applies dark theme and injects Tailwind CSS variables", () => {
    applyTheme("obsidian");

    expect(mockDocEl.classList.contains("dark")).toBe(true);
    expect(mockDocEl.classList.contains("theme-obsidian")).toBe(true);
    expect(mockDocEl.classList.contains("mn-themed")).toBe(true);

    expect(mockStyles).toBeDefined();
    expect(mockStyles.textContent).toContain("--mn-surface: #000000");
    expect(mockStyles.textContent).toContain("--color-slate-900: #000000");
    expect(mockStyles.textContent).toContain("--mn-panel: #0D0D0D");
  });

  it("applies light theme like Warmes Buchpergament (sepia) with paper tone", () => {
    applyTheme("sepia");

    expect(mockDocEl.classList.contains("dark")).toBe(false);
    expect(mockDocEl.classList.contains("theme-sepia")).toBe(true);

    expect(mockStyles).toBeDefined();
    expect(mockStyles.textContent).toContain("--color-white: #FBF8F0");
    expect(mockStyles.textContent).toContain("--mn-surface: #F7F1E5");
    expect(mockStyles.textContent).toContain("--color-slate-50: #F7F1E5");
    expect(mockStyles.textContent).toContain("--mn-accent: #96603A");
  });

  it("applies family theme Wasser with teal accents", () => {
    applyTheme("wasser-dark");

    expect(mockDocEl.classList.contains("dark")).toBe(true);
    expect(mockDocEl.classList.contains("theme-wasser-dark")).toBe(true);

    expect(mockStyles.textContent).toContain("--mn-surface: #122023");
    expect(mockStyles.textContent).toContain("--mn-accent: #5CAEB0");
    expect(mockStyles.textContent).toContain("--color-indigo-600: #5CAEB0");
  });
});
