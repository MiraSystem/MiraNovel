use super::hunspell_models::{
    CatalogLanguage, ComponentType, DictionaryStatus, HunspellCatalogV2, LanguageComponent,
};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io;
use std::path::{Path, PathBuf};
use zip::ZipArchive;

pub const DEFAULT_HUNSPELL_CATALOG_URL: &str =
    "https://raw.githubusercontent.com/OlgunBeyaz/MiraNovel-Dictionaries/main/catalog.json";

pub struct HunspellProvider;

impl HunspellProvider {
    pub fn get_user_dict_dir() -> PathBuf {
        if let Ok(custom) = std::env::var("MIRANOVEL_DICT_DIR") {
            let p = PathBuf::from(custom);
            if p.exists() {
                return p;
            }
        }

        if let Some(proj_dirs) = directories::ProjectDirs::from("app", "miranovel", "MiraNovel") {
            let app_data = proj_dirs.data_dir().join("dict");
            if !app_data.exists() {
                let _ = fs::create_dir_all(&app_data);
            }
            return app_data;
        }

        PathBuf::from("resources/dict")
    }

    pub fn get_short_code(code: &str) -> String {
        let lower = code.to_lowercase();
        if lower.starts_with("de") {
            "de".to_string()
        } else if lower.starts_with("en") {
            "en".to_string()
        } else if lower.starts_with("tr") {
            "tr".to_string()
        } else if lower.starts_with("fr") {
            "fr".to_string()
        } else if lower.starts_with("es") {
            "es".to_string()
        } else if lower.starts_with("it") {
            "it".to_string()
        } else if lower.starts_with("pt") {
            "pt".to_string()
        } else if lower.starts_with("nl") {
            "nl".to_string()
        } else if lower.starts_with("pl") {
            "pl".to_string()
        } else {
            lower.replace('-', "_")
        }
    }

    pub async fn fetch_catalog(url: Option<&str>) -> Result<HunspellCatalogV2, String> {
        let catalog_url = url.unwrap_or(DEFAULT_HUNSPELL_CATALOG_URL);
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(15))
            .build()
            .map_err(|e| format!("Client-Fehler: {}", e))?;

        let res = client
            .get(catalog_url)
            .send()
            .await
            .map_err(|e| format!("Katalog-Download fehlgeschlagen: {}", e))?;

        if !res.status().is_success() {
            // Wenn Online-Katalog nicht erreichbar ist, Fallback-Katalog mit den initialen Sprachen liefern
            return Ok(Self::fallback_catalog());
        }

        let text = res
            .text()
            .await
            .map_err(|e| format!("Katalog-Lesefehler: {}", e))?;

        match serde_json::from_str::<HunspellCatalogV2>(&text) {
            Ok(cat) => Ok(cat),
            Err(_) => Ok(Self::fallback_catalog()),
        }
    }

    pub fn fallback_catalog() -> HunspellCatalogV2 {
        let languages = vec![
            CatalogLanguage {
                code: "de-DE".to_string(),
                name: "Deutsch (Deutschland)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/de".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/de/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-2.0 / LGPL-2.1".to_string(),
                        file_size_bytes: Some(1118194),
                    },
                    LanguageComponent {
                        component_type: ComponentType::Thesaurus,
                        provider: "sqlite".to_string(),
                        version: "1.0.0".to_string(),
                        source: "OpenThesaurus".to_string(),
                        url: "".to_string(),
                        sha256: "".to_string(),
                        license: "LGPL-2.1 / CC-BY-SA-4.0".to_string(),
                        file_size_bytes: Some(25214976),
                    },
                ],
            },
            CatalogLanguage {
                code: "en-US".to_string(),
                name: "English (United States)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/en".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/en/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "BSD-like".to_string(),
                        file_size_bytes: Some(860381),
                    },
                ],
            },
            CatalogLanguage {
                code: "en-GB".to_string(),
                name: "English (United Kingdom)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/en-GB".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/en-GB/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "LGPL-2.1 / MPL-1.1".to_string(),
                        file_size_bytes: Some(890000),
                    },
                ],
            },
            CatalogLanguage {
                code: "tr-TR".to_string(),
                name: "Türkçe (Türkiye)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/tr".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/tr/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-2.0 / LGPL-2.1".to_string(),
                        file_size_bytes: Some(9117192),
                    },
                    LanguageComponent {
                        component_type: ComponentType::Thesaurus,
                        provider: "sqlite".to_string(),
                        version: "1.0.0".to_string(),
                        source: "Dilek Sözlük".to_string(),
                        url: "".to_string(),
                        sha256: "".to_string(),
                        license: "Eigene Lizenz".to_string(),
                        file_size_bytes: Some(40312832),
                    },
                ],
            },
            CatalogLanguage {
                code: "fr-FR".to_string(),
                name: "Français (France)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/fr".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/fr/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "MPL-2.0".to_string(),
                        file_size_bytes: Some(1500000),
                    },
                ],
            },
            CatalogLanguage {
                code: "es-ES".to_string(),
                name: "Español (España)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/es".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/es/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-3.0".to_string(),
                        file_size_bytes: Some(1200000),
                    },
                ],
            },
            CatalogLanguage {
                code: "it-IT".to_string(),
                name: "Italiano (Italia)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/it".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/it/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-3.0".to_string(),
                        file_size_bytes: Some(1100000),
                    },
                ],
            },
            CatalogLanguage {
                code: "pt-PT".to_string(),
                name: "Português (Portugal)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/pt-PT".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/pt-PT/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-2.0".to_string(),
                        file_size_bytes: Some(1300000),
                    },
                ],
            },
            CatalogLanguage {
                code: "pt-BR".to_string(),
                name: "Português (Brasil)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/pt-BR".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/pt-BR/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "LGPL-2.1".to_string(),
                        file_size_bytes: Some(1400000),
                    },
                ],
            },
            CatalogLanguage {
                code: "nl-NL".to_string(),
                name: "Nederlands (Nederland)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/nl".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/nl/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "BSD-2-Clause".to_string(),
                        file_size_bytes: Some(950000),
                    },
                ],
            },
            CatalogLanguage {
                code: "pl-PL".to_string(),
                name: "Polski (Polska)".to_string(),
                components: vec![
                    LanguageComponent {
                        component_type: ComponentType::Spelling,
                        provider: "hunspell".to_string(),
                        version: "1.0.0".to_string(),
                        source: "wooorm/dictionaries/dictionaries/pl".to_string(),
                        url: "https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries/pl/index.dic".to_string(),
                        sha256: "".to_string(),
                        license: "GPL-3.0".to_string(),
                        file_size_bytes: Some(1600000),
                    },
                ],
            },
        ];

        HunspellCatalogV2 {
            schema_version: 2,
            languages,
        }
    }

    pub fn list_dictionary_status(catalog: Option<&HunspellCatalogV2>) -> Vec<DictionaryStatus> {
        let default_catalog = Self::fallback_catalog();
        let cat = catalog.unwrap_or(&default_catalog);

        let user_base = Self::get_user_dict_dir();
        let res_base = PathBuf::from("src-tauri/resources/dict");

        let mut results = Vec::new();

        for lang in &cat.languages {
            let short = Self::get_short_code(&lang.code);
            let user_dir = user_base.join(&short);
            let res_dir = res_base.join(&short);

            let aff_name = format!("{}.aff", lang.code.replace('-', "_"));
            let dic_name = format!("{}.dic", lang.code.replace('-', "_"));

            let aff_path = if user_dir.join(&aff_name).exists() {
                Some(user_dir.join(&aff_name))
            } else if res_dir.join(&aff_name).exists() {
                Some(res_dir.join(&aff_name))
            } else {
                None
            };

            let dic_path = if user_dir.join(&dic_name).exists() {
                Some(user_dir.join(&dic_name))
            } else if res_dir.join(&dic_name).exists() {
                Some(res_dir.join(&dic_name))
            } else {
                None
            };

            let spelling_installed = aff_path.is_some() && dic_path.is_some();

            let db_name = format!("dilek_{}.db", short);
            let db_path = if user_dir.join(&db_name).exists() {
                Some(user_dir.join(&db_name))
            } else if res_dir.join(&db_name).exists() {
                Some(res_dir.join(&db_name))
            } else {
                None
            };

            let thesaurus_installed = db_path.is_some();

            let spelling_comp = lang
                .components
                .iter()
                .find(|c| c.component_type == ComponentType::Spelling);

            let thesaurus_comp = lang
                .components
                .iter()
                .find(|c| c.component_type == ComponentType::Thesaurus);

            results.push(DictionaryStatus {
                code: lang.code.clone(),
                name: lang.name.clone(),
                spelling_installed,
                spelling_version: spelling_comp.map(|c| c.version.clone()),
                spelling_source: spelling_comp.map(|c| c.source.clone()),
                spelling_license: spelling_comp.map(|c| c.license.clone()),
                thesaurus_installed,
                thesaurus_version: thesaurus_comp.map(|c| c.version.clone()),
                thesaurus_source: thesaurus_comp.map(|c| c.source.clone()),
                thesaurus_license: thesaurus_comp.map(|c| c.license.clone()),
                aff_path: aff_path.map(|p| p.to_string_lossy().to_string()),
                dic_path: dic_path.map(|p| p.to_string_lossy().to_string()),
                db_path: db_path.map(|p| p.to_string_lossy().to_string()),
            });
        }

        results
    }

    /// Installiert eine Komponente (Hunspell .aff/.dic oder SQLite dilek_*.db)
    pub async fn install_component(
        lang_code: &str,
        component: &LanguageComponent,
    ) -> Result<String, String> {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(60))
            .build()
            .map_err(|e| format!("Client-Fehler: {}", e))?;

        let res = client
            .get(&component.url)
            .send()
            .await
            .map_err(|e| format!("Download fehlgeschlagen: {}", e))?;

        if !res.status().is_success() {
            return Err(format!("Server meldete: {}", res.status()));
        }

        let bytes = res
            .bytes()
            .await
            .map_err(|e| format!("Fehler beim Lesen der Bytes: {}", e))?;

        if !component.sha256.is_empty() {
            let mut hasher = Sha256::new();
            hasher.update(&bytes);
            let actual = format!("{:x}", hasher.finalize());
            if !actual.eq_ignore_ascii_case(&component.sha256) {
                return Err(format!(
                    "SHA-256 Checksummenfehler: Erwartet {}, Erhalten {}",
                    component.sha256, actual
                ));
            }
        }

        let temp_dir = tempfile::tempdir().map_err(|e| e.to_string())?;
        let temp_path = temp_dir.path();

        let short = Self::get_short_code(lang_code);
        let target_dir = Self::get_user_dict_dir().join(&short);
        fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;

        // Wenn es ein ZIP ist, sicher entpacken
        if component.url.ends_with(".zip") {
            let reader = io::Cursor::new(bytes);
            let mut zip = ZipArchive::new(reader).map_err(|e| format!("Ungültiges ZIP: {}", e))?;
            for i in 0..zip.len() {
                let mut f = zip.by_index(i).map_err(|e| e.to_string())?;
                let enclosed = f
                    .enclosed_name()
                    .ok_or_else(|| "Path-Traversal erkannt".to_string())?;
                let out = temp_path.join(enclosed);
                if f.is_dir() {
                    fs::create_dir_all(&out).map_err(|e| e.to_string())?;
                } else {
                    if let Some(p) = out.parent() {
                        fs::create_dir_all(p).map_err(|e| e.to_string())?;
                    }
                    let mut outfile = File::create(&out).map_err(|e| e.to_string())?;
                    io::copy(&mut f, &mut outfile).map_err(|e| e.to_string())?;
                }
            }

            for entry in fs::read_dir(temp_path).map_err(|e| e.to_string())? {
                let entry = entry.map_err(|e| e.to_string())?;
                let path = entry.path();
                if path.is_file() {
                    let name = path.file_name().unwrap();
                    fs::copy(&path, target_dir.join(name)).map_err(|e| e.to_string())?;
                }
            }
        } else {
            // Direktes .dic/.aff/.db File
            let filename = Path::new(&component.url)
                .file_name()
                .map(|f| f.to_string_lossy().to_string())
                .unwrap_or_else(|| {
                    if component.component_type == ComponentType::Spelling {
                        format!("{}.dic", lang_code.replace('-', "_"))
                    } else {
                        format!("dilek_{}.db", short)
                    }
                });

            let dest = target_dir.join(filename);
            fs::write(&dest, &bytes).map_err(|e| e.to_string())?;
        }

        Ok(format!(
            "{} für Sprache '{}' erfolgreich installiert.",
            component.provider, lang_code
        ))
    }

    /// Entfernt eine Komponente oder die gesamte Sprache aus dem Benutzerordner
    pub fn uninstall_language(lang_code: &str) -> Result<String, String> {
        let short = Self::get_short_code(lang_code);
        let target_dir = Self::get_user_dict_dir().join(short);
        if target_dir.exists() {
            fs::remove_dir_all(&target_dir).map_err(|e| e.to_string())?;
            Ok(format!("Sprachverzeichnis für '{}' entfernt.", lang_code))
        } else {
            Err(format!(
                "Keine Benutzerinstallation für '{}' gefunden.",
                lang_code
            ))
        }
    }
}
