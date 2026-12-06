use super::distribution_models::{Catalog, CatalogPackage, InstalledDictionaryInfo};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io;
use std::path::PathBuf;
use zip::ZipArchive;

pub struct DistributionService;

impl DistributionService {
    /// Ermittelt das installierte Wörterbuch-Verzeichnis (App-Data / portable / resources)
    pub fn get_dictionaries_dir() -> PathBuf {
        if let Ok(custom) = std::env::var("MIRANOVEL_DICT_DIR") {
            let p = PathBuf::from(custom);
            if p.exists() {
                return p;
            }
        }

        // 1. Suche in AppData / LocalData
        if let Some(proj_dirs) = directories::ProjectDirs::from("app", "miranovel", "MiraNovel") {
            let app_data = proj_dirs.data_dir().join("dict");
            if !app_data.exists() {
                let _ = fs::create_dir_all(&app_data);
            }
            return app_data;
        }

        // 2. Fallback: relatives Verzeichnis
        PathBuf::from("resources/dict")
    }

    /// Lädt den Online-Katalog von der konfigurierten URL
    pub async fn fetch_catalog(catalog_url: &str) -> Result<Catalog, String> {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(15))
            .build()
            .map_err(|e| format!("Client-Fehler: {}", e))?;

        let res = client
            .get(catalog_url)
            .send()
            .await
            .map_err(|e| format!("Fehler beim Abrufen des Katalogs: {}", e))?;

        if !res.status().is_success() {
            return Err(format!("Server antwortete mit Status: {}", res.status()));
        }

        let text = res
            .text()
            .await
            .map_err(|e| format!("Fehler beim Lesen des Katalogs: {}", e))?;

        let catalog: Catalog =
            serde_json::from_str(&text).map_err(|e| format!("Katalog-JSON ungültig: {}", e))?;

        Ok(catalog)
    }

    /// Prüft den Installationsstatus der Wörterbücher
    pub fn list_installed(catalog: Option<&Catalog>) -> Vec<InstalledDictionaryInfo> {
        let base_dir = Self::get_dictionaries_dir();
        let resource_dir = PathBuf::from("src-tauri/resources/dict");

        let default_languages = [
            ("de", "de-DE", "Deutsch"),
            ("tr", "tr-TR", "Türkçe"),
            ("en", "en-US", "English"),
        ];

        let mut list = Vec::new();

        for (short, code, name) in default_languages {
            let user_dir = base_dir.join(short);
            let res_dir = resource_dir.join(short);

            let db_path = if user_dir.join(format!("dilek_{}.db", short)).exists() {
                Some(user_dir.join(format!("dilek_{}.db", short)))
            } else if res_dir.join(format!("dilek_{}.db", short)).exists() {
                Some(res_dir.join(format!("dilek_{}.db", short)))
            } else {
                None
            };

            let aff_name = format!("{}.aff", code.replace('-', "_"));
            let dic_name = format!("{}.dic", code.replace('-', "_"));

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

            let is_installed = db_path.is_some() || (aff_path.is_some() && dic_path.is_some());

            let catalog_pkg = catalog.and_then(|c| {
                c.packages
                    .iter()
                    .find(|p| p.language_code == code || p.id == short)
            });

            list.push(InstalledDictionaryInfo {
                id: short.to_string(),
                language_code: code.to_string(),
                language_name: name.to_string(),
                version: catalog_pkg.map(|p| p.version.clone()),
                is_installed,
                has_thesaurus: db_path.is_some(),
                has_spellcheck: aff_path.is_some() && dic_path.is_some(),
                thesaurus_path: db_path.map(|p| p.to_string_lossy().to_string()),
                aff_path: aff_path.map(|p| p.to_string_lossy().to_string()),
                dic_path: dic_path.map(|p| p.to_string_lossy().to_string()),
                license: catalog_pkg.map(|p| p.license.clone()),
                update_available: false,
            });
        }

        list
    }

    /// Installiert ein Wörterbuch-Paket aus dem Katalog
    pub async fn install_package(pkg: &CatalogPackage) -> Result<String, String> {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(60))
            .build()
            .map_err(|e| format!("Client-Fehler: {}", e))?;

        // 1. Download
        let res = client
            .get(&pkg.download_url)
            .send()
            .await
            .map_err(|e| format!("Download fehlgeschlagen: {}", e))?;

        if !res.status().is_success() {
            return Err(format!("Download-Server antwortete mit: {}", res.status()));
        }

        let bytes = res
            .bytes()
            .await
            .map_err(|e| format!("Fehler beim Herunterladen der Daten: {}", e))?;

        // 2. SHA-256 Checksumme prüfen
        let mut hasher = Sha256::new();
        hasher.update(&bytes);
        let hash = format!("{:x}", hasher.finalize());

        if !pkg.sha256.is_empty() && !pkg.sha256.eq_ignore_ascii_case(&hash) {
            return Err(format!(
                "SHA-256 Prüfsummenfehler! Erwartet: {}, Erhalten: {}",
                pkg.sha256, hash
            ));
        }

        // 3. Sichere temporäre Entpackung & Prüfung
        let temp_dir = tempfile::tempdir().map_err(|e| e.to_string())?;
        let temp_path = temp_dir.path();

        let reader = io::Cursor::new(bytes);
        let mut zip =
            ZipArchive::new(reader).map_err(|e| format!("Ungültiges ZIP-Archiv: {}", e))?;

        for i in 0..zip.len() {
            let mut file = zip.by_index(i).map_err(|e| e.to_string())?;
            let enclosed = file
                .enclosed_name()
                .ok_or_else(|| "Sicherheitswarnung: ZIP Path Traversal entdeckt!".to_string())?;

            let outpath = temp_path.join(enclosed);
            if file.is_dir() {
                fs::create_dir_all(&outpath).map_err(|e| e.to_string())?;
            } else {
                if let Some(p) = outpath.parent()
                    && !p.exists()
                {
                    fs::create_dir_all(p).map_err(|e| e.to_string())?;
                }
                let mut outfile = File::create(&outpath).map_err(|e| e.to_string())?;
                io::copy(&mut file, &mut outfile).map_err(|e| e.to_string())?;
            }
        }

        // 4. Zielverzeichnis vorbereiten
        let short = pkg.id.to_lowercase();
        let target_dir = Self::get_dictionaries_dir().join(&short);
        fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;

        // 5. Dateien atomar / sicher übertragen
        for entry in fs::read_dir(temp_path).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            if path.is_file() {
                let filename = path.file_name().unwrap();
                let dest = target_dir.join(filename);
                fs::copy(&path, &dest).map_err(|e| e.to_string())?;
            }
        }

        Ok(format!(
            "Sprachpaket '{}' erfolgreich in {:?} installiert.",
            pkg.language_name, target_dir
        ))
    }

    /// Entfernt ein installiertes Wörterbuch
    pub fn uninstall_package(pkg_id: &str) -> Result<String, String> {
        let target_dir = Self::get_dictionaries_dir().join(pkg_id);
        if target_dir.exists() {
            fs::remove_dir_all(&target_dir).map_err(|e| e.to_string())?;
            Ok(format!("Wörterbuch '{}' wurde deinstalliert.", pkg_id))
        } else {
            Err(format!(
                "Wörterbuch '{}' ist nicht im Benutzerverzeichnis installiert.",
                pkg_id
            ))
        }
    }
}
