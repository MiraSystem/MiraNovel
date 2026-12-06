import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StartupActionCard } from "./StartupActionCard";
import { StartupActions } from "./StartupActions";
import { RecentProjectList } from "./RecentProjectList";
import { StartupModal } from "./StartupModal";
import { FolderPlus } from "lucide-react";

// Mock i18next
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_k: string, fallback: string) => fallback,
    i18n: { language: "de" },
  }),
}));

describe("Startup Components", () => {
  it("renders StartupActionCard with title and description", () => {
    const html = renderToStaticMarkup(
      <StartupActionCard
        icon={FolderPlus}
        title="Neues Projekt"
        description="Leeres Manuskript"
        onClick={() => {}}
        hoverBorderClass="hover:border-indigo-500"
        iconClass="text-indigo-600"
      />
    );
    expect(html).toContain("Neues Projekt");
    expect(html).toContain("Leeres Manuskript");
  });

  it("renders StartupActions with all 4 action cards", () => {
    const html = renderToStaticMarkup(
      <StartupActions
        hasLastProject={true}
        disabled={false}
        onNewProject={() => {}}
        onOpenProject={() => {}}
        onOpenDemo={() => {}}
        onImportScrivener={() => {}}
      />
    );
    expect(html).toContain("Neues Projekt");
    expect(html).toContain("Projekt öffnen");
    expect(html).toContain("Demo-Projekt");
    expect(html).toContain("Scrivener");
  });

  it("renders RecentProjectList with items", () => {
    const items = [
      { path: "/path/to/project1.miranovel", title: "Roman 1", lastOpened: "2026-10-24T12:00:00Z" },
    ];
    const html = renderToStaticMarkup(
      <RecentProjectList
        items={items}
        busyKey={null}
        isBusy={false}
        formatDate={(d) => d}
        onOpen={() => {}}
        onRemove={() => {}}
      />
    );
    expect(html).toContain("Roman 1");
    expect(html).toContain("/path/to/project1.miranovel");
  });

  it("renders StartupModal when open", () => {
    const html = renderToStaticMarkup(
      <StartupModal
        isOpen={true}
        lastProject={{ path: "/path/last.miranovel", title: "Letzter Roman", lastOpened: "2026-10-24T12:00:00Z" }}
        recentProjects={[]}
        onContinueProject={() => {}}
        onNewProject={() => {}}
        onOpenProject={() => {}}
        onImportScrivener={() => {}}
      />
    );
    expect(html).toContain("Letzter Roman");
    expect(html).toContain("Projekt fortsetzen");
  });

  it("returns null when StartupModal is not open", () => {
    const html = renderToStaticMarkup(
      <StartupModal
        isOpen={false}
        lastProject={null}
        recentProjects={[]}
        onContinueProject={() => {}}
        onNewProject={() => {}}
        onOpenProject={() => {}}
        onImportScrivener={() => {}}
      />
    );
    expect(html).toBe("");
  });
});
