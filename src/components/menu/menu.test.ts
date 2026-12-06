import { describe, it, expect } from "vitest";
import { formatShortcut, formatSpecialKey } from "./shortcutUtils";
import { createMenuDefinition } from "./menuDefinition";
import { MenuActions, MenuState } from "./menuTypes";

describe("Hamburger Main Menu", () => {
  it("formats Windows and Mac shortcuts accurately", () => {
    const shortcut = { key: "S", ctrlOrCmd: true };
    expect(formatShortcut(shortcut, false, false)).toBe("Ctrl+S");
    expect(formatShortcut(shortcut, false, true)).toBe("Strg+S");
    expect(formatShortcut(shortcut, true, false)).toBe("⌘S");

    const complex = { key: "E", ctrlOrCmd: true, shift: true };
    expect(formatShortcut(complex, false, false)).toBe("Ctrl+Shift+E");
    expect(formatShortcut(complex, false, true)).toBe("Strg+Umschalt+E");
    expect(formatShortcut(complex, true, false)).toBe("⌘⇧E");
  });

  it("formats special keys correctly on Mac and Windows/Linux", () => {
    expect(formatSpecialKey("ArrowUp", false, false)).toBe("↑");
    expect(formatSpecialKey("Enter", true, false)).toBe("↩");
    expect(formatSpecialKey("Enter", false, false)).toBe("Enter");
    expect(formatSpecialKey("Delete", false, true)).toBe("Entf");
    expect(formatSpecialKey("Backspace", false, true)).toBe("Rücktaste");
    expect(formatSpecialKey("Escape", false, false)).toBe("Esc");

    const enterShortcut = { key: "Enter", ctrlOrCmd: true };
    expect(formatShortcut(enterShortcut, true, false)).toBe("⌘↩");
    expect(formatShortcut(enterShortcut, false, true)).toBe("Strg+Enter");
  });

  it("generates all 7 primary sections in correct order", () => {
    const dummyActions: MenuActions = {
      onChangeViewMode: () => {},
    };
    const dummyState: MenuState = {
      hasProject: true,
      hasActiveDoc: true,
    };

    const sections = createMenuDefinition((k) => k, dummyActions, dummyState, "dark");
    expect(sections.length).toBe(7);

    const sectionIds = sections.map((s) => s.id);
    expect(sectionIds).toEqual([
      "file",
      "edit",
      "view",
      "tools",
      "project",
      "settings",
      "help",
    ]);
  });

  it("disables context-dependent items when no project or active document is open", () => {
    const dummyActions: MenuActions = {
      onChangeViewMode: () => {},
    };
    const noProjectState: MenuState = {
      hasProject: false,
      hasActiveDoc: false,
    };

    const sections = createMenuDefinition((k) => k, dummyActions, noProjectState, "dark");
    const fileSection = sections.find((s) => s.id === "file");
    expect(fileSection).toBeDefined();

    const saveItem = fileSection?.items.find((i) => i.id === "save");
    expect(saveItem?.disabled).toBe(true);

    const printItem = fileSection?.items.find((i) => i.id === "print");
    expect(printItem?.disabled).toBe(true);

    const compileItem = fileSection?.items.find((i) => i.id === "compile");
    expect(compileItem?.disabled).toBe(true);
  });

  it("disables items when action callbacks are missing", () => {
    const partialActions: MenuActions = {
      onChangeViewMode: () => {},
      // onSave, onPrint, onUndo not provided
    };
    const activeState: MenuState = {
      hasProject: true,
      hasActiveDoc: true,
    };

    const sections = createMenuDefinition((k) => k, partialActions, activeState, "dark");
    const fileSection = sections.find((s) => s.id === "file");
    const saveItem = fileSection?.items.find((i) => i.id === "save");
    expect(saveItem?.disabled).toBe(true);

    const editSection = sections.find((s) => s.id === "edit");
    const undoItem = editSection?.items.find((i) => i.id === "undo");
    expect(undoItem?.disabled).toBe(true);
  });

  it("reflects checked state for current active view mode", () => {
    const dummyActions: MenuActions = {
      onChangeViewMode: () => {},
    };
    const state: MenuState = {
      hasProject: true,
      hasActiveDoc: true,
      currentViewMode: "editor",
      isCompositionMode: true,
    };

    const sections = createMenuDefinition((k) => k, dummyActions, state, "dark");
    const viewSection = sections.find((s) => s.id === "view");
    const editorItem = viewSection?.items.find((i) => i.id === "view-editor");
    expect(editorItem?.checked).toBe(true);
    expect(editorItem?.role).toBe("menuitemradio");

    const corkboardItem = viewSection?.items.find((i) => i.id === "view-corkboard");
    expect(corkboardItem?.checked).toBe(false);

    const compItem = viewSection?.items.find((i) => i.id === "view-composition");
    expect(compItem?.checked).toBe(true);
    expect(compItem?.role).toBe("menuitemcheckbox");
  });

  it("includes Scene Intelligence submenu under Writing Tools with all sub-navigation items", () => {
    const dummyActions: MenuActions = {
      onChangeViewMode: () => {},
    };
    const activeState: MenuState = {
      hasProject: true,
      hasActiveDoc: true,
    };

    const sections = createMenuDefinition((k) => k, dummyActions, activeState, "dark");
    const toolsSection = sections.find((s) => s.id === "tools");
    expect(toolsSection).toBeDefined();

    const siSubmenu = toolsSection?.items.find((i) => i.id === "scene-intelligence-sub");
    expect(siSubmenu).toBeDefined();
    expect(siSubmenu?.items?.length).toBeGreaterThan(0);

    const subIds = siSubmenu?.items?.map((i) => i.id);
    expect(subIds).toContain("si-context");
    expect(subIds).toContain("si-continuity");
    expect(subIds).toContain("si-bible");
    expect(subIds).toContain("si-characters");
    expect(subIds).toContain("si-locations");
    expect(subIds).toContain("si-research");
  });

  it("contains new-project and open-project in file section and triggers callbacks", () => {
    let newCalled = false;
    let openCalled = false;
    let importCalled = false;
    const actions: MenuActions = {
      onChangeViewMode: () => {},
      onNewProject: () => {
        newCalled = true;
      },
      onOpenProject: () => {
        openCalled = true;
      },
      onImportScrivener: () => {
        importCalled = true;
      },
    };
    const state: MenuState = { hasProject: true, hasActiveDoc: true };

    const sections = createMenuDefinition((k) => k, actions, state, "dark");
    const fileSection = sections.find((s) => s.id === "file");
    const newItem = fileSection?.items.find((i) => i.id === "new-project");
    const openItem = fileSection?.items.find((i) => i.id === "open-project");
    const importItem = fileSection?.items.find((i) => i.id === "import-scrivener");

    expect(newItem).toBeDefined();
    expect(Boolean(newItem?.disabled)).toBe(false);
    expect(openItem).toBeDefined();
    expect(Boolean(openItem?.disabled)).toBe(false);
    expect(importItem).toBeDefined();
    expect(Boolean(importItem?.disabled)).toBe(false);

    newItem?.action?.();
    expect(newCalled).toBe(true);

    openItem?.action?.();
    expect(openCalled).toBe(true);

    importItem?.action?.();
    expect(importCalled).toBe(true);
  });
});
