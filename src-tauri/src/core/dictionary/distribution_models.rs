use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogPackage {
    pub id: String,
    pub language_code: String,
    pub language_name: String,
    pub version: String,
    pub download_url: String,
    pub sha256: String,
    pub file_size_bytes: u64,
    pub description: String,
    pub license: String,
    pub author: Option<String>,
    pub has_thesaurus: bool,
    pub has_spellcheck: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Catalog {
    pub version: String,
    pub repository: String,
    pub packages: Vec<CatalogPackage>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledDictionaryInfo {
    pub id: String,
    pub language_code: String,
    pub language_name: String,
    pub version: Option<String>,
    pub is_installed: bool,
    pub has_thesaurus: bool,
    pub has_spellcheck: bool,
    pub thesaurus_path: Option<String>,
    pub aff_path: Option<String>,
    pub dic_path: Option<String>,
    pub license: Option<String>,
    pub update_available: bool,
}
