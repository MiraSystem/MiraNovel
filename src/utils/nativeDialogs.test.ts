import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickNativeFolder, pickProjectFolder, pickProjectFile } from "./nativeDialogs";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));

describe("native folder selection", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
    vi.stubGlobal("fetch", vi.fn());
    invoke.mockReset();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("returns an absolute project folder path including spaces", async () => {
    const path = "/tmp/Meine Projekte/Beispielroman.miranovel";
    invoke.mockResolvedValue(path);
    expect(await pickNativeFolder("Projekt öffnen", { defaultPath: "/tmp/Meine Projekte" })).toBe(path);
    expect(invoke).toHaveBeenCalledWith("pick_folder", {
      title: "Projekt öffnen",
      defaultPath: "/tmp/Meine Projekte",
    });
  });

  it("supports picking project folders via pickProjectFolder", async () => {
    const path = "/home/user/Dokumente/Roman.miranovel";
    invoke.mockResolvedValue(path);
    expect(await pickProjectFolder("Projektordner auswählen")).toBe(path);
    expect(invoke).toHaveBeenCalledWith("pick_project", {
      title: "Projektordner auswählen",
      defaultPath: undefined,
    });
  });

  it("falls back to plugin:dialog|open if custom command rejects", async () => {
    const path = "/home/user/Dokumente/Roman.miranovel";
    invoke.mockRejectedValueOnce(new Error("Command pick_folder not found"));
    invoke.mockResolvedValueOnce(path);
    expect(await pickNativeFolder("Projekt öffnen", { defaultPath: "/tmp/test" })).toBe(path);
    expect(invoke).toHaveBeenCalledWith("plugin:dialog|open", {
      options: {
        directory: true,
        multiple: false,
        title: "Projekt öffnen",
        defaultPath: "/tmp/test",
      },
    });
  });

  it("keeps native cancellation from starting an HTTP dialog", async () => {
    invoke.mockResolvedValue(null);
    expect(await pickNativeFolder()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("surfaces native errors instead of silently using a browser fallback", async () => {
    invoke.mockRejectedValue(new Error("Dialog nicht verfügbar"));
    await expect(pickNativeFolder()).rejects.toThrow("Dialog nicht verfügbar");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("supports picking project files directly via pickProjectFile without importing", async () => {
    const path = "/home/user/Dokumente/Ywen.miranovel";
    invoke.mockResolvedValue(path);
    expect(await pickProjectFile("Projektdatei auswählen")).toBe(path);
    expect(invoke).toHaveBeenCalledWith("pick_project_file", {
      title: "Projektdatei auswählen",
      defaultPath: undefined,
    });
  });

  it("returns null when pickProjectFile is cancelled", async () => {
    invoke.mockResolvedValue(null);
    expect(await pickProjectFile("Projektdatei auswählen")).toBeNull();
  });
});
