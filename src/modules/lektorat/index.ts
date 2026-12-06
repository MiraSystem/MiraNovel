import { moduleRegistry } from "../../core/moduleRegistry";
import { LektoratPanel } from "../../components/lektorat/LektoratPanel";

export function registerLektoratModule(): void {
  moduleRegistry.register({
    id: "lektorat",
    name: "Lektorat Pro",
    navigationSlots: [
      {
        id: "lektorat-panel",
        labelKey: "lektorat.title",
        defaultLabel: "Lektorat",
        iconName: "book-check",
        component: LektoratPanel,
      },
    ],
  });
}

export * from "./types";
export * from "./api";
export * from "./store";
