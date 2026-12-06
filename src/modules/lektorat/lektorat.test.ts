import { describe, it, expect, beforeEach } from "vitest";
import { moduleRegistry } from "../../core/moduleRegistry";
import { registerLektoratModule } from "./index";

describe("Lektorat Module & Registry", () => {
  beforeEach(() => {
    moduleRegistry.unregister("lektorat");
  });

  it("registers lektorat module into moduleRegistry", () => {
    expect(moduleRegistry.getModule("lektorat")).toBeUndefined();
    registerLektoratModule();
    const mod = moduleRegistry.getModule("lektorat");
    expect(mod).toBeDefined();
    expect(mod?.name).toBe("Lektorat Pro");
    expect(mod?.navigationSlots?.length).toBe(1);
    expect(mod?.navigationSlots?.[0].id).toBe("lektorat-panel");
  });

  it("exposes registered navigation slots", () => {
    registerLektoratModule();
    const navSlots = moduleRegistry.getNavigationSlots();
    expect(navSlots.some((s) => s.id === "lektorat-panel")).toBe(true);
  });
});
