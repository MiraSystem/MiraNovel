import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../utils/isTauri";

export interface SynonymRecord {
  word: String;
  synonym: string;
  group_id: string;
  register?: string;
}

export interface ImportResult {
  success: boolean;
  target_path: string;
  groups_count: number;
  terms_count: number;
  message: string;
}

export const dictionaryManagerApi = {
  async parsePreview(content: string, format: string, language: string): Promise<SynonymRecord[]> {
    if (!isTauri()) {
      const records: SynonymRecord[] = [];
      const lines = content.split("\n");
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(",");
        if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
          records.push({
            word: parts[0].trim(),
            synonym: parts[1].trim(),
            group_id: parts[2]?.trim() || `pair:${i}`,
          });
        }
      }
      return records;
    }
    return await invoke<SynonymRecord[]>("dictionary_parse_preview", {
      content,
      format,
      language,
    });
  },

  async createDatabase(params: {
    targetPath: string;
    language: string;
    content: string;
    format: string;
    source: string;
    license: string;
    sourceUrl: string;
    overwrite: boolean;
  }): Promise<ImportResult> {
    if (!isTauri()) {
      return {
        success: true,
        target_path: params.targetPath,
        groups_count: 5,
        terms_count: 10,
        message: `[Simulation] Wörterbuch ${params.targetPath} erstellt.`,
      };
    }
    return await invoke<ImportResult>("dictionary_create_database", {
      targetPath: params.targetPath,
      language: params.language,
      content: params.content,
      format: params.format,
      source: params.source,
      license: params.license,
      sourceUrl: params.sourceUrl,
      overwrite: params.overwrite,
    });
  },

  async getDefaultTargetPath(lang: string): Promise<string> {
    if (!isTauri()) {
      const short = lang.toLowerCase().startsWith("tr") ? "tr" : lang.toLowerCase().startsWith("de") ? "de" : "en";
      return `resources/dict/${short}/dilek_${short}.db`;
    }
    return await invoke<string>("dictionary_get_default_target_path", { lang });
  },
};

