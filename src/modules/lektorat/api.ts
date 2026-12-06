import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../../components/settings/isTauri";
import {
  AnalyzeRequest,
  AnalyzeResponse,
  LektoratModuleSettings,
  LektoratStatus,
} from "./types";

export const lektoratApi = {
  async getStatus(): Promise<LektoratStatus> {
    if (!isTauri()) {
      return {
        features: ["core", "lektorat.pro", "lektorat.spellcheck", "lektorat.grammar", "lektorat.style"],
        lektoratProEnabled: true,
        engines: { spell: "unavailable", grammar: "unavailable", style: "unavailable" },
      };
    }
    return invoke<LektoratStatus>("lektorat_get_status");
  },

  async analyze(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    if (!isTauri()) {
      return {
        requestId: request.requestId,
        issues: [],
        engines: { spell: "disabled", grammar: "disabled", style: "disabled" },
      };
    }
    return invoke<AnalyzeResponse>("lektorat_analyze", { request });
  },

  async cancel(requestId: string): Promise<void> {
    if (!isTauri()) return;
    return invoke<void>("lektorat_cancel", { requestId });
  },

  async dictAdd(scope: "user" | "project", lang: string, word: string, projectPath?: string): Promise<void> {
    return invoke<void>("lektorat_dict_add", { scope, lang, word, projectPath });
  },

  async dictRemove(scope: "user" | "project", lang: string, word: string, projectPath?: string): Promise<void> {
    return invoke<void>("lektorat_dict_remove", { scope, lang, word, projectPath });
  },

  async dictList(scope: "user" | "project", lang: string, projectPath?: string): Promise<string[]> {
    return invoke<string[]>("lektorat_dict_list", { scope, lang, projectPath });
  },

  async ignoreAdd(projectPath: string, fingerprint: string): Promise<void> {
    return invoke<void>("lektorat_ignore_add", { projectPath, fingerprint });
  },

  async ignoreRemove(projectPath: string, fingerprint: string): Promise<void> {
    return invoke<void>("lektorat_ignore_remove", { projectPath, fingerprint });
  },

  async ignoreList(projectPath: string): Promise<string[]> {
    return invoke<string[]>("lektorat_ignore_list", { projectPath });
  },

  async engineInstall(): Promise<string> {
    return invoke<string>("lektorat_engine_install");
  },

  async engineRemove(): Promise<string> {
    return invoke<string>("lektorat_engine_remove");
  },

  async engineStatus(): Promise<string> {
    return invoke<string>("lektorat_engine_status");
  },

  async packsList(): Promise<string[]> {
    return invoke<string[]>("lektorat_packs_list");
  },

  async settingsGet(): Promise<LektoratModuleSettings> {
    return invoke<LektoratModuleSettings>("lektorat_settings_get");
  },

  async settingsSet(settings: LektoratModuleSettings): Promise<void> {
    return invoke<void>("lektorat_settings_set", { settings });
  },

  async checkFeature(feature: string): Promise<boolean> {
    return invoke<boolean>("lektorat_check_feature", { feature });
  },
};
