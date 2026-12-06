import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../utils/isTauri";

export interface LanguageComponent {
  type: "spelling" | "thesaurus";
  provider: string;
  version: string;
  source: string;
  url: string;
  sha256: string;
  license: string;
  file_size_bytes?: number;
}

export interface CatalogLanguage {
  code: string;
  name: string;
  components: LanguageComponent[];
}

export interface HunspellCatalogV2 {
  schema_version: number;
  languages: CatalogLanguage[];
}

export interface DictionaryStatus {
  code: string;
  name: string;
  spelling_installed: boolean;
  spelling_version?: string;
  spelling_source?: string;
  spelling_license?: string;
  thesaurus_installed: boolean;
  thesaurus_version?: string;
  thesaurus_source?: string;
  thesaurus_license?: string;
  aff_path?: string;
  dic_path?: string;
  db_path?: string;
}

const FALLBACK_LANGUAGES: CatalogLanguage[] = [
  {
    code: "de-DE",
    name: "Deutsch (Deutschland)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/de/index.dic",
        sha256: "",
        license: "GPL-2.0 / LGPL-2.1",
        file_size_bytes: 1118194,
      },
      {
        type: "thesaurus",
        provider: "sqlite",
        version: "1.0.0",
        source: "OpenThesaurus",
        url: "",
        sha256: "",
        license: "LGPL-2.1 / CC-BY-SA-4.0",
        file_size_bytes: 25214976,
      },
    ],
  },
  {
    code: "tr-TR",
    name: "Türkçe (Türkiye)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/tr/index.dic",
        sha256: "",
        license: "GPL-2.0 / LGPL-2.1",
        file_size_bytes: 9117192,
      },
      {
        type: "thesaurus",
        provider: "sqlite",
        version: "1.0.0",
        source: "Dilek Sözlük",
        url: "",
        sha256: "",
        license: "Eigene Lizenz",
        file_size_bytes: 40312832,
      },
    ],
  },
  {
    code: "en-US",
    name: "English (United States)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/en/index.dic",
        sha256: "",
        license: "BSD-like",
        file_size_bytes: 860381,
      },
    ],
  },
  {
    code: "en-GB",
    name: "English (United Kingdom)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/en-GB/index.dic",
        sha256: "",
        license: "LGPL-2.1 / MPL-1.1",
        file_size_bytes: 890000,
      },
    ],
  },
  {
    code: "fr-FR",
    name: "Français (France)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/fr/index.dic",
        sha256: "",
        license: "MPL-2.0",
      },
    ],
  },
  {
    code: "es-ES",
    name: "Español (España)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/es/index.dic",
        sha256: "",
        license: "GPL-3.0",
      },
    ],
  },
  {
    code: "it-IT",
    name: "Italiano (Italia)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/it/index.dic",
        sha256: "",
        license: "GPL-3.0",
      },
    ],
  },
  {
    code: "pt-BR",
    name: "Português (Brasil)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/pt-BR/index.dic",
        sha256: "",
        license: "LGPL-2.1",
      },
    ],
  },
  {
    code: "nl-NL",
    name: "Nederlands (Nederland)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/nl/index.dic",
        sha256: "",
        license: "BSD-2-Clause",
      },
    ],
  },
  {
    code: "pl-PL",
    name: "Polski (Polska)",
    components: [
      {
        type: "spelling",
        provider: "hunspell",
        version: "1.0.0",
        source: "wooorm/dictionaries",
        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/pl/index.dic",
        sha256: "",
        license: "GPL-3.0",
      },
    ],
  },
];

export const hunspellApi = {
  async getCatalog(catalogUrl?: string): Promise<HunspellCatalogV2> {
    if (isTauri()) {
      try {
        return await invoke<HunspellCatalogV2>("dictionary_hunspell_get_catalog", {
          catalogUrl,
        });
      } catch (err) {
        console.warn("[hunspellApi] invoke dictionary_hunspell_get_catalog failed:", err);
      }
    }

    return {
      schema_version: 2,
      languages: FALLBACK_LANGUAGES,
    };
  },

  async listStatus(catalog?: HunspellCatalogV2): Promise<DictionaryStatus[]> {
    if (isTauri()) {
      try {
        return await invoke<DictionaryStatus[]>("dictionary_hunspell_list_status", {
          catalog,
        });
      } catch (err) {
        console.warn("[hunspellApi] invoke dictionary_hunspell_list_status failed:", err);
      }
    }

    const cat = catalog || { schema_version: 2, languages: FALLBACK_LANGUAGES };
    return cat.languages.map((l) => ({
      code: l.code,
      name: l.name,
      spelling_installed: l.code === "de-DE" || l.code === "tr-TR" || l.code === "en-US",
      spelling_version: "1.0.0",
      spelling_source: "wooorm/dictionaries",
      spelling_license: "GPL/LGPL/BSD",
      thesaurus_installed: l.code === "de-DE" || l.code === "tr-TR",
      thesaurus_version: "1.0.0",
      thesaurus_source: l.code === "tr-TR" ? "Dilek Sözlük" : "OpenThesaurus",
      thesaurus_license: l.code === "tr-TR" ? "Eigene Lizenz" : "LGPL-2.1",
    }));
  },

  async installComponent(langCode: string, component: LanguageComponent): Promise<string> {
    if (!isTauri()) {
      return `[Simulation] Komponente ${component.provider} für ${langCode} installiert.`;
    }
    return await invoke<string>("dictionary_hunspell_install_component", {
      langCode,
      component,
    });
  },

  async uninstallLanguage(langCode: string): Promise<string> {
    if (!isTauri()) {
      return `[Simulation] Sprache ${langCode} deinstalliert.`;
    }
    return await invoke<string>("dictionary_hunspell_uninstall", {
      langCode,
    });
  },
};

