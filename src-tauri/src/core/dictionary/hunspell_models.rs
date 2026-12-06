use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ComponentType {
    Spelling,
    Thesaurus,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LanguageComponent {
    #[serde(rename = "type")]
    pub component_type: ComponentType,
    pub provider: String,
    pub version: String,
    pub source: String,
    pub url: String,
    pub sha256: String,
    pub license: String,
    pub file_size_bytes: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogLanguage {
    pub code: String,
    pub name: String,
    pub components: Vec<LanguageComponent>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HunspellCatalogV2 {
    pub schema_version: u32,
    pub languages: Vec<CatalogLanguage>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DictionaryStatus {
    pub code: String,
    pub name: String,
    pub spelling_installed: bool,
    pub spelling_version: Option<String>,
    pub spelling_source: Option<String>,
    pub spelling_license: Option<String>,
    pub thesaurus_installed: bool,
    pub thesaurus_version: Option<String>,
    pub thesaurus_source: Option<String>,
    pub thesaurus_license: Option<String>,
    pub aff_path: Option<String>,
    pub dic_path: Option<String>,
    pub db_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledMetadata {
    pub version: Option<String>,
    pub source: Option<String>,
    pub license: Option<String>,
    pub installed_at: String,
}
