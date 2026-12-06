/**
 * Schlanke Modul-Registry für MiraNovel.
 * Ermöglicht die Entkopplung von Kern-App und Modulen wie Lektorat Pro.
 */

export interface ModuleNavigationSlot {
  id: string;
  labelKey: string;
  defaultLabel: string;
  iconName: string;
  requiredFeature?: string;
  component: React.ComponentType;
}

export interface ModuleEditorExtensionSlot {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extension: any;
}

export interface ModuleDefinition {
  id: string;
  name: string;
  navigationSlots?: ModuleNavigationSlot[];
  editorExtensionSlots?: ModuleEditorExtensionSlot[];
}

const registeredModules: Map<string, ModuleDefinition> = new Map();

export const moduleRegistry = {
  register(module: ModuleDefinition): void {
    registeredModules.set(module.id, module);
  },

  unregister(moduleId: string): void {
    registeredModules.delete(moduleId);
  },

  getModule(moduleId: string): ModuleDefinition | undefined {
    return registeredModules.get(moduleId);
  },

  getAllModules(): ModuleDefinition[] {
    return Array.from(registeredModules.values());
  },

  getNavigationSlots(): ModuleNavigationSlot[] {
    const slots: ModuleNavigationSlot[] = [];
    for (const mod of registeredModules.values()) {
      if (mod.navigationSlots) {
        slots.push(...mod.navigationSlots);
      }
    }
    return slots;
  },

  getEditorExtensions(): ModuleEditorExtensionSlot[] {
    const slots: ModuleEditorExtensionSlot[] = [];
    for (const mod of registeredModules.values()) {
      if (mod.editorExtensionSlots) {
        slots.push(...mod.editorExtensionSlots);
      }
    }
    return slots;
  },
};
