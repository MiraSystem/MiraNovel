import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  loadStoredSettings,
  saveStoredSettings,
  DEFAULT_SETTINGS,
} from "./settingsStorage";
import { AppSettings } from "../types/settings";

describe("settingsStorage", () => {
  let store: Record<string, string> = {};
  let originalLocalStorage: any;

  beforeEach(() => {
    store = {};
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
    (globalThis as any).localStorage = originalLocalStorage;
  });

  it("loads default settings when storage is empty", () => {
    const settings = loadStoredSettings();
    expect(settings.uiLanguage).toBe("de");
    expect(settings.projectLanguage).toBe("de");
    expect(settings.manuscriptLanguage).toBe("de");
    expect(settings.repetitionDistance).toBe(35);
    expect(settings.ai.provider).toBe("ollama");
  });

  it("stores and separates projectLanguage and manuscriptLanguage independently", () => {
    const customSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      uiLanguage: "en",
      projectLanguage: "tr", // Turkish project metadata
      manuscriptLanguage: "de", // German story text
    };

    saveStoredSettings(customSettings);

    expect(store["mira_novel_project_lang"]).toBe("tr");
    expect(store["mira_novel_manuscript_lang"]).toBe("de");

    const loaded = loadStoredSettings();
    expect(loaded.projectLanguage).toBe("tr");
    expect(loaded.manuscriptLanguage).toBe("de");
    expect(loaded.uiLanguage).toBe("en");
  });

  it("falls back to manuscriptLanguage for legacy storage without project_lang", () => {
    store["mira_novel_manuscript_lang"] = "fr";
    delete store["mira_novel_project_lang"];

    const loaded = loadStoredSettings();
    expect(loaded.manuscriptLanguage).toBe("fr");
    expect(loaded.projectLanguage).toBe("fr");
  });

  it("sanitizes corrupted and invalid values in storage", () => {
    store["mira_novel_rep_distance"] = "NOT_A_NUMBER";
    store["mira_novel_custom_fillers"] = "NOT_AN_ARRAY";
    store["mira_novel_ai_settings"] = JSON.stringify({
      provider: "INVALID_PROVIDER",
      model: 12345, // invalid type
    });

    const loaded = loadStoredSettings();
    expect(loaded.repetitionDistance).toBe(35); // fallback
    expect(Array.isArray(loaded.customFillerWords)).toBe(true);
    expect(loaded.customFillerWords?.length).toBe(0);
    expect(loaded.ai.provider).toBe("ollama"); // fallback to default valid provider
  });
});
