use crate::core::models::CodexEntry;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Zentraler Figuren-Datensatz des Atlas.
///
/// Die kanonische Quelle bleibt der Codex-Eintrag (bzw. der Binder-Knoten mit
/// derselben ID). `AtlasCharacter` ist eine verlustfreie Sicht darauf und
/// enthält keine zweite Figurendatenbank.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasCharacter {
    pub id: String,
    pub name: String,

    #[serde(default)]
    pub aliases: Vec<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub role: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image: Option<String>,

    #[serde(default)]
    pub tags: Vec<String>,

    #[serde(default)]
    pub fields: HashMap<String, String>,

    #[serde(default)]
    pub scene_ids: Vec<String>,

    #[serde(default)]
    pub pov_scene_ids: Vec<String>,

    #[serde(default)]
    pub relationship_ids: Vec<String>,
}

impl AtlasCharacter {
    pub fn from_entry(entry: &CodexEntry) -> Self {
        let fields = entry.frontmatter.fields.clone();
        Self {
            id: entry.id().to_string(),
            name: entry.name().to_string(),
            aliases: entry.aliases().to_vec(),
            role: fields
                .get("role")
                .cloned()
                .filter(|value| !value.trim().is_empty()),
            description: {
                let body = entry.body.trim();
                (!body.is_empty()).then(|| body.to_string())
            },
            image: entry.frontmatter.image.clone(),
            tags: entry.frontmatter.tags.clone(),
            fields,
            scene_ids: Vec::new(),
            pov_scene_ids: Vec::new(),
            relationship_ids: Vec::new(),
        }
    }

    pub fn display_names(&self) -> Vec<String> {
        let mut names = vec![self.name.clone()];
        names.extend(self.aliases.iter().cloned());
        names
            .into_iter()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .collect()
    }
}
