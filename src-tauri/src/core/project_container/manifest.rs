use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

pub const MANIFEST_FILE_NAME: &str = "manifest.json";
pub const CURRENT_MANIFEST_VERSION: u32 = 1;
pub const APP_GENERATOR_NAME: &str = "MiraNovel Desktop 0.1.0";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ContainerManifest {
    pub manifest_version: u32,
    pub project_title: String,
    pub app_version: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub file_count: usize,
    pub total_word_count: usize,
    pub total_char_count: usize,
    pub generator: String,
}

impl ContainerManifest {
    pub fn new(
        project_title: impl Into<String>,
        file_count: usize,
        total_word_count: usize,
        total_char_count: usize,
    ) -> Self {
        let now = Utc::now();
        Self {
            manifest_version: CURRENT_MANIFEST_VERSION,
            project_title: project_title.into(),
            app_version: "0.1.0".to_string(),
            created_at: now,
            updated_at: now,
            file_count,
            total_word_count,
            total_char_count,
            generator: APP_GENERATOR_NAME.to_string(),
        }
    }

    pub fn to_json_bytes(&self) -> Result<Vec<u8>, serde_json::Error> {
        serde_json::to_vec_pretty(self)
    }

    pub fn from_json_slice(bytes: &[u8]) -> Result<Self, serde_json::Error> {
        serde_json::from_slice(bytes)
    }
}
