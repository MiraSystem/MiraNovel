import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { useAutoBackup } from "./useAutoBackup";
import { projectApi } from "../api/projectApi";
import { Project } from "../types/project";

vi.mock("../api/projectApi", () => ({
  projectApi: {
    createBackup: vi.fn().mockResolvedValue("/path/to/backup.zip"),
  },
}));

describe("useAutoBackup hook", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockProject: Project = {
    formatVersion: 1,
    id: "proj_1",
    title: "Test Roman",
    author: "Autor",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    settings: {
      defaultLanguage: "de-DE",
      typography: { smartQuotes: "germanDouble", smartDashes: true },
      autoSaveIntervalSeconds: 2,
      backup: {
        enabled: true,
        intervalMinutes: 10,
        maxBackups: 5,
      },
    },
    labels: [],
    statuses: [],
  };

  it("does not trigger backup when saveStatus is not 'saved'", () => {
    const TestComponent = () => {
      useAutoBackup(mockProject, "/projects/novel", "saving");
      return <div>Test</div>;
    };

    renderToStaticMarkup(<TestComponent />);
    vi.advanceTimersByTime(15 * 60 * 1000);
    expect(projectApi.createBackup).not.toHaveBeenCalled();
  });

  it("does not trigger backup when disabled in settings", () => {
    const disabledProject: Project = {
      ...mockProject,
      settings: {
        ...mockProject.settings,
        backup: { ...mockProject.settings.backup, enabled: false },
      },
    };

    const TestComponent = () => {
      useAutoBackup(disabledProject, "/projects/novel", "saved");
      return <div>Test</div>;
    };

    renderToStaticMarkup(<TestComponent />);
    vi.advanceTimersByTime(15 * 60 * 1000);
    expect(projectApi.createBackup).not.toHaveBeenCalled();
  });
});
