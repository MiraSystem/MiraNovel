import { invoke } from "@tauri-apps/api/core";

export interface CatalogPackage {
  id: string;
  language_code: string;
  language_name: string;
  version: string;
  download_url: string;
  sha256: string;
  file_size_bytes: number;
  description: string;
  license: string;
  author?: string;
  has_thesaurus: boolean;
  has_spellcheck: boolean;
}

export interface Catalog {
  version: string;
  repository: string;
  packages: CatalogPackage[];
}

export interface InstalledDictionaryInfo {
  id: string;
  language_code: string;
  language_name: string;
  version?: string;
  is_installed: boolean;
  has_thesaurus: boolean;
  has_spellcheck: boolean;
  thesaurus_path?: string;
  aff_path?: string;
  dic_path?: string;
  license?: string;
  update_available: boolean;
}

export const dictionaryDistributionApi = {
  async fetchCatalog(catalogUrl?: string): Promise<Catalog> {
    return await invoke<Catalog>("dictionary_distribution_fetch_catalog", { catalogUrl });
  },

  async listInstalled(catalog?: Catalog): Promise<InstalledDictionaryInfo[]> {
    return await invoke<InstalledDictionaryInfo[]>("dictionary_distribution_list_installed", {
      catalog,
    });
  },

  async installPackage(pkg: CatalogPackage): Promise<string> {
    return await invoke<string>("dictionary_distribution_install", { pkg });
  },

  async uninstallPackage(pkgId: string): Promise<string> {
    return await invoke<string>("dictionary_distribution_uninstall", { pkgId });
  },
};

